import { isValidAvatarValue } from '../domain.js';

export function Avatar({ member, size = 'normal' }) {
  const avatarUrl = member?.avatarUrl;
  const showImage = Boolean(avatarUrl) && isValidAvatarValue(avatarUrl);
  return (
    <span
      className={`avatar avatar-${size}`}
      style={{
        '--member-color': member?.color ?? '#895bfa',
        '--symbol-color': member?.symbolColor ?? '#090812',
      }}
      aria-hidden="true"
    >
      {showImage ? (
        <img className="avatar-image" src={avatarUrl} alt="" />
      ) : (
        (member?.symbol ?? '✦')
      )}
    </span>
  );
}
