import { Fragment } from "react";

/**
 * Renders inline formatting (**bold**, `code`, and subtle [S1] source markers)
 * without external markdown dependencies.
 */
function renderInline(text, citationMap, onInspectSource) {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[S\d+\])/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="editorial-strong">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={idx} className="editorial-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    const citeMatch = part.match(/^\[(S\d+)\]$/);
    if (citeMatch && citationMap.has(citeMatch[1])) {
      const sourceId = citeMatch[1];
      const indexNum = sourceId.replace("S", "");
      const docName = citationMap.get(sourceId)?.filename;
      return (
        <button
          key={idx}
          type="button"
          className="subtle-cite-ref"
          onClick={(e) => {
            e.stopPropagation();
            onInspectSource(sourceId);
          }}
          title={docName ? `Source: ${docName}` : `Inspect source ${indexNum}`}
          aria-label={docName ? `Source ${indexNum}: ${docName}` : `Source ${indexNum}`}
        >
          {indexNum}
        </button>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export default function EditorialAnswer({ text, citations = [], onInspectSource }) {
  if (!text) return null;

  const citationMap = new Map(citations.map((c) => [c.sourceId, c]));
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: "list", items: listItems });
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      continue;
    }

    flushList();

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push({ type: "heading", content: headingMatch[1] });
    } else {
      blocks.push({ type: "paragraph", content: line });
    }
  }
  flushList();

  return (
    <div className="editorial-body">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          return (
            <h3 key={index} className="editorial-heading">
              {renderInline(block.content, citationMap, onInspectSource)}
            </h3>
          );
        }
        if (block.type === "list") {
          return (
            <ul key={index} className="editorial-list">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInline(item, citationMap, onInspectSource)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="editorial-paragraph">
            {renderInline(block.content, citationMap, onInspectSource)}
          </p>
        );
      })}
    </div>
  );
}
