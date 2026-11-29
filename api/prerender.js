// Prerender handler — called only for bot traffic (via middleware.js rewrite)
//
// For /gallery/:paintingId URLs it fetches the painting from the backend and
// returns a minimal HTML page with Open Graph meta tags so Facebook, Twitter,
// WhatsApp etc. can show the painting image + title when the link is shared.
//
// For all other pages it falls back to Prerender.io (if PRERENDER_TOKEN is set)
// so general SEO crawlers still get fully-rendered HTML.

const BACKEND_URL = process.env.BACKEND_URL || 'https://dusan-djukaric-rho.vercel.app';
const SITE_URL = 'https://www.dusandjukaric.com';

const MINIMAL_HTML = '<!DOCTYPE html><html><head><title>Dusan Djukaric - Watercolor</title></head><body></body></html>';

function sendMinimalHtml(res, status, extraHeaders = {}) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  return res.status(status).send(MINIMAL_HTML);
}

function escapeHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function safeDecode(s) { try { return decodeURIComponent(s); } catch { return s; } }

const generateSlug = (title) =>
  (title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Extract full file ID from an Oracle URL (filename without final extension)
// e.g. ".../available/8307125870236.561.jpeg" → "8307125870236.561"
const getFileId = (url) => (url || '').split('/').pop().replace(/\.[^.]+$/, '');

// Public URL id for a painting: "slug-FILEID" (same scheme as ImgGallery + sitemap)
const getPaintingUrlId = (url, metadata = {}) => {
  const slug = metadata.slug || generateSlug(metadata.title);
  return slug ? `${slug}-${getFileId(url)}` : getFileId(url);
};

// Extract the full file ID from a painting URL segment.
// Handles: "8212509425840" (timestamp), "8212509425840.506" (timestamp.suffix),
// "venice-8212509425840" and "venice-8212509425840.506" (slug-prefixed variants).
function extractTimestampId(paintingId) {
  if (!paintingId) return null;
  if (/^\d+(\.\d+)?$/.test(paintingId)) return paintingId;
  const match = paintingId.match(/^.+-(\d{10,}(?:\.\d+)?)$/);
  return match ? match[1] : null;
}

// Routes that only exist as client-side <Navigate> redirects in App.js
const BOT_REDIRECTS = { '/sold': '/gallery', '/about': '/biography' };

const SITE_DESCRIPTION = 'Original watercolor paintings by Dusan Djukaric — Belgrade, Venice, Prague and other city scenes. Browse the gallery and inquire about available works.';

async function fetchAllPaintings() {
  const results = await Promise.all(['available', 'sold'].map(async (folder) => {
    const out = [];
    let token;
    do {
      const qs = new URLSearchParams({ maxKeys: '1000', ...(token && { continuationToken: token }) });
      const r = await fetch(`${BACKEND_URL}/s3/images/${folder}?${qs}`);
      if (!r.ok) throw new Error(`Listing ${folder} returned ${r.status}`);
      const data = await r.json();
      out.push(...(data.images || []).map(img => ({ ...img, sold: folder === 'sold' || img.metadata?.sold === 'true' })));
      token = data.hasMore ? data.continuationToken : null;
    } while (token);
    return out;
  }));
  return results.flat().filter(img => img.metadata);
}

function paintingListHtml(paintings) {
  return paintings.map(({ url, metadata: m, sold }) => {
    const title = m.title || 'Watercolor painting';
    const href = `/gallery/${getPaintingUrlId(url, m)}`;
    const dims = m.x_dim && m.y_dim ? `Watercolor, ${m.x_dim} x ${m.y_dim} cm${sold ? ' — sold' : ''}` : 'Watercolor';
    return `    <li>
      <a href="${escapeHtml(href)}">
        <img src="${escapeHtml(url)}" alt="${escapeHtml(m.alttext || `${title} — watercolor by Dusan Djukaric`)}" loading="lazy" />
        <h2>${escapeHtml(title)}</h2>
      </a>
      <p>${escapeHtml(dims)}</p>
      ${m.description ? `<p>${escapeHtml(m.description)}</p>` : ''}
    </li>`;
  }).join('\n');
}

function pageHtml({ title, description, canonical, image, extraHead = '', body }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta property="og:site_name" content="Dusan Djukaric" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  ${image ? `<meta property="og:image" content="${escapeHtml(image)}" />` : ''}
  ${extraHead}
</head>
<body>
  <nav>
    <a href="/">Home</a> · <a href="/gallery">Gallery</a> · <a href="/biography">Biography</a> ·
    <a href="/exhibitions">Exhibitions</a> · <a href="/press">Press</a> · <a href="/contact">Contact</a>
  </nav>
${body}
</body>
</html>`;
}

async function renderListingPage(res, pathname) {
  const paintings = await fetchAllPaintings();
  const isGallery = pathname !== '/';
  const list = isGallery ? paintings : paintings.filter(p => !p.sold).slice(0, 24);
  const heading = isGallery ? 'Gallery — Watercolor Paintings by Dusan Djukaric' : 'Dusan Djukaric — Watercolor Artist';
  const intro = isGallery ? '' : `
    <p><a href="/gallery">Browse the full gallery of ${paintings.length} watercolors</a></p>
    <h2>Recent watercolors</h2>`;

  const html = pageHtml({
    title: isGallery ? 'Gallery — Watercolor Paintings | Dusan Djukaric' : 'Dusan Djukaric - Watercolor',
    description: SITE_DESCRIPTION,
    canonical: `${SITE_URL}${pathname}`,
    image: list[0]?.url,
    body: `  <main>
    <h1>${heading}</h1>
    <p>${escapeHtml(SITE_DESCRIPTION)}</p>${intro}
    <ul>
${paintingListHtml(list)}
    </ul>
  </main>`,
  });

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(html);
}

// SPA index.html, cached per warm instance for 10 minutes.
// Server-side fetch has no bot UA, so middleware won't rewrite it back here.
const SHELL_TTL_MS = 10 * 60 * 1000;
let shellCache = { html: null, at: 0 };
async function getSpaShell() {
  if (shellCache.html && Date.now() - shellCache.at < SHELL_TTL_MS) return shellCache.html;
  try {
    const r = await fetch(new URL('/index.html', SITE_URL));
    if (r.ok) shellCache = { html: await r.text(), at: Date.now() };
  } catch (err) {
    console.error('SPA shell fetch failed:', err);
  }
  return shellCache.html; // stale copy beats an empty page
}

module.exports = async (req, res) => {
  const targetUrl = req.query.url;
  if (!targetUrl) return res.status(400).send('Missing url parameter');

  let parsedUrl;
  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    return res.status(400).send('Invalid url parameter');
  }

  const pathname = parsedUrl.pathname.replace(/(.)\/+$/, '$1');

  if (BOT_REDIRECTS[pathname]) {
    res.setHeader('Location', `${SITE_URL}${BOT_REDIRECTS[pathname]}`);
    return res.status(301).send('');
  }

  // ── Home + gallery: server-rendered HTML with crawlable links to every painting ──
  if (pathname === '/' || pathname === '/gallery') {
    try {
      return await renderListingPage(res, pathname);
    } catch (err) {
      console.error('Listing page render failed:', err);
      // fall through to the SPA shell below
    }
  }

  // ── Gallery painting URLs: return OG-tag HTML directly ──────────────────────
  const galleryMatch = pathname.match(/^\/gallery\/(.+)$/);
  if (galleryMatch) {
    const timestampId = extractTimestampId(galleryMatch[1]);

    if (timestampId) {
      try {
        const apiRes = await fetch(`${BACKEND_URL}/s3/painting/${timestampId}`);
        if (apiRes.status === 404) {
          return sendMinimalHtml(res, 410, { 'Cache-Control': 'public, max-age=86400' });
        }
        if (apiRes.ok) {
          const painting = await apiRes.json();
          const meta = painting.metadata || {};

          // Integer-only IDs (no decimal) can be ambiguous — multiple paintings share
          // the same base timestamp. If the painting returned doesn't match the slug in
          // the URL, redirect bots to the painting's actual canonical URL so Google
          // re-indexes at the correct address rather than de-indexing it.
          if (!timestampId.includes('.')) {
            const urlSlugMatch = galleryMatch[1].match(/^(.+)-\d{10,}$/);
            const urlSlug = urlSlugMatch ? urlSlugMatch[1] : null;
            if (urlSlug) {
              const paintingSlug = meta.slug || generateSlug(meta.title);
              if (paintingSlug && paintingSlug !== urlSlug) {
                res.setHeader('Location', `${SITE_URL}/gallery/${getPaintingUrlId(painting.url, meta)}`);
                return res.status(301).send('');
              }
            }
          }

          const title = (meta.seotitle || meta.title || 'Painting by Dusan Djukaric')
            .replace(/\s*\|\s*Dusan Djukar\w*\s*$/i, '').trim();
          const description = meta.metadescription || meta.description || 'Watercolor painting by Dusan Djukaric';
          const titleSrb = safeDecode(meta.seotitlesrb || meta.titlesrb || '') || null;
          const descriptionSrb = safeDecode(meta.metadescriptionsrb || meta.descriptionsrb || '') || null;
          const ogImageUrl = `${BACKEND_URL}/og-image/${timestampId}`;

          const pageUrl = `${SITE_URL}${pathname}`;
          const fullTitle = `${title} — Dusan Djukaric`;
          const structuredData = JSON.stringify({
            "@context": "https://schema.org",
            "@type": "VisualArtwork",
            "name": title,
            ...(titleSrb && { "alternateName": titleSrb }),
            "description": description,
            "image": ogImageUrl,
            "url": pageUrl,
            "creator": {
              "@type": "Person",
              "name": "Dušan Đukarić",
              "alternateName": "Dusan Djukaric",
              "url": SITE_URL
            },
            "artMedium": "Watercolor",
            "artform": "Painting"
          }).replace(/<\//g, '<\\/');

          const html = pageHtml({
            title: fullTitle,
            description,
            canonical: pageUrl,
            image: ogImageUrl,
            extraHead: `<meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />
  <script type="application/ld+json">${structuredData}</script>`,
            body: `  <main>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(description)}</p>
    ${[titleSrb, descriptionSrb].filter(Boolean).map(v => `<p lang="sr">${escapeHtml(v)}</p>`).join('\n    ')}
    <img src="${escapeHtml(painting.url)}" alt="${escapeHtml(meta.alttext || title)}" />
  </main>`,
          });

          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          return res.status(200).send(html);
        }
      } catch (err) {
        console.error('Painting fetch failed for OG tags:', err);
      }
    }
  }

  // ── Other pages: proxy to Prerender.io if token is configured ───────────────
  const token = process.env.PRERENDER_TOKEN;
  if (token) {
    try {
      const prerenderedUrl = `https://service.prerender.io/${targetUrl}`;
      const response = await fetch(prerenderedUrl, {
        headers: {
          'X-Prerender-Token': token,
          'User-Agent': req.headers['user-agent'] || 'Googlebot'
        }
      });
      if (!response.ok) throw new Error(`Prerender.io returned ${response.status}`);
      const html = await response.text();
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Prerender-Status', response.status.toString());
      return res.status(200).send(html);
    } catch (error) {
      console.error('Prerender proxy error:', error);
    }
  }

  // ── Fallback: serve the normal SPA shell so Googlebot renders the page with JS.
  // Never serve an empty 200 page — Google classifies that as a Soft 404.
  const shell = await getSpaShell();
  if (shell) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=600');
    return res.status(200).send(shell);
  }
  sendMinimalHtml(res, 503, { 'Retry-After': '300' });
};
