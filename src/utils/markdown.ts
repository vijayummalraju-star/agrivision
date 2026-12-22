export type InlinePart = { text: string; bold: boolean };
export type MarkdownBlock = { kind: 'text' | 'heading' | 'bullet'; marker?: string; parts: InlinePart[] };

function parseInline(text: string): InlinePart[] {
  return text
    .split(/(\*\*(?! )[^*\n]*[^*\s]\*\*|__(?! )[^_\n]*[^_\s]__)/)
    .filter(Boolean)
    .map((part) => {
      const bold = /^(\*\*|__)(?! )(.*\S)\1$/.exec(part);
      return bold ? { text: bold[2], bold: true } : { text: part, bold: false };
    });
}

/**
 * The small part of Markdown that AI replies use: headings, bold text and
 * lists. Anything else is kept as plain text, so nothing is ever lost.
 */
export function parseMarkdown(source: string): MarkdownBlock[] {
  return source.split(/\r?\n/).flatMap<MarkdownBlock>((raw) => {
    const line = raw.trim();
    if (!line) return [];
    const heading = /^#{1,6}\s+(.+?)\s*#*$/.exec(line);
    if (heading) return [{ kind: 'heading', parts: parseInline(heading[1]) }];
    const bullet = /^[-*•]\s+(.+)$/.exec(line);
    if (bullet) return [{ kind: 'bullet', marker: '•', parts: parseInline(bullet[1]) }];
    const numbered = /^(\d{1,3}[.)])\s+(.+)$/.exec(line);
    if (numbered) return [{ kind: 'bullet', marker: numbered[1], parts: parseInline(numbered[2]) }];
    return [{ kind: 'text', parts: parseInline(line) }];
  });
}
