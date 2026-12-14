// Pure HTML builder for crawler prerender pages. Zero dependencies so it can
// be unit-tested without express/mongoose. Used by prerenderController.js.

const SITE = "https://www.advprince.com";
const DEFAULT_IMAGE = "https://www.advprince.com/default-preview.png";

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Minimal server-side sanitizer for admin-authored Tiptap HTML.
// The frontend already runs DOMPurify for humans; this is the crawler copy.
// It removes active content: script/iframe/object/embed/form/style/link/meta/
// base tags, on* event-handler attributes, and javascript:/data:text/html URLs.
// NOTE: regex-based, not a full parser. Content is admin-only; for a stronger
// guarantee later, swap this for the `sanitize-html` package.
function sanitizeContent(html) {
  let out = String(html == null ? "" : html);
  out = out.replace(
    /<\s*(script|iframe|object|embed|form|style|link|meta|base|title)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    "",
  );
  out = out.replace(
    /<\s*(script|iframe|object|embed|form|style|link|meta|base|title)\b[^>]*\/?>/gi,
    "",
  );
  // Event-handler attributes: onclick=, onerror=, etc. (quoted or unquoted)
  out = out.replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  // Dangerous URL schemes in href/src/action
  out = out.replace(
    /\s(href|src|action)\s*=\s*("|')\s*(javascript:|data\s*:\s*text\/html|vbscript:)[^"']*\2/gi,
    ' $1="#"',
  );
  out = out.replace(
    /\s(href|src|action)\s*=\s*(javascript:|vbscript:)[^\s>]*/gi,
    ' $1="#"',
  );
  return out;
}

function stripTags(html) {
  return String(html == null ? "" : html)
    .replace(/<\s*(script|style)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, " ")
    .replace(/<[^>]*>?/gm, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function canonicalUrl(type, slugOrId) {
  const folder = type === "news" ? "news" : "blogs";
  return `${SITE}/${folder}/${encodeURI(String(slugOrId))}`;
}

// doc: { title, slug, _id, author, date, category, image:{url}, content,
//        createdAt, updatedAt, relatedVideoLink }
// related: [{ title, slug, _id }]
function buildPrerenderHtml({ type, doc, related = [] }) {
  const isNews = type === "news";
  const folder = isNews ? "news" : "blogs";
  const canonical = canonicalUrl(type, doc.slug || doc._id);
  const title = escapeHtml(doc.title);
  const pageTitle = `${title} | Adv Prince`;
  const description = escapeHtml(stripTags(doc.content).substring(0, 160));
  const image = escapeHtml((doc.image && doc.image.url) || DEFAULT_IMAGE);
  const author = escapeHtml(doc.author || "Advocate Shamiul Islam");
  const dateLine = escapeHtml(doc.date || "");
  const category = doc.category
    ? `<p class="category">${escapeHtml(doc.category)}</p>`
    : "";
  const featuredImage =
    doc.image && doc.image.url
      ? `<img src="${image}" alt="${title}" />`
      : "";
  const videoLink = doc.relatedVideoLink
    ? `<p><a href="${escapeHtml(doc.relatedVideoLink)}">সম্পর্কিত ভিডিও দেখুন</a></p>`
    : "";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": isNews ? "NewsArticle" : "BlogPosting",
    headline: String(doc.title || ""),
    description: stripTags(doc.content).substring(0, 160),
    image: [(doc.image && doc.image.url) || DEFAULT_IMAGE],
    datePublished: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : undefined,
    dateModified: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : undefined,
    author: [
      {
        "@type": "Person",
        name: doc.author || "Advocate Shamiul Islam",
        url: SITE,
      },
    ],
    publisher: {
      "@type": "Organization",
      name: "Shamiul Islam & Associates",
      url: SITE,
    },
    mainEntityOfPage: canonical,
  };
  // Escape </script> breakouts inside JSON-LD
  const jsonLdText = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

  const relatedItems = related
    .filter((r) => String(r.slug || r._id) !== String(doc.slug || doc._id))
    .slice(0, 5)
    .map(
      (r) =>
        `<li><a href="${canonicalUrl(type, r.slug || r._id)}">${escapeHtml(r.title)}</a></li>`,
    )
    .join("\n          ");
  const relatedBlock = relatedItems
    ? `<nav aria-label="আরও পড়ুন">
        <h2>আরও পড়ুন</h2>
        <ul>
          ${relatedItems}
        </ul>
      </nav>`
    : "";

  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <meta name="description" content="${description}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Shamiul Islam &amp; Associates" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:url" content="${canonical}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${image}" />
  <script type="application/ld+json">${jsonLdText}</script>
</head>
<body>
  <header>
    <p><a href="${SITE}/">Shamiul Islam &amp; Associates</a> |
       <a href="${SITE}/${folder}">${isNews ? "News" : "Blogs"}</a></p>
  </header>
  <main>
    <article>
      ${category}
      <h1>${title}</h1>
      <p>By ${author}${dateLine ? ` • ${dateLine}` : ""}</p>
      ${featuredImage}
      <div class="content">
${sanitizeContent(doc.content)}
      </div>
      ${videoLink}
    </article>
    ${relatedBlock}
  </main>
  <footer>
    <p><a href="${SITE}/contact">যোগাযোগ করুন</a></p>
  </footer>
</body>
</html>`;
}

function buildNotFoundHtml(type) {
  const folder = type === "news" ? "news" : "blogs";
  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>পাওয়া যায়নি | Adv Prince</title>
  <meta name="robots" content="noindex" />
</head>
<body>
  <h1>দুঃখিত, এই ${type === "news" ? "সংবাদটি" : "ব্লগটি"} পাওয়া যায়নি</h1>
  <p><a href="${SITE}/${folder}">সব ${type === "news" ? "সংবাদ" : "ব্লগ"} দেখুন</a></p>
</body>
</html>`;
}

module.exports = {
  SITE,
  escapeHtml,
  sanitizeContent,
  stripTags,
  canonicalUrl,
  buildPrerenderHtml,
  buildNotFoundHtml,
};
