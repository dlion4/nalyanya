import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";

const SCOPE = ":where(.ny-app, body:has(.ny-app))";
const roots = [
  "src/styles/components.css",
  "src/styles/app-shell.css",
  "src/styles/overlays.css",
  "src/styles/shell.css",
  "src/styles/components/dashboard-panels.css",
  "src/pages/dashboard",
  "src/app/(dashboard)/dashboard",
  "src/components/lineage/lineage.css",
  "src/dashboard/base.css",
];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith(".css")) out.push(p);
  }
  return out;
}
const files = roots.flatMap((r) => {
  const abs = path.resolve(r);
  if (!fs.existsSync(abs)) return [];
  return fs.statSync(abs).isDirectory() ? walk(abs) : [abs];
});

function splitSelectors(sel) {
  const parts = [];
  let depth = 0,
    quote = null,
    cur = "";
  for (const ch of sel) {
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    if (ch === ")" || ch === "]" || ch === "}") depth--;
    if (ch === "," && depth === 0) {
      parts.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}

function scopeElder(sel) {
  const m = sel.match(/^(html)?\[data-ny-mode=["']elder["']\]\s*(.*)$/);
  if (!m) return null;
  const rest = (m[2] || "").trim();
  const prefix = `html[data-ny-mode="elder"] ${SCOPE}`;
  if (!rest || rest === "body" || rest === "html") return prefix;
  if (rest.startsWith("body ")) return `${prefix} ${rest.slice(5).trim()}`;
  if (rest.startsWith("html ")) return `${prefix} ${rest.slice(5).trim()}`;
  return `${prefix} ${rest}`;
}

function scopeOne(sel) {
  const s = sel.trim();
  if (!s) return s;
  if (s.includes("data-ny-mode")) {
    const elder = scopeElder(s);
    if (elder) return elder;
  }
  if (s === SCOPE || s.startsWith(`${SCOPE} `) || s === ".ny-app" || s.startsWith(".ny-app ")) return s;
  if (s === "html" || s === "body" || s === ":root") return SCOPE;
  if (s.startsWith("html ")) return `${SCOPE} ${s.slice(5).trim()}`;
  if (s.startsWith("body ")) return `${SCOPE} ${s.slice(5).trim()}`;
  if (s === "*") return `${SCOPE}, ${SCOPE} *`;
  if (s.startsWith("*::")) {
    const pseudo = s.slice(1);
    return `${SCOPE}${pseudo}, ${SCOPE} *${pseudo}`;
  }
  if (s.startsWith("::")) return `${SCOPE} ${s}`;
  return `${SCOPE} ${s}`;
}

function scopeSelector(sel) {
  return splitSelectors(sel).map(scopeOne).join(", ");
}

function inKeyframes(rule) {
  let p = rule.parent;
  while (p) {
    if (p.type === "atrule" && /keyframes$/i.test(p.name)) return true;
    p = p.parent;
  }
  return false;
}

for (const file of files) {
  const css = fs.readFileSync(file, "utf8");
  const root = postcss.parse(css, { from: file });
  let changed = false;
  root.walkRules((rule) => {
    if (inKeyframes(rule) || !rule.selector || rule.selector.includes(SCOPE)) return;
    const next = scopeSelector(rule.selector);
    if (next !== rule.selector) {
      rule.selector = next;
      changed = true;
    }
  });
  if (changed) fs.writeFileSync(file, root.toString());
  console.log(`${changed ? "scoped" : "skip  "} ${file}`);
}
