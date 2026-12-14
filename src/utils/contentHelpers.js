// Pure helpers shared by Blog/News models and controllers.
// Zero dependencies (no express/mongoose/clerk) so they can be unit-tested
// with plain `node` — see tests/backend.test.js in the admin package.

/**
 * Mongo filter matching only publicly visible documents.
 * Legacy documents created before the `status` field existed have no
 * `status` at all and must stay visible, hence `$ne: "draft"` instead of
 * `status: "published"` (which would hide every legacy post).
 */
const PUBLISHED_FILTER = { status: { $ne: "draft" } };

/** Fresh copy each call (mongoose may mutate query objects). */
function publishedFilter(extra = {}) {
  return { ...extra, status: { $ne: "draft" } };
}

/** JS-side equivalent of PUBLISHED_FILTER for an already-loaded doc. */
function isPublished(doc) {
  return !!doc && doc.status !== "draft";
}

/**
 * Title -> slug, exactly the pre-existing logic from models/Blog.js and
 * models/News.js (Bengali U+0980–U+09FF + word chars + hyphens kept,
 * whitespace becomes hyphens). Returns "" for a title with no slug-able
 * characters (e.g. "!!!"); callers decide the fallback.
 */
function slugifyTitle(title) {
  if (!title || typeof title !== "string") return "";
  return title
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\u0980-\u09FF-]+/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

/**
 * Pick a slug that is not in `takenSlugs`: the base itself if free,
 * otherwise base-2, base-3, ... (first free suffix, starting at 2).
 * Pure: the caller supplies the taken set (from a DB query in the models).
 */
function pickUniqueSlug(base, takenSlugs) {
  const taken = takenSlugs instanceof Set ? takenSlugs : new Set(takenSlugs || []);
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

module.exports = {
  PUBLISHED_FILTER,
  publishedFilter,
  isPublished,
  slugifyTitle,
  pickUniqueSlug,
};
