// ==========================================================================
// ORDIOR · Safe Compound-Token Non-Breaking Typesetter (Zero innerHTML)
// Preserves <span class="nowrap"> across static HTML & API hydration
// ==========================================================================

const NOWRAP_TOKENS = Object.freeze([
  "985、211",
  "985 / 211",
  "20–30 人",
  "20–30人",
  "397 份",
  "397份",
  "18 个场地",
  "18片标准场地",
  "“场景落地 + 人才实训”",
  "“项目交付 + 人才培养”",
  "ORDIOR · 临绪元畴"
]);

const ESCAPED = NOWRAP_TOKENS.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const TOKEN_RE = new RegExp(`(${ESCAPED.join("|")})`, "u");
const TOKEN_SET = new Set(NOWRAP_TOKENS);

const squash = (s) => String(s ?? "").replace(/\s+/g, "");

export function buildTypesetFragment(text) {
  const frag = document.createDocumentFragment();
  const parts = String(text ?? "").split(TOKEN_RE).filter(Boolean);
  for (const part of parts) {
    if (TOKEN_SET.has(part)) {
      const span = document.createElement("span");
      span.className = "nowrap";
      span.textContent = part;
      frag.append(span);
    } else {
      frag.append(document.createTextNode(part));
    }
  }
  return frag;
}

export function setTypesetText(node, text) {
  if (!node || text === undefined || text === null) return false;
  if (squash(node.textContent) === squash(text)) return false;
  node.replaceChildren(buildTypesetFragment(text));
  return true;
}
