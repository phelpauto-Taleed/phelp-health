/**
 * ArticleBody — shared article content renderer. Uses the `article-body`,
 * `article-lead`, and `article-drop-cap` CSS classes already defined in
 * index.css.
 *
 * The backend stores article bodies as a single string of lightweight
 * markdown-ish / HTML content. We render it safely via a parser that supports
 * the common subset used by patient guides: headings (## / ###), paragraphs,
 * bold (**), italic (*), bullet lists (-), and links. The first paragraph is
 * promoted to a lead with a drop-cap on its first letter.
 *
 * Rendering strategy: split the body into blocks by blank lines, classify each
 * block (heading / list / paragraph), and emit semantic HTML. We do NOT use
 * dangerouslySetInnerHTML with raw backend strings — we parse to a known,
 * safe node set so no unescaped HTML can reach the DOM.
 */
import { Fragment, type JSX, type ReactNode } from "react";

interface InlineNode {
  type: "text" | "bold" | "italic" | "link";
  text: string;
  href?: string;
}

function parseInline(text: string): InlineNode[] {
  // Order matters: links first (they may contain **bold**), then bold, then italic.
  const nodes: InlineNode[] = [];
  let remaining = text;

  // Link pattern: [label](url)
  const linkRe = /\[([^\]]+)\]\(([^)]+)\)/;
  // Bold: **text**
  const boldRe = /\*\*([^*]+)\*\*/;
  // Italic: *text*  (avoid matching ** which bold already consumed)
  const italicRe = /(?<!\*)\*(?!\*)([^*]+)\*(?!\*)/;

  while (remaining.length > 0) {
    const linkMatch = remaining.match(linkRe);
    const boldMatch = remaining.match(boldRe);
    const italicMatch = remaining.match(italicRe);

    const candidates = [
      linkMatch ? { kind: "link" as const, m: linkMatch } : null,
      boldMatch ? { kind: "bold" as const, m: boldMatch } : null,
      italicMatch ? { kind: "italic" as const, m: italicMatch } : null,
    ].filter((c): c is NonNullable<typeof c> => c !== null);

    if (candidates.length === 0) {
      nodes.push({ type: "text", text: remaining });
      break;
    }

    // Pick the earliest match.
    candidates.sort((a, b) => a.m.index! - b.m.index!);
    const earliest = candidates[0];
    const idx = earliest.m.index!;

    if (idx > 0) {
      nodes.push({ type: "text", text: remaining.slice(0, idx) });
    }

    if (earliest.kind === "link") {
      nodes.push({ type: "link", text: earliest.m[1], href: earliest.m[2] });
    } else if (earliest.kind === "bold") {
      nodes.push({ type: "bold", text: earliest.m[1] });
    } else {
      nodes.push({ type: "italic", text: earliest.m[1] });
    }

    remaining = remaining.slice(idx + earliest.m[0].length);
  }

  return nodes;
}

function renderInline(nodes: InlineNode[]): ReactNode[] {
  return nodes.map((n, i) => {
    const key = `${n.type}-${i}`;
    if (n.type === "bold") {
      return (
        <strong key={key} className="font-semibold text-foreground">
          {n.text}
        </strong>
      );
    }
    if (n.type === "italic") {
      return <em key={key}>{n.text}</em>;
    }
    if (n.type === "link" && n.href) {
      return (
        <a
          key={key}
          href={n.href}
          className="text-primary hover:underline"
          rel={n.href.startsWith("http") ? "noopener noreferrer" : undefined}
          target={n.href.startsWith("http") ? "_blank" : undefined}
        >
          {n.text}
        </a>
      );
    }
    return <Fragment key={key}>{n.text}</Fragment>;
  });
}

interface Block {
  kind: "h2" | "h3" | "ul" | "p";
  text?: string;
  items?: string[];
}

function parseBlocks(body: string): Block[] {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i++;
      continue;
    }
    if (line.startsWith("### ")) {
      blocks.push({ kind: "h3", text: line.slice(4).trim() });
      i++;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push({ kind: "h2", text: line.slice(3).trim() });
      i++;
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, "").trim());
        i++;
      }
      blocks.push({ kind: "ul", items });
      continue;
    }
    // paragraph: gather until blank line
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("## ") &&
      !lines[i].startsWith("### ") &&
      !/^[-*]\s+/.test(lines[i])
    ) {
      para.push(lines[i]);
      i++;
    }
    blocks.push({ kind: "p", text: para.join(" ").trim() });
  }
  return blocks;
}

export function ArticleBody({ body }: { body: string }): JSX.Element {
  const blocks = parseBlocks(body);
  let firstParagraphRendered = false;

  return (
    <div className="article-body" data-ocid="article.body">
      {blocks.map((block, idx) => {
        const key = `${block.kind}-${idx}`;
        if (block.kind === "h2" && block.text) {
          return (
            <h2
              key={key}
              className="font-display mt-8 mb-3 text-xl font-bold text-foreground"
            >
              {block.text}
            </h2>
          );
        }
        if (block.kind === "h3" && block.text) {
          return (
            <h3
              key={key}
              className="font-display mt-6 mb-2 text-lg font-semibold text-foreground"
            >
              {block.text}
            </h3>
          );
        }
        if (block.kind === "ul" && block.items) {
          return (
            <ul key={key} className="my-4 list-disc space-y-1.5 pl-6">
              {block.items.map((it) => (
                <li key={`li-${idx}-${it}`}>{renderInline(parseInline(it))}</li>
              ))}
            </ul>
          );
        }
        // paragraph
        const text = block.text ?? "";
        const isLead = !firstParagraphRendered;
        if (isLead) firstParagraphRendered = true;
        return (
          <p
            key={key}
            className={isLead ? "article-lead article-drop-cap mb-4" : "mb-4"}
          >
            {renderInline(parseInline(text))}
          </p>
        );
      })}
    </div>
  );
}

export default ArticleBody;
