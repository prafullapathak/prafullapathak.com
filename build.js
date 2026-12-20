/*
  Runs automatically on Vercel at every deploy (see vercel.json).
  Copies the site into /public and, for every post in posts.js, writes a small
  page at /blog/<slug> carrying that post's own title, summary and cover image,
  so shared links show the essay's preview on WhatsApp, LinkedIn, X and others.
  Visitors are sent straight on to the full essay on the blog page.
  You never need to run or edit this file.
*/
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = 'https://prafullapathak.com', ROOT = __dirname, OUT = path.join(ROOT, 'public');
const SKIP = new Set(['.git', '.github', '.vercel', 'public', 'node_modules', 'build.js', 'posts', 'drafts.js', 'HOW-TO-PUBLISH.md']);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of fs.readdirSync(ROOT)) {
  if (SKIP.has(f) || f.startsWith('.')) continue;
  fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true });
}

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'posts.js'), 'utf8'), ctx);
let POSTS = (ctx.window.POSTS || []).filter(p => p && p.slug);

/* ---- new posts written as simple text files in /posts ---- */
const slugify = t => String(t).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const MD_DIR = path.join(ROOT, 'posts');
const fromFiles = [];
if (fs.existsSync(MD_DIR)) {
  for (const f of fs.readdirSync(MD_DIR).sort()) {
    if (!/\.(md|txt)$/i.test(f) || f.startsWith('_') || /^readme/i.test(f)) continue;
    let raw = fs.readFileSync(path.join(MD_DIR, f), 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    const meta = {};
    const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
    if (m) {
      for (const line of m[1].split('\n')) {
        const k = line.match(/^\s*([A-Za-z]+)\s*:\s*(.*)$/);
        if (k) meta[k[1].toLowerCase()] = k[2].trim().replace(/^["']|["']$/g, '');
      }
      raw = raw.slice(m[0].length);
    }
    if (!meta.title) { console.warn('Skipping ' + f + ': no title'); continue; }
    if (/^(yes|true)$/i.test(meta.draft || '')) continue;
    const body = [];
    for (let blockTxt of raw.split(/\n\s*\n/)) {
      blockTxt = blockTxt.trim();
      if (!blockTxt) continue;
      const img = blockTxt.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      if (img) { body.push({ img: img[2].replace(/^\//, ''), caption: img[1] }); continue; }
      if (/^#{1,3}\s/.test(blockTxt)) { body.push('## ' + blockTxt.replace(/^#{1,3}\s+/, '').replace(/\n/g, ' ')); continue; }
      if (blockTxt.startsWith('>')) { body.push('> ' + blockTxt.split('\n').map(l => l.replace(/^>\s?/, '')).join(' ')); continue; }
      body.push(blockTxt.replace(/\s*\n\s*/g, ' '));
    }
    const slug = slugify(meta.slug || meta.title);
    const post = { slug, title: meta.title, date: meta.date || new Date().toISOString().slice(0, 10), dek: meta.summary || meta.dek || '', cover: (meta.cover || '').replace(/^\//, ''), body };
    if (meta.publish) post.publishOn = meta.publish;
    fromFiles.push(post);
  }
}
if (fromFiles.length) {
  const bySlug = new Map(POSTS.map(p => [p.slug, p]));
  for (const p of fromFiles) bySlug.set(p.slug, p);
  POSTS = [...bySlug.values()];
  fs.writeFileSync(path.join(OUT, 'posts.js'), '/* generated at deploy from posts.js + /posts */\nwindow.POSTS = ' + JSON.stringify(POSTS, null, 1) + ';\n');
}
console.log(`Posts: ${POSTS.length} (${fromFiles.length} from /posts)`);

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const links = h => h.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (m, a, u) => `<a href="${u}">${a}</a>`);
const block = t => {
  if (t && typeof t === 'object') return t.caption ? `<p><em>${esc(t.caption.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'))}</em></p>` : '';
  t = String(t);
  if (t.startsWith('## ')) return `<h2>${esc(t.slice(3))}</h2>`;
  if (t.startsWith('> ')) return `<blockquote>${links(esc(t.slice(2)))}</blockquote>`;
  return `<p>${links(esc(t))}</p>`;
};
const fmt = d => { const x = new Date(d + 'T12:00:00Z'); return isNaN(x) ? '' : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };
const ogImage = cover => {
  if (!cover) return SITE + '/og.jpg';
  if (/^https?:/.test(cover)) return cover;
  const c = String(cover).trim().replace(/^\//, '');
  const jpg = c.replace(/\.(webp|png|jpe?g)$/i, '-og.jpg');
  return SITE + '/' + (fs.existsSync(path.join(ROOT, jpg)) ? jpg : c);
};

fs.mkdirSync(path.join(OUT, 'blog'), { recursive: true });
for (const p of POSTS) {
  const url = `${SITE}/blog/${p.slug}`, img = ogImage(p.cover);
  const body = (Array.isArray(p.body) ? p.body : []).map(block).join('\n');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)} · The Fine Print</title>
<meta name="description" content="${esc(p.dek)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Prafulla Pathak">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.dek)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:alt" content="${esc(p.title)}">
<meta property="article:published_time" content="${esc(p.date)}">
<meta property="article:author" content="Prafulla Pathak">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@sarngarava">
<meta name="twitter:creator" content="@sarngarava">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.dek)}">
<meta name="twitter:image" content="${img}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script>location.replace('/blog'+location.search+'#${p.slug}')</script>
<style>body{margin:0;background:#171D25;color:#EDF0F4;font:18px/1.7 Georgia,serif}main{max-width:680px;margin:0 auto;padding:48px 22px}a{color:#F2A88A}h1{font-weight:400;font-size:38px;line-height:1.15;margin:8px 0 12px}.m{font:14px system-ui,sans-serif;color:#A2ABB7}.d{font-style:italic;color:#C9D0D8}blockquote{margin:24px 0;padding-left:18px;border-left:2px solid #F2A88A;font-style:italic}</style>
</head>
<body>
<main>
<p class="m"><a href="/blog">The Fine Print</a> · ${fmt(p.date)} · Prafulla Pathak</p>
<h1>${esc(p.title)}</h1>
<p class="d">${esc(p.dek)}</p>
${body}
<p class="m"><a href="/blog#${p.slug}">Read on the blog</a> · <a href="/">prafullapathak.com</a></p>
</main>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, 'blog', p.slug + '.html'), html);
}

/* sitemap with every post included */
const today = new Date().toISOString().slice(0, 10);
const pages = [['', '1.0'], ['blog', '0.9'], ['commentary', '0.8'], ['art', '0.8'], ['contact', '0.6'], ['card', '0.4']];
let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
for (const [u, pr] of pages) xml += `  <url><loc>${SITE}/${u}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>\n`;
for (const p of POSTS) xml += `  <url><loc>${SITE}/blog/${p.slug}</loc><lastmod>${esc(p.date)}</lastmod><priority>0.7</priority></url>\n`;
xml += '</urlset>\n';
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), xml);


/* stamp this deploy onto key file links so browsers always fetch the newest copy */
const V = Date.now().toString(36);
for (const f of fs.readdirSync(OUT).filter(f => f.endsWith('.html'))) {
  const p = path.join(OUT, f);
  let h = fs.readFileSync(p, 'utf8');
  h = h.replace(/posts\.js(\?v=[\w]+)?"/g, `posts.js?v=${V}"`)
       .replace(/'mosaic\.png'/g, `'mosaic.png?v=${V}'`)
       .replace(/sub\/s\$\{i\+1\}\.webp/g, `sub/s\${i+1}.webp?v=${V}`);
  fs.writeFileSync(p, h);
}

console.log(`Built ${POSTS.length} post pages into /public/blog (version ${V})`);
