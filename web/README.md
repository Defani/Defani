# defani site

Personal site of Defani Arman Alfitriansyah, built with [Astro](https://astro.build) and deployed on Vercel.

## Writing

Every page is a Markdown file in `content/`. The file path is the URL:

| File | URL |
| --- | --- |
| `content/index.md` | `/` |
| `content/projects.md` | `/projects` |
| `content/blog/2025-07-18-my-post.md` | `/blog/2025-07-18-my-post` |
| `content/id/projects.md` | `/id/projects` (Indonesian) |

Images go in `content/assets/` and are linked relative to the page, for example `![Map](assets/map.png)`.
Jupyter notebooks (`.ipynb`) in `content/` become pages too, with their outputs.

Blocks you can use inside Markdown:

```markdown
::::{grid} 1 2 3 3
:::{card} Card title
:link: projects.md
Text of the card.
:::
::::

:::{figure} assets/map.png
Caption under the image.
:::

:::{iframe} https://example.com/embed
:::

:::{dropdown} A question
The answer.
:::

::::{tab-set}
:::{tab-item} First tab
Content
:::
::::

:::{note} Title
A highlighted note.
:::
```

Math works with `$...$` and `$$...$$`, diagrams with a ```` ```{mermaid} ```` block.

The top menu, footer links and the order of pages in each section's side menu are in `src/site.config.mjs`.

## Thesis

`/skripsi` shows the thesis as a flip book. Put the PDF at `public/skripsi/skripsi.pdf`.

## Running it

```powershell
npm install
npm run dev
```

Then open http://localhost:4321. `npm run build` writes the static site to `dist/`.
