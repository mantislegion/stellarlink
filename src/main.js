import {
  app,
  BrowserWindow,
  crashReporter,
  dialog,
  Menu,
  session,
  shell,
} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { logError, logInfo } from './logger.js';

if (started) {
  app.quit();
}

// Collect local crash dumps for debugging; never upload (privacy: the app
// is offline-only and crashes must not carry user data off-device).
crashReporter.start({ uploadToServer: false });

const isDev = Boolean(MAIN_WINDOW_VITE_DEV_SERVER_URL);

// Automated tests run against an isolated profile. Electron derives
// userData from the Windows known-folder API, so an APPDATA environment
// override alone does not isolate localStorage from the real profile.
const testUserDataDir = process.env.STELLARLINK_USER_DATA_DIR;
if (testUserDataDir) {
  app.setPath('userData', testUserDataDir);
}

// Window/taskbar icon. The bundled main process sits two levels below the
// project root (.vite/build/main.js), in both dev and the packaged app.
const windowIconPath = path.join(__dirname, '../../assets/icon.png');
const windowIcon = fs.existsSync(windowIconPath) ? windowIconPath : undefined;

// Keep a single instance so two windows never write the same local storage.
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

let mainWindow = null;

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 360,
    minHeight: 560,
    show: false,
    icon: windowIcon,
    title: 'Stellarlink',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Never let the renderer navigate away from the app shell; open external
  // links in the system browser instead of inside an unsandboxed window.
  const isAppUrl = (url) => {
    if (!url) return false;
    try {
      const parsed = new URL(url);
      if (isDev) {
        const dev = new URL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
        return parsed.origin === dev.origin;
      }
      return parsed.protocol === 'file:';
    } catch {
      return false;
    }
  };

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) {
        void shell.openExternal(url);
      }
    }
  });

  if (isDev) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    logError('render-process-gone', {
      reason: details.reason,
      exitCode: details.exitCode,
    });
    if (!mainWindow || mainWindow.isDestroyed()) return;
    void dialog
      .showMessageBox(mainWindow, {
        type: 'error',
        title: 'Stellarlink',
        message: 'The Stellarlink window stopped unexpectedly.',
        detail: `Reason: ${details.reason}. Your data is stored locally; reopen the app to continue.`,
        buttons: ['Reopen', 'Close'],
        defaultId: 0,
        cancelId: 1,
      })
      .then(({ response }) => {
        if (response === 0 && mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.reload();
        }
      });
  });
};

function buildMenu() {
  const template = [
    ...(process.platform === 'darwin'
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' },
              { type: 'separator' },
              { role: 'hide' },
              { role: 'hideOthers' },
              { type: 'separator' },
              { role: 'quit' },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        { role: 'reload' },
        ...(isDev ? [{ role: 'toggleDevTools' }] : []),
        { type: 'separator' },
        process.platform === 'darwin' ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        ...(isDev ? [{ type: 'separator' }, { role: 'toggleDevTools' }] : []),
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'zoom' }],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.on('second-instance', () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.on('web-contents-created', (_event, contents) => {
  contents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });
  if (!isDev) {
    contents.on('devtools-opened', () => {
      if (contents.getType() === 'window') contents.closeDevTools();
    });
  }
});

app.whenReady().then(() => {
  logInfo('app-ready', {
    platform: process.platform,
    packaged: app.isPackaged,
  });
  session.defaultSession.setPermissionRequestHandler(
    (_webContents, _permission, callback) => callback(false),
  );
  session.defaultSession.setPermissionCheckHandler(() => false);

  // Downloads (backup and member-card exports) ask where to save instead of
  // silently landing in the OS Downloads folder.
  session.defaultSession.on('will-download', (event, item) => {
    // E2E tests: skip the native save dialog and write into a scratch dir.
    const e2eDir = process.env.STELLARLINK_E2E_DOWNLOAD_DIR;
    if (e2eDir) {
      fs.mkdirSync(e2eDir, { recursive: true });
      item.setSavePath(path.join(e2eDir, item.getFilename()));
      return;
    }
    const extension = path.extname(item.getFilename()).replace('.', '');
    const result = dialog.showSaveDialogSync(
      mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined,
      {
        defaultPath: item.getFilename(),
        filters: extension
          ? [{ name: extension.toUpperCase(), extensions: [extension] }]
          : [],
      },
    );
    if (result) {
      item.setSavePath(result);
    } else {
      event.preventDefault();
    }
  });

  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
