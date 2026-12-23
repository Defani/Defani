// Site settings: the name, the top menu and the page order of each section.
// Pages themselves are Markdown files in content/.

export const site = {
  name: "Defani Arman Alfitriansyah",
  short: "Defani Arman",
  tagline: "Forester · Remote Sensing & GIS Analyst · Open-source Geospatial Developer",
  description:
    "Forester and remote sensing analyst. Forest carbon modeling, GIS databases and WebGIS for agroforestry, and open-source geospatial tools.",
  email: "defaniarman@gmail.com",
  book: {
    en: "Buy the book",
    id: "Beli bukunya",
    url: "https://modul-gis-defani.myr.id/ebook/tpanduan-praktis-sql-duckdb-di-geolibre",
  },
  social: [
    { name: "GitHub", url: "https://github.com/Defani", icon: "github" },
    { name: "LinkedIn", url: "https://linkedin.com/in/defaniarmanalfitriansyah", icon: "linkedin" },
    { name: "Medium", url: "https://medium.com/@defaniarman", icon: "medium" },
    { name: "Instagram", url: "https://www.instagram.com/49s.lab", icon: "instagram" },
    { name: "RPubs", url: "https://rpubs.com/defanii", icon: "rstudioide" },
    { name: "QGIS plugin", url: "https://plugins.qgis.org/plugins/qrviz/", icon: "qgis" },
  ],
};

// Top menu. `match` marks the item active on its sub-pages too.
export const nav = {
  en: [
    { title: "Projects", url: "/projects" },
    { title: "Thesis", url: "/skripsi" },
    { title: "Blog", url: "/blog" },
    { title: "Plugins", url: "/plugins" },
    { title: "Library", url: "/perpus" },
    { title: "Tutorials", url: "/tutorial", match: ["/repos/tutorial"] },
    { title: "Repositories", url: "/repositori", match: ["/repos/alat"] },
    { title: "Contact", url: "/contact" },
  ],
  id: [
    { title: "Proyek", url: "/id/projects" },
    { title: "Skripsi", url: "/skripsi" },
    { title: "Blog", url: "/blog" },
    { title: "Plugin", url: "/id/plugins" },
    { title: "Perpustakaan", url: "/id/perpus" },
    { title: "Tutorial", url: "/id/tutorial" },
    { title: "Repositori", url: "/id/repositori" },
    { title: "Kontak", url: "/id/contact" },
  ],
};

// Footer columns
export const footer = {
  en: [
    { title: "Work", links: [["Projects", "/projects"], ["Plugins", "/plugins"], ["WebGIS", "/webgis"], ["Dashboard", "/dashboard"], ["Repositories", "/repositori"]] },
    { title: "Learn", links: [["Tutorials", "/tutorial"], ["Blog", "/blog"], ["Library", "/perpus"], ["Guides", "/panduan"], ["Book: SQL DuckDB", "/modul"]] },
    { title: "About", links: [["Thesis", "/skripsi"], ["Expertise", "/expertise"], ["Tools", "/tools"], ["Contact", "/contact"], ["Bahasa Indonesia", "/id"]] },
  ],
  id: [
    { title: "Karya", links: [["Proyek", "/id/projects"], ["Plugin", "/id/plugins"], ["WebGIS", "/id/webgis"], ["Dashboard", "/id/dashboard"], ["Repositori", "/id/repositori"]] },
    { title: "Belajar", links: [["Tutorial", "/id/tutorial"], ["Blog", "/blog"], ["Perpustakaan", "/id/perpus"], ["Panduan", "/id/panduan"], ["Buku: SQL DuckDB", "/id/modul"]] },
    { title: "Tentang", links: [["Skripsi", "/skripsi"], ["Keahlian", "/id/expertise"], ["Tools", "/id/tools"], ["Kontak", "/id/contact"], ["English", "/"]] },
  ],
};

// Page order, used for the side menu of each section.
export const toc = [
  { file: "index.md" },
  { file: "projects.md" },
  { file: "blog.md", children: [{ pattern: "blog/*.md", sort: "desc" }] },
  { file: "dashboard.md" },
  { file: "plugins.md" },
  { file: "webgis.md" },
  { file: "modul.md" },
  { file: "perpus.md" },
  { file: "panduan.md" },
  { file: "repositori.md", children: [{ pattern: "repos/alat/*.md" }] },
  {
    file: "tutorial.md",
    children: [{ file: "tutorial/terrio-toolbox.md" }, { pattern: "repos/tutorial/*.md" }, { pattern: "repos/tutorial/rpubs/*.md" }],
  },
  { file: "expertise.md" },
  { file: "tools.md" },
  { file: "contact.md" },
  {
    file: "id/index.md",
    title: "Bahasa Indonesia",
    children: [
      { file: "id/projects.md" }, { file: "id/dashboard.md" }, { file: "id/plugins.md" }, { file: "id/webgis.md" },
      { file: "id/modul.md" }, { file: "id/perpus.md" }, { file: "id/panduan.md" }, { file: "id/repositori.md" },
      { file: "id/tutorial.md" }, { file: "id/expertise.md" }, { file: "id/tools.md" }, { file: "id/contact.md" },
    ],
  },
];
