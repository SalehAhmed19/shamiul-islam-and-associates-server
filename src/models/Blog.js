const mongoose = require("mongoose");
const { slugifyTitle, pickUniqueSlug } = require("../utils/contentHelpers");

const blogSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      // required: true,
      // unique: true
    },

    title: {
      type: String,
      required: [true, "Please add a title"],
      trim: true,
    },

    // Unique URL slug, regenerated from the title on every save
    // (see pre-validate hook below).
    slug: {
      type: String,
      unique: true,
      index: true,
    },

    category: {
      type: String,
      required: true,
      index: true,
    },

    date: {
      type: String,
      required: true,
    },

    author: {
      type: String,
      required: true,
    },

    image: {
      url: {
        type: String,
        required: false,
      },
      public_id: {
        type: String,
        required: false,
      },
    },

    relatedVideoLink: {
      type: String,
      required: false,
      maxLength: 300,
    },

    content: {
      type: Object,
      required: true,
    },

    // Admin panel: drafts are hidden from every public route (list,
    // detail, share, prerender, sitemap). Default "published" keeps the
    // old create flow behaving exactly as before; legacy documents with
    // no status field are treated as published by the public filter
    // ({ status: { $ne: "draft" } } — see utils/contentHelpers).
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "published",
      index: true,
    },

    // Incremented by POST /api/blogs/:idOrSlug/view (public, deduped
    // client-side via sessionStorage). Legacy docs may lack the field;
    // $inc creates it on first view.
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
);

// Slug is regenerated from the title on EVERY save (unchanged legacy
// behaviour — note this means editing a title changes the URL).
// Title is required, so a draft autosave must send a fallback title from
// the frontend; a title with no slug-able characters falls back to
// "untitled".
//
// Duplicate titles: if the generated slug is already taken by ANOTHER
// document, append -2, -3, ... instead of failing the unique index.
// (Two truly simultaneous saves of the same new title can still race;
// the unique index then rejects one with code 11000, which the
// controller turns into a 400 — same as before.)
blogSchema.pre("validate", async function () {
  if (!this.title) return;

  const base = slugifyTitle(this.title) || "untitled";
  const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const taken = await this.constructor
    .find(
      { slug: new RegExp(`^${escaped}(-\\d+)?$`), _id: { $ne: this._id } },
      "slug",
    )
    .lean();

  this.slug = pickUniqueSlug(
    base,
    taken.map((doc) => doc.slug),
  );
});

module.exports = mongoose.model("Blog", blogSchema);
