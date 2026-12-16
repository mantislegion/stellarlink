import { Avatar } from './Avatar.jsx';
import { formatDuration, getFrontStats } from '../domain.js';

export function FrontWeekStats({ data, now }) {
  const stats = getFrontStats(data, now);
  const maxDayMs = Math.max(...stats.week.map((day) => day.totalMs), 1);
  const totalMs = stats.week.reduce((sum, day) => sum + day.totalMs, 0);
  return (
    <section className="front-stats" aria-label="Fronting this week">
      <div className="section-heading">
        <h2>Fronting this week</h2>
        <span className="muted">
          {totalMs > 0 ? formatDuration(totalMs) : 'no fronting yet'}
        </span>
      </div>
      <div className="week-bars">
        {stats.week.map((day) => (
          <div className="week-bar" key={day.dayMs}>
            <span
              className="week-bar-fill"
              style={{
                height: `${Math.max(6, Math.round((day.totalMs / maxDayMs) * 100))}%`,
              }}
              title={formatDuration(day.totalMs)}
            />
            <small>
              {new Date(day.dayMs).toLocaleDateString([], {
                weekday: 'narrow',
              })}
            </small>
          </div>
        ))}
      </div>
      {stats.members.length > 0 && (
        <ul className="front-share-list">
          {stats.members.map(({ member, totalMs: memberMs }) => (
            <li key={member.id}>
              <Avatar member={member} />
              <span>
                <strong>{member.name}</strong>
                <small>{formatDuration(memberMs)} all time</small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
