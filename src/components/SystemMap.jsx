export function SystemMap({ member, related, onOpen }) {
  const width = 320;
  const height = 200;
  const centerX = width / 2;
  const centerY = height / 2;
  const radiusX = 108;
  const radiusY = 62;
  return (
    <svg
      className="system-map"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Relationship map for ${member.name}`}
    >
      {related.map((entry, index) => {
        const angle =
          related.length === 1
            ? -Math.PI / 2
            : -Math.PI / 2 + (index / related.length) * Math.PI * 2;
        const x = centerX + Math.cos(angle) * radiusX;
        const y = centerY + Math.sin(angle) * radiusY;
        return (
          <line
            key={entry.memberId}
            x1={centerX}
            y1={centerY}
            x2={x}
            y2={y}
            stroke={entry.member.color}
            strokeWidth="1.5"
            opacity="0.55"
          />
        );
      })}
      {related.map((entry, index) => {
        const angle =
          related.length === 1
            ? -Math.PI / 2
            : -Math.PI / 2 + (index / related.length) * Math.PI * 2;
        const x = centerX + Math.cos(angle) * radiusX;
        const y = centerY + Math.sin(angle) * radiusY;
        return (
          <g
            key={entry.memberId}
            className="system-map-node"
            onClick={() => onOpen(entry.memberId)}
          >
            <circle cx={x} cy={y} r="14" fill={entry.member.color} />
            <text
              x={x}
              y={y + 30}
              textAnchor="middle"
              className="system-map-label"
            >
              {entry.member.name.length > 14
                ? `${entry.member.name.slice(0, 13)}…`
                : entry.member.name}
            </text>
          </g>
        );
      })}
      <circle cx={centerX} cy={centerY} r="18" fill={member.color} />
      <text
        x={centerX}
        y={centerY + 34}
        textAnchor="middle"
        className="system-map-label system-map-center-label"
      >
        {member.name.length > 14 ? `${member.name.slice(0, 13)}…` : member.name}
      </text>
    </svg>
  );
}
