import { parseInlineTokens } from '@/lib/inlineMarkdown';

export default function InlineText({ text }: { text: string }) {
  const tokens = parseInlineTokens(text);
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.type === 'code') {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 mx-0.5 rounded-md bg-amber-100/80 dark:bg-amber-900/50 text-stone-900 dark:text-amber-100 font-mono text-[0.9em] border border-amber-200/70 dark:border-amber-700/60"
            >
              {tok.value}
            </code>
          );
        }
        if (tok.type === 'em') {
          return (
            <em key={idx} className="italic font-semibold">
              {tok.value}
            </em>
          );
        }
        return <span key={idx}>{tok.value}</span>;
      })}
    </>
  );
}
