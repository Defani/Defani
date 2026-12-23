// Turns the colon-fence blocks used in the content (:::{card}, ::::{grid}, :::{figure} ...)
// into HTML with Markdown inside, before the Markdown is parsed.
// Blank lines around every tag let the Markdown inside a block parse normally.

const OPEN = /^(\s*)(:{3,}|`{3,})\{([a-zA-Z][\w-]*)\}\s*(.*)$/;
const OPTION = /^\s*:([a-zA-Z][\w-]*):\s*(.*)$/;
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const ADMONITIONS = {
  note: "Note", tip: "Tip", important: "Important", warning: "Warning", caution: "Caution",
  attention: "Attention", danger: "Danger", error: "Error", hint: "Hint", seealso: "See also", admonition: "Note",
};

/**
 * @param {string} text Markdown with directives
 * @param {(url: string) => string} resolve maps a path in the content to a site URL
 */
export function expandDirectives(text, resolve) {
  const lines = text.split(/\r?\n/);
  return render(lines, resolve).join("\n");
}

function render(lines, resolve) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(OPEN);
    if (!m) { out.push(line); continue; }
    const [, , fence, name, arg] = m;
    // find the closing fence: same characters, same length, alone on its line
    let j = i + 1;
    const close = new RegExp(`^\\s*${fence[0] === "`" ? "`" : ":"}{${fence.length}}\\s*$`);
    let depth = 0;
    for (; j < lines.length; j++) {
      const inner = lines[j].match(OPEN);
      if (inner && inner[2] === fence) depth++;
      else if (close.test(lines[j])) { if (depth === 0) break; depth--; }
    }
    let body = lines.slice(i + 1, j);
    const opts = {};
    while (body.length && OPTION.test(body[0])) {
      const [, k, v] = body[0].match(OPTION);
      opts[k] = v.trim();
      body = body.slice(1);
    }
    out.push(...block(name, arg.trim(), opts, body, resolve));
    i = j;
  }
  return out;
}

function inner(body, resolve) {
  return ["", ...render(body, resolve), ""];
}

function block(name, arg, opts, body, resolve) {
  const id = opts.label ? ` id="${esc(opts.label)}"` : "";
  switch (name) {
    case "grid": {
      const cols = (arg || "1 2 2 2").split(/\s+/).map(Number).filter(Boolean);
      const lg = cols[cols.length - 1] || 2;
      return ["", `<div class="grid" style="--cols:${lg}">`, ...inner(body, resolve), "</div>", ""];
    }
    case "card": {
      const link = opts.link ? resolve(opts.link) : "";
      const title = arg
        ? link ? `<h3 class="card-title"><a class="card-link" href="${esc(link)}">${esc(arg)}</a></h3>` : `<h3 class="card-title">${esc(arg)}</h3>`
        : link ? `<a class="card-link card-link-only" href="${esc(link)}" aria-label="Open"></a>` : "";
      return ["", `<div class="card${link ? " is-linked" : ""}"${id}>`, title, ...inner(body, resolve), "</div>", ""];
    }
    case "figure": {
      const src = resolve(arg);
      const style = opts.width ? ` style="max-width:${esc(opts.width)}"` : "";
      const caption = body.join("\n").trim();
      return [
        "", `<figure class="figure"${id}>`, `<img src="${esc(src)}" alt="${esc(opts.alt || caption.slice(0, 120))}" loading="lazy"${style}>`,
        ...(caption ? ["<figcaption>", "", ...render(body, resolve), "", "</figcaption>"] : []),
        "</figure>", "",
      ];
    }
    case "image": {
      const src = resolve(arg);
      const style = opts.width ? ` style="width:${esc(opts.width)}"` : "";
      const cls = ["image", opts.align ? `align-${opts.align}` : "", opts.class || ""].join(" ").trim();
      const alt = opts.alt || "";
      const round = /^Foto /.test(alt) ? " is-avatar" : "";
      return ["", `<p class="${cls}${round}"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy"${style}></p>`, ""];
    }
    case "iframe": {
      const src = resolve(arg);
      const caption = body.join("\n").trim();
      return [
        "", `<figure class="embed"${id}><div class="embed-frame"><iframe src="${esc(src)}" loading="lazy" allowfullscreen></iframe></div>`,
        ...(caption ? ["<figcaption>", "", ...render(body, resolve), "", "</figcaption>"] : []), "</figure>", "",
      ];
    }
    case "dropdown":
      return ["", `<details class="dropdown"${id}>`, `<summary>${esc(arg || "Details")}</summary>`, ...inner(body, resolve), "</details>", ""];
    case "tab-set":
      return ["", `<div class="tab-set">`, ...inner(body, resolve), "</div>", ""];
    case "tab-item":
      return ["", `<div class="tab-item" data-label="${esc(arg)}">`, ...inner(body, resolve), "</div>", ""];
    case "mermaid":
      return ["", `<pre class="mermaid">${esc(body.join("\n"))}</pre>`, ""];
    case "math":
      return ["", "$$", ...body, "$$", ""];
    case "code":
    case "code-block":
    case "code-cell":
      return ["", "```" + (arg || ""), ...body, "```", ""];
    default: {
      if (name in ADMONITIONS) {
        const title = arg || ADMONITIONS[name];
        return ["", `<aside class="admonition ${name}"${id}>`, `<p class="admonition-title">${esc(title)}</p>`, ...inner(body, resolve), "</aside>", ""];
      }
      return inner(body, resolve);
    }
  }
}

/** Inline roles and target labels: {sup}`2`, {sub}`x`, (label)= */
export function expandInline(text) {
  return text
    .replace(/\{(sup|sub|kbd|del|u)\}`([^`]+)`/g, (_, r, v) => `<${r === "u" ? "u" : r}>${esc(v)}</${r === "u" ? "u" : r}>`)
    .replace(/\{(abbr)\}`([^`(]+)(?:\(([^)]*)\))?`/g, (_, r, v, t) => `<abbr title="${esc(t || "")}">${esc(v.trim())}</abbr>`)
    .replace(/\{[a-z]+\}`([^`]+)`/g, "`$1`")
    .replace(/^\(([\w-]+)\)=\s*$/gm, '<a id="$1" class="anchor-target"></a>\n');
}
