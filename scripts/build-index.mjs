#!/usr/bin/env node
// Builds the home page (index.html) for the Payment Integrity design workbench.
// Every top-level folder that has an index.html becomes a card. Run: node scripts/build-index.mjs
//
// Optional per folder:
//   <meta name="description" content="..."> in its index.html, or a README.md whose first
//   plain paragraph is used as the card description.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = new Set(["node_modules", "scripts"]);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const titleCase = (slug) => slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function git(...args) {
  try {
    return execFileSync("git", ["-C", root, ...args], { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

function readmeDescription(dir) {
  const file = path.join(dir, "README.md");
  if (!existsSync(file)) return "";
  const para = readFileSync(file, "utf-8").split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith("#"));
  return para ? para.replace(/\s+/g, " ") : "";
}

function entryFor(folder) {
  const dir = path.join(root, folder);
  const html = readFileSync(path.join(dir, "index.html"), "utf-8");
  const title = /<title>([^<]*)<\/title>/i.exec(html)?.[1]?.trim();
  const meta = /<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i.exec(html)?.[1]?.trim();
  const [iso = "", author = ""] = git("log", "-1", "--format=%cI|%an", "--", folder, `:(exclude)${folder}/README.md`).split("|");
  return {
    folder,
    title: title ? decode(title) : titleCase(folder),
    description: meta ? decode(meta) : readmeDescription(dir),
    updated: iso,
    author,
  };
}

const entries = readdirSync(root)
  .filter((n) => !n.startsWith(".") && !SKIP.has(n) && statSync(path.join(root, n)).isDirectory() && existsSync(path.join(root, n, "index.html")))
  .map(entryFor)
  .sort((a, b) => (b.updated || "").localeCompare(a.updated || "") || a.title.localeCompare(b.title));

const titleCounts = new Map();
for (const e of entries) titleCounts.set(e.title, (titleCounts.get(e.title) || 0) + 1);
for (const e of entries) if (titleCounts.get(e.title) > 1) e.title = `${e.title} (${titleCase(e.folder)})`;

const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "");

const cards = entries
  .map(
    (e) => `    <a class="card" href="${esc(encodeURI(e.folder))}/" data-search="${esc(`${e.title} ${e.description} ${e.author}`.toLowerCase())}">
      <h2>${esc(e.title)}</h2>
      ${e.description ? `<p>${esc(e.description)}</p>` : ""}
      <div class="meta">${e.updated ? `Updated ${esc(fmt(e.updated))}` : ""}</div>
    </a>`,
  )
  .join("\n");

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Payment Integrity Design Workbench</title>
<meta name="description" content="Clickable design prototypes for Cohere Health payment integrity.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@500;600;700;800&family=Work+Sans:wght@400;500&display=swap" rel="stylesheet">
<style>
  :root {
    color-scheme: light dark;
    --royal: #6948A6;
    --ink: #212936;
    --muted: #657286;
    --hairline: #d5e5ea;
    --page-bg: #eef8fb;
    --card: #ffffff;
    --focus: #039EC3;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --royal: #b79ce8;
      --ink: #eaf1f5;
      --muted: #a9b7c6;
      --hairline: #26364f;
      --page-bg: #0d172b;
      --card: #14213a;
      --focus: #5ad5f2;
    }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--page-bg); color: var(--ink); font: 400 16px/1.5 "Work Sans", system-ui, sans-serif; }
  main { max-width: 1040px; margin: 0 auto; padding: 48px 16px 64px; }
  h1 { margin: 0 0 4px; font: 800 32px/1.2 Figtree, system-ui, sans-serif; }
  .lede { margin: 0 0 24px; color: var(--muted); }
  .count { color: var(--muted); font-size: 14px; margin: 16px 0 12px; }
  input[type="search"] { width: 100%; max-width: 420px; padding: 10px 14px; font: inherit; color: var(--ink); background: var(--card); border: 1px solid var(--hairline); border-radius: 8px; }
  input[type="search"]:focus-visible, .card:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 16px; }
  .card[hidden] { display: none; }
  .card { display: flex; flex-direction: column; gap: 8px; padding: 20px; color: inherit; text-decoration: none; background: var(--card); border: 1px solid var(--hairline); border-radius: 12px; transition: border-color .15s, transform .15s; }
  .card:hover { border-color: var(--royal); transform: translateY(-2px); }
  .card h2 { margin: 0; font: 700 18px/1.3 Figtree, system-ui, sans-serif; color: var(--royal); }
  .card p { margin: 0; color: var(--muted); font-size: 15px; }
  .meta { margin-top: auto; padding-top: 8px; color: var(--muted); font-size: 13px; }
  .empty { display: none; color: var(--muted); }
  @media (prefers-reduced-motion: reduce) { .card { transition: none; } .card:hover { transform: none; } }
</style>
</head>
<body>
<main>
  <h1>Payment Integrity Design Workbench</h1>
  <p class="lede">Clickable design prototypes for Cohere Health payment integrity. All data is synthetic.</p>
  <input type="search" id="q" placeholder="Search designs" aria-label="Search designs">
  <p class="count" id="count" aria-live="polite"></p>
  <div class="grid" id="grid">
${cards}
  </div>
  <p class="empty" id="empty">No designs match your search.</p>
</main>
<script>
  const cards = [...document.querySelectorAll(".card")];
  const count = document.getElementById("count");
  const empty = document.getElementById("empty");
  function update() {
    const q = document.getElementById("q").value.trim().toLowerCase();
    let shown = 0;
    for (const c of cards) {
      const match = !q || c.dataset.search.includes(q);
      c.hidden = !match;
      if (match) shown++;
    }
    count.textContent = shown + (shown === 1 ? " design" : " designs");
    empty.style.display = shown ? "none" : "block";
  }
  document.getElementById("q").addEventListener("input", update);
  update();
</script>
</body>
</html>
`;

writeFileSync(path.join(root, "index.html"), page);
console.log(`Wrote index.html with ${entries.length} design${entries.length === 1 ? "" : "s"}:`);
for (const e of entries) console.log(`  ${e.folder}  ->  ${e.title}`);
