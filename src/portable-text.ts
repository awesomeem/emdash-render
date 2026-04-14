interface PTSpan {
  _type: "span";
  text: string;
  marks?: string[];
}

interface PTBlock {
  _type: "block";
  style?: string;
  children: PTSpan[];
}

type PTNode = PTBlock | { _type: string; [key: string]: unknown };

const HTML_ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => HTML_ESC[c] ?? c);
}

function renderSpan(span: PTSpan): string {
  let html = escapeHtml(String(span.text ?? ""));
  if (span.marks?.includes("strong")) html = `<strong>${html}</strong>`;
  if (span.marks?.includes("em")) html = `<em>${html}</em>`;
  if (span.marks?.includes("code")) html = `<code>${html}</code>`;
  return html;
}

const STYLE_TAG: Record<string, string> = {
  h1: "h1", h2: "h2", h3: "h3", h4: "h4",
  blockquote: "blockquote",
  normal: "p",
};

const MAX_PT_BYTES = 1_000_000;

export function portableTextToHtml(content: string | PTNode[] | null | undefined): string {
  if (content == null) return "";
  let nodes: PTNode[];
  try {
    if (typeof content === "string") {
      if (content.length > MAX_PT_BYTES) return "";
      nodes = JSON.parse(content);
    } else {
      nodes = content;
    }
  } catch {
    return "";
  }
  if (!Array.isArray(nodes)) return "";
  return nodes
    .map((node) => {
      if (node?._type !== "block") return "";
      const block = node as PTBlock;
      const tag = STYLE_TAG[block.style ?? "normal"] ?? "p";
      const inner = (block.children ?? []).map(renderSpan).join("");
      return `<${tag}>${inner}</${tag}>`;
    })
    .join("\n");
}
