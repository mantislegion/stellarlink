import { parseJournalMarkdown } from '../domain.js';

function renderJournalInline(segments) {
  return segments.map((segment, index) => {
    let node = segment.text;
    if (segment.code) {
      node = <code key={index}>{node}</code>;
    } else if (segment.href) {
      node = (
        <a key={index} href={segment.href} target="_blank" rel="noreferrer">
          {node}
        </a>
      );
    }
    if (segment.bold) {
      node = <strong key={index}>{node}</strong>;
    } else if (segment.italic) {
      node = <em key={index}>{node}</em>;
    }
    return node;
  });
}

export function JournalMarkdown({ text }) {
  const blocks = parseJournalMarkdown(text);
  return (
    <div className="journal-markdown">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          const Heading = block.level <= 2 ? 'h3' : 'h4';
          return (
            <Heading key={index}>{renderJournalInline(block.segments)}</Heading>
          );
        }
        if (block.type === 'list') {
          return (
            <ul key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderJournalInline(item)}</li>
              ))}
            </ul>
          );
        }
        return <p key={index}>{renderJournalInline(block.segments)}</p>;
      })}
    </div>
  );
}
