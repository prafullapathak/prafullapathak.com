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
/* phones download a ready-made PDF when one exists in /pdf */
for (const p of POSTS) p.pdf = fs.existsSync(path.join(ROOT, 'pdf', p.slug + '.pdf'));
/* charts that readers can save: figs/<slug>-1.png, -2.png ... made by the chart script */
for (const p of POSTS) { let n = 0; while (fs.existsSync(path.join(ROOT, 'figs', `${p.slug}-${n + 1}.png`))) n++; p.figs = n; }
fs.writeFileSync(path.join(OUT, 'posts.js'), '/* generated at deploy from posts.js + /posts */\nwindow.POSTS = ' + JSON.stringify(POSTS, null, 1) + ';\n');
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
  /* a 1200 x 630 share image (1.91:1, the shape X, LinkedIn, Facebook and WhatsApp use), else the older 1200 x 750 one */
  const share = c.replace(/\.(webp|png|jpe?g)$/i, '-share.jpg'), jpg = c.replace(/\.(webp|png|jpe?g)$/i, '-og.jpg');
  return SITE + '/' + (fs.existsSync(path.join(ROOT, share)) ? share : fs.existsSync(path.join(ROOT, jpg)) ? jpg : c);
};

fs.mkdirSync(path.join(OUT, 'blog'), { recursive: true });
/* every essay gets its own address, /blog/<slug>: the full reading page, with that essay's own title,
   description and cover in the head, so links shared on X, LinkedIn or WhatsApp show the essay itself */
const APP = fs.readFileSync(path.join(OUT, 'blog.html'), 'utf8');
const setTag = (h, sel, attr, val) => {
  const re = new RegExp(`<meta ${sel}="${attr.replace(/[:.]/g, '\\$&')}" content="[^"]*">`);
  const tag = `<meta ${sel}="${attr}" content="${val}">`;
  return re.test(h) ? h.replace(re, tag) : h.replace('</head>', tag + '\n</head>');
};
for (const p of POSTS) {
  const url = `${SITE}/blog/${p.slug}`, img = ogImage(p.cover), t = esc(p.title), d = esc(p.dek);
  const body = (Array.isArray(p.body) ? p.body : []).map(block).join('\n');
  let h = APP.replace(/<title>[^<]*<\/title>/, `<title>${t} · The Fine Print</title>`)
             .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`)
             .replace(/<meta property="og:image:(width|height)" content="[^"]*">\n?/g, '');
  h = setTag(h, 'name', 'description', d);
  const wide = /-share\.jpg$/.test(img), alt = esc(p.title + ': cover illustration for the essay by Prafulla Pathak');
  for (const [k, v] of [['og:type', 'article'], ['og:title', t], ['og:description', d], ['og:url', url], ['og:image', img], ['og:image:secure_url', img],
                        ['og:image:type', 'image/jpeg'], ['og:image:width', '1200'], ['og:image:height', wide ? '630' : '750'], ['og:image:alt', alt],
                        ['og:locale', 'en_IN'], ['article:published_time', esc(p.date) + 'T08:00:00+05:30'], ['article:author', 'Prafulla Pathak'],
                        ['article:section', 'The Fine Print']]) h = setTag(h, 'property', k, v);
  /* structured data: search engines and some link previews read this to show the essay as an article */
  const ldj = { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.dek, image: [img], datePublished: p.date + 'T08:00:00+05:30',
    author: { '@type': 'Person', name: 'Prafulla Pathak', url: SITE }, publisher: { '@type': 'Person', name: 'Prafulla Pathak', url: SITE },
    mainEntityOfPage: url, isPartOf: { '@type': 'Blog', name: 'The Fine Print', url: SITE + '/blog' }, keywords: (p.tags || []).join(', ') };
  h = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '');
  h = h.replace('</head>', `<script type="application/ld+json">${JSON.stringify(ldj).replace(/</g, '\\u003c')}</script>\n</head>`);
  for (const tg of (p.tags || [])) h = h.replace('</head>', `<meta property="article:tag" content="${esc(tg)}">\n</head>`);
  for (const [k, v] of [['twitter:card', 'summary_large_image'], ['twitter:title', t], ['twitter:description', d], ['twitter:image', img], ['twitter:image:alt', alt], ['author', 'Prafulla Pathak']]) h = setTag(h, 'name', k, v);
  h = h.replace(/<body([^>]*)>/, `<body$1>\n<noscript><main style="max-width:680px;margin:0 auto;padding:110px 22px 48px;font:18px/1.7 Georgia,serif"><p><a href="/blog">The Fine Print</a> · ${fmt(p.date)} · Prafulla Pathak</p><h1>${t}</h1><p><em>${d}</em></p>\n${body}\n</main></noscript>`);
  fs.writeFileSync(path.join(OUT, 'blog', p.slug + '.html'), h);
}

/* sitemap with every post included */
const today = new Date().toISOString().slice(0, 10);
const pages = [['', '1.0'], ['blog', '0.9'], ['commentary', '0.8'], ['art', '0.8'], ['contact', '0.6'], ['card', '0.4']];
let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
for (const [u, pr] of pages) xml += `  <url><loc>${SITE}/${u}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>\n`;
for (const p of POSTS) xml += `  <url><loc>${SITE}/blog/${p.slug}</loc><lastmod>${esc(p.date)}</lastmod><priority>0.7</priority></url>\n`;
xml += '</urlset>\n';
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), xml);
/* RSS feed of published essays at /feed.xml, for feed readers and aggregators */
{
  const NOW = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const pub = POSTS.filter(p => !p.publishOn || String(p.publishOn) <= NOW).filter(p => String(p.date) <= NOW)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const rfc = d => new Date(String(d) + 'T08:00:00+05:30').toUTCString();
  const img = c => { if (!c) return ''; const b = c.replace(/\.(webp|png|jpe?g)$/i, ''); for (const s of ['-share.jpg', '-og.jpg']) if (fs.existsSync(path.join(ROOT, b + s))) return `${SITE}/${b}${s}`; return ''; };
  let r = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">\n<channel>\n<title>The Fine Print · Prafulla Pathak</title>\n<link>${SITE}/blog</link>\n<atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>\n<description>Notes on policy, institutions and how things actually work.</description>\n<language>en-in</language>\n`;
  if (pub[0]) r += `<lastBuildDate>${rfc(pub[0].date)}</lastBuildDate>\n`;
  for (const p of pub) {
    const u = `${SITE}/blog/${p.slug}`, im = img(p.cover);
    r += `<item>\n<title>${esc(p.title)}</title>\n<link>${u}</link>\n<guid isPermaLink="true">${u}</guid>\n<pubDate>${rfc(p.date)}</pubDate>\n<author>contact@prafullapathak.com (Prafulla Pathak)</author>\n${p.topic ? `<category>${esc(p.topic)}</category>\n` : ''}<description>${esc(p.dek || '')}</description>\n${im ? `<media:content url="${im}" medium="image" type="image/jpeg"/>\n` : ''}</item>\n`;
  }
  r += '</channel>\n</rss>\n';
  fs.writeFileSync(path.join(OUT, 'feed.xml'), r);
}



/* stamp this deploy onto key file links so browsers always fetch the newest copy */
const V = Date.now().toString(36);
for (const f of [...fs.readdirSync(OUT).filter(f => f.endsWith('.html')), ...fs.readdirSync(path.join(OUT, 'blog')).map(f => 'blog/' + f)]) {
  const p = path.join(OUT, f);
  let h = fs.readFileSync(p, 'utf8');
  h = h.replace(/posts\.js(\?v=[\w]+)?"/g, `posts.js?v=${V}"`)
       .replace(/'mosaic\.png'/g, `'mosaic.png?v=${V}'`)
       .replace(/sub\/s\$\{i\+1\}\.webp/g, `sub/s\${i+1}.webp?v=${V}`);
  fs.writeFileSync(p, h);
}

console.log(`Built ${POSTS.length} post pages into /public/blog (version ${V})`);
