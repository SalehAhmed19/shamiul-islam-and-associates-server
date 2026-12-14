const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Blog = require("../models/Blog");
const { requireAdmin } = require("../middlewares/requireAdmin");
const {
  publishedFilter,
  slugifyTitle,
  pickUniqueSlug,
} = require("../utils/contentHelpers");
const cloudinary = require("../config/cloudinary");

// Fields the admin editor may set. slug is regenerated from the title by
// the model, views is server-managed, _id/id/timestamps are never taken
// from the request body.
const EDITABLE_FIELDS = [
  "title",
  "category",
  "date",
  "author",
  "image",
  "relatedVideoLink",
  "content",
  "status",
];

function pickEditable(body) {
  const picked = {};
  for (const field of EDITABLE_FIELDS) {
    if (body && body[field] !== undefined) picked[field] = body[field];
  }
  return picked;
}

function handleWriteError(error, res, fallbackMessage) {
  if (error.code === 11000) {
    return res.status(400).json({ message: "Title already exists." });
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({ message: error.message });
  }
  console.error("Blog write error:", error);
  return res.status(500).json({ message: fallbackMessage || error.message });
}

// Find a PUBLISHED blog by ObjectId or slug (drafts look like 404s).
async function findPublished(idOrSlug) {
  const param = decodeURIComponent(idOrSlug);
  if (mongoose.Types.ObjectId.isValid(param)) {
    const byId = await Blog.findOne(publishedFilter({ _id: param }));
    if (byId) return byId;
  }
  return Blog.findOne(publishedFilter({ slug: param }));
}

// =========================================================
// SPECIAL / ADMIN ROUTES — must stay ABOVE the dynamic
// GET /:idOrSlug route at the bottom, or it swallows them.
// =========================================================

// Slug migration fixer (was public! now admin-only). Fills in missing /
// empty slugs, suffixing on collision instead of erroring.
router.get("/utils/migrate-slugs-fix", requireAdmin, async (req, res) => {
  try {
    const blogs = await Blog.find({
      $or: [{ slug: { $exists: false } }, { slug: null }, { slug: "" }],
    });
    const existing = await Blog.find({ slug: { $nin: [null, ""] } }, "slug").lean();
    const taken = new Set(existing.map((b) => b.slug));

    let count = 0;
    const errors = [];
    for (const blog of blogs) {
      if (!blog.title) continue;
      const slug = pickUniqueSlug(slugifyTitle(blog.title) || "untitled", taken);
      try {
        // updateOne bypasses validation/slug regeneration on purpose.
        await Blog.updateOne({ _id: blog._id }, { $set: { slug } });
        taken.add(slug);
        count += 1;
      } catch (err) {
        errors.push({ id: blog._id, error: err.message });
      }
    }

    res.json({
      message: `Migration Complete! ${count} blogs updated successfully.`,
      errors,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin list: ALL statuses (draft + published), newest first.
router.get("/admin/all", requireAdmin, async (req, res) => {
  try {
    const blogs = await Blog.find().sort({ createdAt: -1 });
    res.send(blogs);
  } catch (error) {
    res.status(500).json({ message: "Error fetching blogs" });
  }
});

// Admin get-one: includes drafts (for the editor).
router.get("/admin/:id", requireAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Blog not found" });
    }
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }
    res.send(blog);
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

// =========================================================
// ADMIN WRITE ROUTES (requireAdmin: signed-in AND role=admin)
// Legacy paths kept; REST aliases added for the new admin panel:
//   POST /api/blogs/create-blog  ==  POST   /api/blogs
//   PUT  /api/blogs/update-blog/:id == PUT /api/blogs/:id
//   DELETE /api/blogs/delete-blog/:id == DELETE /api/blogs/:id
// =========================================================

async function createBlog(req, res) {
  try {
    const blog = await Blog.create(pickEditable(req.body));
    res.send(blog);
  } catch (error) {
    handleWriteError(error, res);
  }
}
router.post("/create-blog", requireAdmin, createBlog);
router.post("/", requireAdmin, createBlog);

async function updateBlog(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Blog not found" });
    }
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }
    // Load + assign + save (instead of findByIdAndUpdate) so the model's
    // pre-validate slug regeneration + unique-suffix logic runs.
    Object.assign(blog, pickEditable(req.body));
    await blog.save();
    res.send(blog);
  } catch (error) {
    handleWriteError(error, res, "Error updating blog");
  }
}
router.put("/update-blog/:id", requireAdmin, updateBlog);
router.put("/:id", requireAdmin, updateBlog);

async function deleteBlog(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Blog not found" });
    }
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    if (blog.image && blog.image.public_id) {
      try {
        await cloudinary.uploader.destroy(blog.image.public_id);
      } catch (err) {
        // A Cloudinary hiccup must not block deleting the post.
        console.error("Cloudinary destroy failed:", err.message);
      }
    }

    await Blog.findByIdAndDelete(req.params.id);
    res.status(200).json({
      message: "Blog and image deleted successfully",
      id: req.params.id,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error deleting blog" });
  }
}
router.delete("/delete-blog/:id", requireAdmin, deleteBlog);
router.delete("/:id", requireAdmin, deleteBlog);

// =========================================================
// PUBLIC ROUTES (published only; legacy no-status docs count
// as published — see publishedFilter)
// =========================================================

router.get("/", async (req, res) => {
  try {
    const blogs = await Blog.find(publishedFilter()).sort({ createdAt: -1 });
    res.send(blogs);
  } catch (error) {
    res.status(500).json({ message: "Error fetching blogs" });
  }
});

// View counter. Public, no auth. Dedupe is the frontend's job
// (sessionStorage: count once per browser session per post); this
// endpoint just increments a published post and returns the new total.
// Drafts/unknown slugs 404 and are never incremented.
router.post("/:idOrSlug/view", async (req, res) => {
  try {
    const param = decodeURIComponent(req.params.idOrSlug);
    const filter = mongoose.Types.ObjectId.isValid(param)
      ? publishedFilter({ _id: param })
      : publishedFilter({ slug: param });
    let blog = await Blog.findOneAndUpdate(
      filter,
      { $inc: { views: 1 } },
      { new: true },
    );
    if (!blog && mongoose.Types.ObjectId.isValid(param)) {
      // Param looked like an ObjectId but matched no _id; try as slug.
      blog = await Blog.findOneAndUpdate(
        publishedFilter({ slug: param }),
        { $inc: { views: 1 } },
        { new: true },
      );
    }
    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }
    res.json({ views: blog.views || 0 });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
});

// =========================================================
// DYNAMIC ROUTE — must stay at the very bottom.
// =========================================================

router.get("/:idOrSlug", async (req, res) => {
  try {
    const blog = await findPublished(req.params.idOrSlug);
    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }
    res.send(blog);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
});

module.exports = router;
