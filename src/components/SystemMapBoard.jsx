import { useRef, useState } from 'react';
import { getMapNodePosition } from '../domain.js';
import { Header } from './Header.jsx';
import { EmptyState } from './EmptyState.jsx';

// Relationship map: every active member is a node. The user picks two
// members and writes what their relationship is; those connections show
// as labelled lines between the member nodes. Nothing is auto-generated
// from journal or fronting data, and positions are drag-and-drop (stored
// per member).
export function SystemMapBoard({
  data,
  onAddLink,
  onUpdateLink,
  onRemoveLink,
  onMoveNode,
}) {
  const map = data.systemMap ?? { links: [], positions: [] };
  const links = map.links ?? [];
  const members = (data.members ?? []).filter((member) => !member.deletedAt);
  const boardRef = useRef(null);
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [relation, setRelation] = useState('');
  const [editingLinkId, setEditingLinkId] = useState('');
  const [editingLabel, setEditingLabel] = useState('');
  const [error, setError] = useState('');
  const dragState = useRef(null);

  const memberById = new Map(members.map((member) => [member.id, member]));
  const positionById = new Map(
    members.map((member) => [member.id, getMapNodePosition(data, member.id)]),
  );

  function startDrag(event, member) {
    const board = boardRef.current;
    if (!board) return;
    const rect = board.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const current = positionById.get(member.id) ?? { x: 50, y: 50 };
    dragState.current = {
      memberId: member.id,
      rect,
      offsetX: ((event.clientX - rect.left) / rect.width) * 100 - current.x,
      offsetY: ((event.clientY - rect.top) / rect.height) * 100 - current.y,
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function moveDrag(event) {
    const state = dragState.current;
    if (!state) return;
    const x = ((event.clientX - state.rect.left) / state.rect.width) * 100;
    const y = ((event.clientY - state.rect.top) / state.rect.height) * 100;
    state.moved = true;
    onMoveNode(
      state.memberId,
      Math.max(2, Math.min(98, Math.round(x - state.offsetX))),
      Math.max(4, Math.min(96, Math.round(y - state.offsetY))),
    );
  }

  function endDrag() {
    dragState.current = null;
  }

  function addRelationship(event) {
    event.preventDefault();
    if (!fromId || !toId) {
      setError('Choose two members.');
      return;
    }
    if (!relation.trim()) {
      setError('Write what their relationship is.');
      return;
    }
    try {
      onAddLink(fromId, toId, relation);
      setFromId('');
      setToId('');
      setRelation('');
      setError('');
    } catch (caught) {
      setError(caught.message);
    }
  }

  if (members.length < 2) {
    return (
      <>
        <Header
          title="System map"
          subtitle="Map how your members relate to each other."
        />
        <EmptyState
          variant="members"
          title="Not enough members yet"
          text="Add at least two members to start mapping relationships between them."
        />
      </>
    );
  }

  function memberName(id) {
    return memberById.get(id)?.name ?? 'Unknown member';
  }

  return (
    <>
      <Header
        title="System map"
        subtitle="Pick two members and describe their relationship. Drag nodes to arrange them."
      />
      <form
        className="settings-card map-relation-form"
        onSubmit={addRelationship}
      >
        <h2>Add a relationship</h2>
        <div className="map-relation-fields">
          <label>
            <span>From</span>
            <select
              value={fromId}
              onChange={(event) => setFromId(event.target.value)}
            >
              <option value="">Choose a member…</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>To</span>
            <select
              value={toId}
              onChange={(event) => setToId(event.target.value)}
            >
              <option value="">Choose a member…</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Relationship</span>
            <input
              value={relation}
              maxLength={40}
              onChange={(event) => setRelation(event.target.value)}
              placeholder="e.g. protects, siblings, co-fronts"
            />
          </label>
          <button type="submit" className="pill-button">
            Add connection
          </button>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </form>
      <div className="map-board" ref={boardRef}>
        <svg
          className="map-board-lines"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {links.map((link) => {
            const from = positionById.get(link.from);
            const to = positionById.get(link.to);
            if (!from || !to) return null;
            return (
              <line
                key={link.id}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="currentColor"
                strokeWidth="0.25"
                vectorEffect="non-scaling-stroke"
                opacity="0.5"
              />
            );
          })}
        </svg>
        {links.map((link) => {
          const from = positionById.get(link.from);
          const to = positionById.get(link.to);
          if (!from || !to) return null;
          return (
            <span
              key={`label-${link.id}`}
              className="map-link-label"
              style={{
                left: `${(from.x + to.x) / 2}%`,
                top: `${(from.y + to.y) / 2}%`,
              }}
            >
              {link.label || ''}
            </span>
          );
        })}
        {members.map((member) => {
          const position = positionById.get(member.id) ?? { x: 50, y: 50 };
          return (
            <button
              key={member.id}
              type="button"
              className="map-node"
              style={{
                left: `${position.x}%`,
                top: `${position.y}%`,
                borderColor: member.color,
              }}
              onPointerDown={(event) => startDrag(event, member)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={(event) => {
                const step = event.shiftKey ? 5 : 2;
                if (event.key === 'ArrowLeft')
                  onMoveNode(
                    member.id,
                    Math.max(2, position.x - step),
                    position.y,
                  );
                else if (event.key === 'ArrowRight')
                  onMoveNode(
                    member.id,
                    Math.min(98, position.x + step),
                    position.y,
                  );
                else if (event.key === 'ArrowUp')
                  onMoveNode(
                    member.id,
                    position.x,
                    Math.max(4, position.y - step),
                  );
                else if (event.key === 'ArrowDown')
                  onMoveNode(
                    member.id,
                    position.x,
                    Math.min(96, position.y + step),
                  );
              }}
            >
              <span
                className="map-node-dot"
                style={{ backgroundColor: member.color }}
                aria-hidden="true"
              />
              <span className="map-node-label">{member.name}</span>
            </button>
          );
        })}
      </div>
      <section className="settings-card map-relations-list">
        <h2>Relationships</h2>
        {links.length === 0 ? (
          <p className="muted">
            No connections yet. Use the form above to describe how two members
            relate.
          </p>
        ) : (
          links.map((link) => (
            <div className="map-relation-row" key={link.id}>
              <span className="map-relation-pair">
                <strong>{memberName(link.from)}</strong>
                <span className="map-relation-arrow" aria-hidden="true">
                  ↔
                </span>
                <strong>{memberName(link.to)}</strong>
              </span>
              {editingLinkId === link.id ? (
                <span className="map-relation-edit">
                  <input
                    aria-label="Relationship"
                    value={editingLabel}
                    maxLength={40}
                    onChange={(event) => setEditingLabel(event.target.value)}
                  />
                  <button
                    type="button"
                    className="pill-button"
                    onClick={() => {
                      onUpdateLink(link.id, editingLabel);
                      setEditingLinkId('');
                      setEditingLabel('');
                    }}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      setEditingLinkId('');
                      setEditingLabel('');
                    }}
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <>
                  <span className="map-relation-label">
                    {link.label || 'No description'}
                  </span>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      setEditingLinkId(link.id);
                      setEditingLabel(link.label ?? '');
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-button danger-action"
                    onClick={() => onRemoveLink(link.id)}
                    aria-label={`Remove relationship between ${memberName(link.from)} and ${memberName(link.to)}`}
                  >
                    Remove
                  </button>
                </>
              )}
            </div>
          ))
        )}
      </section>
    </>
  );
}
