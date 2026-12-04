import { Fragment } from "react";

const link = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g;

/**
 * Editorial text from the content store, rendered safely: paragraphs split on blank lines and
 * links written as [text](https://...). Nothing else is interpreted, and no HTML is injected.
 */
export function RichText({ text, className, paragraphClassName }: { text: string; className?: string; paragraphClassName?: string }) {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={className}>
      {paragraphs.map((p, i) => (
        <p key={i} className={i > 0 ? `mt-4 ${paragraphClassName ?? ""}` : paragraphClassName}>
          {inline(p)}
        </p>
      ))}
    </div>
  );
}

function inline(text: string) {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(link)) {
    out.push(<Fragment key={`t${last}`}>{text.slice(last, m.index)}</Fragment>);
    const external = m[2].startsWith("http");
    out.push(
      <a
        key={`a${m.index}`}
        href={m[2]}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="text-cream underline hover:text-racing"
      >
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  out.push(<Fragment key={`t${last}`}>{text.slice(last)}</Fragment>);
  return out;
}
