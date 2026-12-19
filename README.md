# SBCN Website – Sri Balaji College of Nursing, Renigunta

Static, SEO-optimised website. Plain HTML, CSS and JavaScript: no framework, no build step, no npm packages.

## Deploying

**This folder is the website.** It needs no build, no Node.js and no server settings on the server.

### Recommended: the deploy zip

```bash
node make-deploy-zip.js     # creates dist/sbcn-website-deploy.zip
```

1. Upload `dist/sbcn-website-deploy.zip` to the server (cPanel File Manager, FTP or RDP).
2. Extract it **directly into the web root**: `public_html/` on cPanel, `C:\inetpub\wwwroot\` on IIS, `/var/www/html/` on Linux. `index.html` must end up directly inside that folder.
3. Delete the zip from the server.

The zip holds only the website files (no editing files), at its top level, with standard forward-slash paths. Do not zip the folder with Windows "Send to → Compressed folder" or PowerShell `Compress-Archive` for a Linux server: those can store paths with backslashes, which cPanel unpacks as flat files named `assets\logos\…`, and the site then shows without images or styles.

### Or upload the files directly

- **Site at the domain root** (`sribalajicollegeofnursing.org`): upload the *contents* of this folder into the web root.
- **Site in a sub-folder** (e.g. `server/SBCN-Nursing/`): upload the folder itself. All links are relative, so it works there too.
- It also works by double-clicking `index.html`, and on GitHub Pages, Netlify or Cloudflare Pages.

## Project structure

```
SBCN-Nursing/
├── index.html                  Home
├── about.html                  About, vision & mission, approvals
├── courses.html                B.Sc Nursing
├── academics.html              Curriculum, examinations, calendar
├── departments.html
├── admissions.html
├── facilities.html             Labs, clinical training, hostel, security
├── library.html
├── services.html
├── gallery.html
├── mandatory-disclosure.html   INC / APNMC / Dr. NTRUHS disclosure
├── contact.html
├── 404.html                    "Page not found" page
├── styles.css                  All design: colours, fonts, layout
├── script.js                   Menu, tabs, gallery viewer
├── assets/
│   ├── logos/                  College and council emblems (AVIF)
│   ├── photos/                 Campus photographs (AVIF)
│   ├── documents/              Approval letters and other PDFs
│   ├── logo-32/180/192/512.png Browser and phone icons
│   └── og-image.jpg            Picture shown when a link is shared
├── partials/                   Shared header, news ticker and footer (see below)
│   ├── header.html
│   ├── latest.html
│   └── footer.html
├── build-chrome.js             Copies partials/ into every page
├── make-deploy-zip.js          Creates dist/sbcn-website-deploy.zip for uploading
├── sitemap.xml, robots.txt, site.webmanifest
├── .htaccess, web.config       Optional extras for Apache and IIS (404 page, caching, .avif type)
├── .github/workflows/pages.yml Publishes the site to GitHub Pages on every push
└── README.md
```

`partials/`, `build-chrome.js`, `make-deploy-zip.js`, `.github/` and `README.md` are only for editing. They are harmless on a server, and on Apache `.htaccess` hides them from visitors.

## Editing

**Page content:** open the page (for example `about.html`) and edit it directly. Each page holds its own title, description and SEO tags in `<head>`.

**Header, menu, news ticker or footer:** these are the same on every page. Edit them once in `partials/`, then run:

```bash
node build-chrome.js            # dry run: lists pages that would change
node build-chrome.js --write    # copies partials/ into every page
```

Inside each page, the shared parts sit between markers like `<!-- partial:footer -->` and `<!-- /partial:footer -->`. Do not edit between these markers in a page, because the next sync overwrites it. Each page keeps its own highlighted menu item.

**Phone numbers and email** appear in the shared header and footer (edit `partials/`) and also in some page texts (`contact.html`, `admissions.html`, `mandatory-disclosure.html`, `facilities.html`, `library.html`), and in the `<script type="application/ld+json">` block at the top of each page. Search the folder for the old number to find every place.

**Design:** `styles.css`. All colours are CSS variables at the top. **Behaviour:** `script.js`.

## Images and documents

- Save page images as **AVIF** in `assets/photos/` (photos) or `assets/logos/` (emblems). Keep full-size originals outside this folder, so they are not uploaded.
- Exceptions, kept as PNG/JPG for compatibility: browser icons (`assets/logo-*.png`) and the social-sharing image (`assets/og-image.jpg`). WhatsApp and Facebook do not reliably show AVIF previews.
- PDFs go in `assets/documents/`; link them from the page, e.g. `<a href="assets/documents/INC.pdf">`.
- Free converter: https://squoosh.app (choose AVIF, quality 50-60, width up to 1800px).
- To add a gallery photo, copy one `<figure>` block in `gallery.html` and change the file name and caption.

## If the page does not show on the server

| What you see | Cause | Fix |
|---|---|---|
| File listing, "Index of /", or 403 Forbidden | You are looking one folder above the site | Open `…/SBCN-Nursing/` or upload the folder's contents into the web root |
| 500 Internal Server Error (Apache) | The host rejects a line in `.htaccess` | Delete `.htaccess` (the site works without it) and send the server error log line |
| Page text shows but photos are blank (IIS) | IIS does not know `.avif` | Make sure `web.config` was uploaded |
| Old version still shows | Browser cache | Press Ctrl+F5 |

## Before going live – checklist

- [x] **Domain:** `https://sribalajicollegeofnursing.org`, used in every page's canonical, Open Graph and JSON-LD tags, and in `sitemap.xml` and `robots.txt`. To change it, search and replace it across the folder.
- [ ] Point the domain at the server, install an SSL certificate (https), and make `www.sribalajicollegeofnursing.org` redirect to `https://sribalajicollegeofnursing.org`.
- [ ] Upload the **Academic Calendar PDF** to `assets/documents/` and add a download link on `academics.html` and `mandatory-disclosure.html`.
- [ ] Fill every "To be updated" on `mandatory-disclosure.html` (faculty, examination results).
- [ ] Add nursing-specific photos (skill labs, lamp-lighting ceremony, clinical postings) and the Principal's photo on `about.html`.
- [ ] Add Google Analytics and a Google Search Console verification tag to the `<head>` of each page, then submit `sitemap.xml` in Search Console.
- [ ] Create or claim a **Google Business Profile** for "Sri Balaji College of Nursing, Renigunta". This is the biggest local-SEO win.

## Design

Source Serif 4 (headings) and Source Sans 3 (text). Colours come from the logo: plum #80005B, magenta #D31984 and warm black. Square corners, hairline rules, real campus photography and no decorative animation.

## SEO features included

- Unique title, meta description, keywords and canonical on every page
- Open Graph and Twitter cards (1200×630 OG image)
- JSON-LD: `CollegeOrUniversity` (with address, geo, contact points, parent org), `BreadcrumbList`, `Course` list, and `FAQPage` for the FAQ accordions
- `sitemap.xml`, `robots.txt`, a web manifest, and `.htaccess` (404, gzip, caching)
- Semantic HTML: one H1 per page, breadcrumbs, landmarks, and accessible labels
- Fast: no JS framework, lazy-loaded images and map, optimised logos
- Local-SEO keywords: Tirupati, Renigunta, Andhra Pradesh, and the nursing course names
