import type { ReactNode } from 'react';

/**
 * Safely renders plain-text assistant responses without dangerouslySetInnerHTML.
 * Supports paragraph breaks, bullet/numbered lines, and simple **bold** emphasis.
 */
function renderInlineBold(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = pattern.exec(text);
  let partIdx = 0;

  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    nodes.push(
      <strong key={`${keyPrefix}-b-${partIdx}`} className="font-semibold text-[#0F172A]">
        {match[1]}
      </strong>
    );
    lastIndex = match.index + match[0].length;
    partIdx += 1;
    match = pattern.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function GuideMessageContent({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);

  if (blocks.length === 0) {
    return <p className="text-sm leading-relaxed whitespace-pre-wrap">{text}</p>;
  }

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-[#1E293B] break-words">
      {blocks.map((block, blockIdx) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const allBullets =
          lines.length > 0 && lines.every((l) => /^[-•*]\s+/.test(l));
        const allNumbered =
          lines.length > 0 && lines.every((l) => /^\d+[.)]\s+/.test(l));

        if (allBullets) {
          return (
            <ul key={`blk-${blockIdx}`} className="list-disc pl-5 space-y-1">
              {lines.map((line, i) => (
                <li key={`li-${blockIdx}-${i}`}>
                  {renderInlineBold(line.replace(/^[-•*]\s+/, ''), `ul-${blockIdx}-${i}`)}
                </li>
              ))}
            </ul>
          );
        }

        if (allNumbered) {
          return (
            <ol key={`blk-${blockIdx}`} className="list-decimal pl-5 space-y-1">
              {lines.map((line, i) => (
                <li key={`oli-${blockIdx}-${i}`}>
                  {renderInlineBold(line.replace(/^\d+[.)]\s+/, ''), `ol-${blockIdx}-${i}`)}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={`blk-${blockIdx}`} className="whitespace-pre-line">
            {renderInlineBold(block, `p-${blockIdx}`)}
          </p>
        );
      })}
    </div>
  );
}
