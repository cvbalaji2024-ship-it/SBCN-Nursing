#!/usr/bin/env node
/**
 * Syncs the shared site chrome across every page from the single source of truth in partials/.
 *
 *   partials/header.html  ->  <!-- partial:header --> ... <!-- /partial:header -->
 *   partials/latest.html  ->  <!-- partial:latest --> ... <!-- /partial:latest -->
 *   partials/footer.html  ->  <!-- partial:footer --> ... <!-- /partial:footer -->
 *
 * Each page keeps its own <head> (title, description, SEO tags), page heading and content.
 * Only the marked regions are replaced, and only on pages that have the markers
 * (404.html has no "latest" ticker, so it is left without one).
 *
 * The highlighted menu item is kept per page: the script reads which top-level menu item
 * carries aria-current="page" in the page before replacing the header, then puts it back
 * on the same item in the fresh copy.
 *
 * Usage:
 *   node build-chrome.js            dry run: reports which pages would change
 *   node build-chrome.js --write    applies the changes
 *
 * Nothing here runs on the web server; the pages work as they are.
 */
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const WRITE = process.argv.includes("--write");
const NAMES = ["header", "latest", "footer"];

// A partial file starts with an explanatory comment; everything after it is the shared HTML.
function readPartial(name) {
  const raw = fs.readFileSync(path.join(ROOT, "partials", `${name}.html`), "utf8").replace(/\r\n/g, "\n");
  return raw.replace(/^<!--[\s\S]*?-->\n/, "").replace(/\s+$/, "");
}
const partials = Object.fromEntries(NAMES.map((n) => [n, readPartial(n)]));

// Label of the top-level menu item marked as the current section, e.g. "Home" or "About".
function activeLabel(headerHtml) {
  const m = headerHtml.match(/<li><a href="[^"]*" aria-current="page">([^<]+)<\/a>/) ||
            headerHtml.match(/<li><button type="button" aria-expanded="false" aria-current="page">([^<]+?) </);
  return m ? m[1] : null;
}

function markActive(headerHtml, label) {
  if (!label) return headerHtml;
  const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return headerHtml
    .replace(new RegExp(`(<li><a href="[^"]*")>(${esc})</a>`), '$1 aria-current="page">$2</a>')
    .replace(new RegExp(`(<li><button type="button" aria-expanded="false")>(${esc}) <`), '$1 aria-current="page">$2 <');
}

let changed = 0;
const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")).sort();
for (const file of pages) {
  const full = path.join(ROOT, file);
  const original = fs.readFileSync(full, "utf8");
  const eol = original.includes("\r\n") ? "\r\n" : "\n";
  let html = original.replace(/\r\n/g, "\n");
  const updated = [];

  for (const name of NAMES) {
    const open = `<!-- partial:${name} -->\n`, close = `\n<!-- /partial:${name} -->`;
    const a = html.indexOf(open);
    if (a === -1) continue;
    const b = html.indexOf(close, a);
    if (b === -1) { console.warn(`  ! ${file}: ${open.trim()} has no closing marker, skipped`); continue; }
    const current = html.slice(a + open.length, b);
    const fresh = name === "header" ? markActive(partials.header, activeLabel(current)) : partials[name];
    if (current !== fresh) {
      html = html.slice(0, a + open.length) + fresh + html.slice(b);
      updated.push(name);
    }
  }

  if (updated.length) {
    changed++;
    console.log(`  ${WRITE ? "updated" : "would update"} ${file}: ${updated.join(", ")}`);
    if (WRITE) fs.writeFileSync(full, html.replace(/\n/g, eol));
  }
}

console.log(changed
  ? `${changed} page(s) ${WRITE ? "updated" : "out of date; run: node build-chrome.js --write"}`
  : `All ${pages.length} pages are in sync with partials/.`);
