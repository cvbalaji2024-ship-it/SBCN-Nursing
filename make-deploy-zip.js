#!/usr/bin/env node
/**
 * Packs the website into a zip that is ready to upload to any web server.
 *
 *   node make-deploy-zip.js
 *     -> dist/sbcn-website-deploy.zip
 *
 * - Contains only the files the website needs (pages, styles.css, script.js, assets/,
 *   sitemap.xml, robots.txt, site.webmanifest, .htaccess, web.config). Editing files
 *   (partials/, build-chrome.js, README.md, .github/, this script) are left out.
 * - Files sit at the top level of the zip: extract it straight into the web root
 *   (public_html/, wwwroot/, /var/www/html/) and index.html is in the right place.
 * - Paths use forward slashes, as the zip standard requires. (Zips made by Windows
 *   PowerShell 5 use backslashes, which Linux servers such as cPanel unpack as flat
 *   files named "assets\logos\sbcn.avif", breaking every image, style and link.)
 *
 * No npm packages: uses only Node's built-in zlib.
 */
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = __dirname;
const OUT_DIR = path.join(ROOT, "dist");
const OUT = path.join(OUT_DIR, "sbcn-website-deploy.zip");

// What the website is made of. Anything else in the folder is for editing only.
const TOP_LEVEL = (name) =>
  /\.html$/.test(name) ||
  ["styles.css", "script.js", "sitemap.xml", "robots.txt", "site.webmanifest", ".htaccess", "web.config"].includes(name);
const DIRS = ["assets"];
const SKIP = /(^|\/)(Thumbs\.db|desktop\.ini|\.DS_Store|~\$.*|.*\.(bak|tmp|orig))$/i;

function walk(dir, base = "") {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (SKIP.test(rel)) continue;
    if (e.isDirectory()) out.push({ dir: true, rel }, ...walk(path.join(dir, e.name), rel));
    else out.push({ dir: false, rel, full: path.join(dir, e.name) });
  }
  return out;
}

const entries = [
  ...fs.readdirSync(ROOT, { withFileTypes: true }).filter((e) => e.isFile() && TOP_LEVEL(e.name)).map((e) => ({ dir: false, rel: e.name, full: path.join(ROOT, e.name) })),
  ...DIRS.flatMap((d) => [{ dir: true, rel: d }, ...walk(path.join(ROOT, d), d)]),
];
if (!entries.some((e) => e.rel === "index.html")) throw new Error("index.html not found: run this from the project folder");

/* ---- minimal ZIP writer (deflate, UTF-8 names, forward slashes) ---- */
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const now = new Date();
const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

const chunks = [], central = [];
let offset = 0;
for (const e of entries) {
  const name = Buffer.from(e.dir ? `${e.rel}/` : e.rel, "utf8");
  const data = e.dir ? Buffer.alloc(0) : fs.readFileSync(e.full);
  const deflated = e.dir ? data : zlib.deflateRawSync(data, { level: 9 });
  const useDeflate = !e.dir && deflated.length < data.length;
  const body = useDeflate ? deflated : data;
  const crc = crc32(data);

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
  local.writeUInt16LE(useDeflate ? 8 : 0, 8); local.writeUInt16LE(dosTime, 10); local.writeUInt16LE(dosDate, 12);
  local.writeUInt32LE(crc, 14); local.writeUInt32LE(body.length, 18); local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
  chunks.push(local, name, body);

  const cen = Buffer.alloc(46);
  cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(0x031e, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8);
  cen.writeUInt16LE(useDeflate ? 8 : 0, 10); cen.writeUInt16LE(dosTime, 12); cen.writeUInt16LE(dosDate, 14);
  cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(body.length, 20); cen.writeUInt32LE(data.length, 24);
  cen.writeUInt16LE(name.length, 28);
  // Unix permissions so Linux servers can read the files: dirs 755, files 644.
  cen.writeUInt32LE((((e.dir ? 0o40755 : 0o100644) << 16) | (e.dir ? 0x10 : 0)) >>> 0, 38);
  cen.writeUInt32LE(offset, 42);
  central.push(cen, name);
  offset += local.length + name.length + body.length;
}
const cenSize = central.reduce((n, b) => n + b.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
end.writeUInt32LE(cenSize, 12); end.writeUInt32LE(offset, 16);

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([...chunks, ...central, end]));
const files = entries.filter((e) => !e.dir).length;
console.log(`Created ${path.relative(ROOT, OUT)}: ${files} files, ${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB`);
console.log("Upload it to the server and extract it into the web root (index.html must end up directly inside it).");
