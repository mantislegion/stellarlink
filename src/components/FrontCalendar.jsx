import { useState } from "react";
import { formatDuration, getFrontCalendarMonth } from "../domain.js";
import { Avatar } from "./Avatar.jsx";
import { Icon } from "./Icon.jsx";

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Month calendar of fronting. Each day shows proportional color bars for who
// fronted that day; clicking a day shows the sessions that overlapped it.
export function FrontCalendar({ data, now, memberFilter = "all", onOpenMember, onEdit }) {
  const [cursor, setCursor] = useState(() => {
    const today = now instanceof Date ? now : new Date(now);
    return { year: today.getFullYear(), month: today.getMonth() };
  });
  const [selectedDay, setSelectedDay] = useState("");
  const memberId = memberFilter === "all" ? null : memberFilter;
  const calendar = getFrontCalendarMonth(data, cursor.year, cursor.month, memberId, now);
  const todayKey = (() => {
    const today = now instanceof Date ? now : new Date(now);
    const pad = (n) => String(n).padStart(2, "0");
    return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  })();
  const selected = calendar.days.find((day) => day.dayKey === selectedDay);
  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString([], {
    month: "long",
    year: "numeric",
  });
  const maxTotal = Math.max(...calendar.days.map((day) => day.totalMs), 1);

  function shiftMonth(delta) {
    setSelectedDay("");
    setCursor((current) => {
      const next = new Date(current.year, current.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  function goToday() {
    const today = now instanceof Date ? now : new Date(now);
    setCursor({ year: today.getFullYear(), month: today.getMonth() });
    setSelectedDay(todayKey);
  }

  const leading = Array.from({ length: calendar.firstWeekday }, (_, index) => (
    <span key={`blank-${index}`} className="calendar-cell calendar-cell-blank" />
  ));

  return (
    <div className="front-calendar">
      <div className="calendar-toolbar">
        <button
          type="button"
          className="icon-button"
          onClick={() => shiftMonth(-1)}
          aria-label="Previous month"
          title="Previous month"
        >
          <Icon name="back" size={18} />
        </button>
        <strong className="calendar-month" aria-live="polite">
          {monthLabel}
        </strong>
        <button
          type="button"
          className="icon-button"
          onClick={() => shiftMonth(1)}
          aria-label="Next month"
          title="Next month"
        >
          <Icon name="forward" size={18} />
        </button>
        <button type="button" className="pill-button calendar-today" onClick={goToday}>
          Today
        </button>
      </div>
      <div className="calendar-weekdays" aria-hidden="true">
        {weekdayLabels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className="calendar-grid" role="grid" aria-label={`${monthLabel} fronting`}>
        {leading}
        {calendar.days.map((day) => {
          const isToday = day.dayKey === todayKey;
          const isSelected = day.dayKey === selectedDay;
          const classes = [
            "calendar-cell",
            isToday ? "calendar-cell-today" : "",
            isSelected ? "calendar-cell-selected" : "",
            day.entries.length > 0 ? "calendar-cell-has-front" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={day.dayKey}
              type="button"
              className={classes}
              aria-pressed={isSelected}
              aria-label={`${day.day}, ${
                day.entries.length
                  ? `${day.entries.length} fronting ${day.entries.length === 1 ? "entry" : "entries"}`
                  : "no fronting"
              }`}
              onClick={() =>
                setSelectedDay((current) => (current === day.dayKey ? "" : day.dayKey))
              }
            >
              <span className="calendar-day-number">{day.day}</span>
              {day.entries.length > 0 && (
                <span className="calendar-bars" aria-hidden="true">
                  {day.entries.slice(0, 4).map((entry) => (
                    <span
                      key={entry.id}
                      className="calendar-bar"
                      style={{
                        backgroundColor: entry.member.color,
                        flexGrow: Math.max(0.12, entry.share),
                      }}
                    />
                  ))}
                </span>
              )}
              {day.entries.length > 0 && (
                <span
                  className="calendar-intensity"
                  aria-hidden="true"
                  style={{
                    opacity: 0.25 + 0.6 * (day.totalMs / maxTotal),
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
      {selected && (
        <section className="calendar-day-panel" aria-label={`Fronts on ${selected.dayKey}`}>
          <div className="section-heading">
            <h3>
              {new Date(selected.dayStartMs).toLocaleDateString([], {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </h3>
            <button type="button" className="text-button" onClick={() => setSelectedDay("")}>
              Close
            </button>
          </div>
          {selected.entries.length === 0 ? (
            <p className="muted">No one was fronting on this day.</p>
          ) : (
            <ul className="calendar-day-list">
              {selected.entries.map((entry) => (
                <li
                  key={entry.id}
                  className="calendar-day-entry"
                  style={{ "--member-color": entry.member.color }}
                >
                  <Avatar member={entry.member} />
                  <span className="calendar-day-copy">
                    <button
                      type="button"
                      className="timeline-name"
                      onClick={() => onOpenMember(entry.memberId)}
                    >
                      {entry.member.name}
                    </button>
                    <small>
                      {entry.session.startedAt
                        ? new Date(entry.session.startedAt).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })
                        : "start unknown"}
                      {entry.session.endedAt
                        ? ` → ${new Date(entry.session.endedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
                        : " → ongoing"}
                      {" · "}
                      {formatDuration(entry.overlapMs)} this day
                    </small>
                    {entry.session.note && (
                      <span className="timeline-note">{entry.session.note}</span>
                    )}
                  </span>
                  {onEdit && (
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => onEdit(entry.session)}
                      aria-label={`Edit front entry for ${entry.member.name}`}
                      title="Edit"
                    >
                      <Icon name="pencil" size={16} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
