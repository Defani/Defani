// Reads every page in content/ (Markdown and Jupyter notebooks), works out its URL,
// title and place in the navigation, and renders it to HTML.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import * as yaml from "js-yaml";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";
import { expandDirectives, expandInline } from "./directives.mjs";
import { toc as TOC } from "../site.config.mjs";

const ROOT = path.resolve(process.cwd(), "content");
const NB_OUT = path.resolve(process.cwd(), "public", "nb-assets");

const posix = (p) => p.split(path.sep).join("/");

/** content-relative file → site URL */
export function fileToUrl(rel) {
  let p = rel.replace(/\.(md|ipynb)$/i, "");
  if (p === "index") return "/";
  p = p.replace(/\/index$/, "");
  return "/" + p.toLowerCase().replace(/[^a-z0-9/_.-]+/g, "-");
}

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "assets") out.push(...walk(full)); }
    else if (/\.(md|ipynb)$/i.test(e.name)) out.push(posix(path.relative(ROOT, full)));
  }
  return out;
}

function splitFrontmatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: {}, body: src };
  let data = {};
  try { data = yaml.load(m[1]) || {}; } catch { data = {}; }
  return { data, body: src.slice(m[0].length) };
}

// ---------- notebooks ----------
const txt = (v) => (Array.isArray(v) ? v.join("") : String(v ?? ""));
function notebookToMarkdown(rel) {
  const nb = JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
  const lang = nb.metadata?.kernelspec?.language || nb.metadata?.language_info?.name || "python";
  fs.mkdirSync(NB_OUT, { recursive: true });
  const parts = [];
  for (const cell of nb.cells || []) {
    const src = txt(cell.source);
    if (cell.cell_type === "markdown") { parts.push(src); continue; }
    if (cell.cell_type !== "code" || !src.trim()) continue;
    parts.push("```" + lang + "\n" + src.replace(/\s+$/, "") + "\n```");
    for (const o of cell.outputs || []) {
      if (o.output_type === "stream") {
        const lines = txt(o.text).split("\n");
        const shown = lines.length > 60 ? [...lines.slice(0, 60), `… (${lines.length - 60} more lines)`] : lines;
        parts.push('<div class="nb-output">\n\n```text\n' + shown.join("\n").replace(/```/g, "ˋˋˋ") + "\n```\n\n</div>");
        continue;
      }
      const d = o.data || {};
      const img = d["image/png"] || d["image/jpeg"];
      if (img) {
        const ext = d["image/png"] ? "png" : "jpg";
        const b64 = txt(img).replace(/\s/g, "");
        const name = crypto.createHash("sha1").update(b64).digest("hex").slice(0, 16) + "." + ext;
        const file = path.join(NB_OUT, name);
        if (!fs.existsSync(file)) fs.writeFileSync(file, Buffer.from(b64, "base64"));
        parts.push(`<p class="nb-output"><img src="/nb-assets/${name}" alt="Output" loading="lazy"></p>`);
      } else if (d["text/html"] && !/<script/i.test(txt(d["text/html"]))) {
        parts.push('<div class="nb-output nb-html">\n' + txt(d["text/html"]).replace(/\n\s*\n/g, "\n") + "\n</div>");
      } else if (d["text/plain"]) {
        parts.push('<div class="nb-output">\n\n```text\n' + txt(d["text/plain"]) + "\n```\n\n</div>");
      }
    }
  }
  const first = parts.find((p) => /^#\s/m.test(p));
  return { data: {}, body: parts.join("\n\n"), firstHeading: first };
}

// ---------- links ----------
function makeResolver(rel) {
  const dir = path.posix.dirname(rel);
  return (url) => {
    if (!url || /^(https?:|mailto:|tel:|#|data:)/i.test(url)) return url;
    const [p, hash = ""] = url.split("#");
    const h = hash ? "#" + hash : "";
    if (p.startsWith("/")) return url;
    const target = path.posix.normalize(path.posix.join(dir === "." ? "" : dir, decodeURI(p)));
    if (/\.(md|ipynb)$/i.test(target)) return fileToUrl(target) + h;
    if (target.startsWith("assets/")) return "/" + encodeURI(target) + h;
    return "/" + encodeURI(target) + h;
  };
}

function rewriteLinks(md, resolve) {
  // [text](url) and ![alt](url), leaving code spans alone is good enough here
  return md
    .replace(/(!?\[[^\]]*\]\()(<[^>]+>|[^)\s]+)((?:\s+"[^"]*")?\))/g, (_, a, u, b) => a + resolve(u.replace(/^<|>$/g, "")) + b)
    .replace(/(<img\s[^>]*src=")([^"]+)(")/g, (_, a, u, b) => a + resolve(u) + b);
}

function protectCode(md, fn) {
  // apply fn outside fenced code blocks only
  const parts = md.split(/(^```[\s\S]*?^```\s*$)/m);
  return parts.map((p, i) => (i % 2 ? p : fn(p))).join("");
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeSlug)
  .use(rehypeKatex, { throwOnError: false, strict: false })
  .use(rehypeHighlight, { detect: false, ignoreMissing: true })
  .use(rehypeStringify);

// ---------- pages ----------
let cache;
export function getPages() {
  // keep the cache only for a build; in dev, edits to content/ show on reload
  if (cache && process.env.NODE_ENV === "production") return cache;
  const files = walk(ROOT);
  const pages = files.map((rel) => {
    const isNb = rel.endsWith(".ipynb");
    const raw = isNb ? notebookToMarkdown(rel) : splitFrontmatter(fs.readFileSync(path.join(ROOT, rel), "utf8"));
    let { data, body } = raw;
    let title = data.title;
    if (!title) {
      const h = body.match(/^#\s+(.+)$/m);
      if (h) { title = h[1].replace(/[*_`]/g, "").trim(); body = body.replace(h[0], ""); }
    }
    if (!title) title = path.posix.basename(rel).replace(/\.(md|ipynb)$/, "").replace(/[-_]+/g, " ");
    return {
      rel, url: fileToUrl(rel), title: String(title), short: String(data.short_title || title),
      subtitle: data.subtitle || "", date: data.date ? new Date(data.date) : null, data, body, isNb,
      lang: rel.startsWith("id/") ? "id" : "en",
    };
  });
  cache = pages;
  return pages;
}

export function renderPage(page) {
  const resolve = makeResolver(page.rel);
  let md = page.body;
  md = protectCode(md, (s) => rewriteLinks(expandInline(s), resolve));
  md = expandDirectives(md, resolve);
  // repeated blank lines from converted Medium posts
  md = md.replace(/\n{3,}/g, "\n\n");
  // drop the "English · Bahasa Indonesia" switch lines, the header has one
  md = md.replace(/^\*\*(English|Bahasa Indonesia)\*\* · \[[^\]]+\]\([^)]+\)\s*$/m, "");
  md = md.replace(/^\[(English|Bahasa Indonesia)\]\([^)]+\) · \*\*[^*]+\*\*\s*$/m, "");
  const html = String(processor.processSync(md));
  const headings = [...html.matchAll(/<h([23]) id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => ({
    depth: Number(m[1]), id: m[2],
    text: m[3].replace(/<[^>]+>/g, "").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').trim(),
  }));
  return { html, headings, hasMermaid: html.includes('class="mermaid"'), hasMath: html.includes("katex") };
}

// ---------- navigation tree from site.config toc ----------
function expandToc(items, pages) {
  const byRel = new Map(pages.map((p) => [p.rel, p]));
  const out = [];
  for (const it of items) {
    if (it.file) {
      const p = byRel.get(it.file);
      if (!p) continue;
      out.push({ url: p.url, title: it.title || p.short, children: it.children ? expandToc(it.children, pages) : [] });
    } else if (it.pattern) {
      if (it.hidden) continue;
      const re = new RegExp("^" + it.pattern.replace(/\./g, "\\.").replace(/\*/g, "[^/]*") + "$");
      const matched = pages.filter((p) => re.test(p.rel)).sort((a, b) => (it.sort === "desc" ? b.rel.localeCompare(a.rel) : a.title.localeCompare(b.title)));
      out.push(...matched.map((p) => ({ url: p.url, title: p.short, children: [] })));
    } else if (it.url) {
      out.push({ url: it.url, title: it.title, children: [] });
    }
  }
  return out;
}

export function getTree() {
  return expandToc(TOC, getPages());
}

/** The top-level section a URL lives in, with its children, for the side menu. */
export function sectionFor(url) {
  const tree = getTree();
  const find = (nodes, trail) => {
    for (const n of nodes) {
      if (n.url === url) return [...trail, n];
      const r = find(n.children, [...trail, n]);
      if (r) return r;
    }
    return null;
  };
  const trail = find(tree, []) || [];
  // notebooks and unlisted pages: fall back to the closest parent by URL
  if (!trail.length) {
    const parts = url.split("/").filter(Boolean);
    while (parts.length) {
      parts.pop();
      const parentUrl = "/" + parts.join("/");
      const hit = (function f(nodes, tr) { for (const n of nodes) { if (n.url === parentUrl) return [...tr, n]; const r = f(n.children, [...tr, n]); if (r) return r; } return null; })(tree, []);
      if (hit) return { top: hit[0], trail: hit };
    }
    return { top: null, trail: [] };
  }
  return { top: trail[0], trail };
}
