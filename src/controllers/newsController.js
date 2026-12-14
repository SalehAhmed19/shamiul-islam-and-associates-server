const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const News = require("../models/News");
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
const EDITABLE_FIELDS = ["title", "date", "author", "image", "content", "status"];

function pickEditable(body) {
  const picked = {};
  for (const field of EDITABLE_FIELDS) {
    if (body && body[field] !== undefined) picked[field] = body[field];
  }
  return picked;
}

function handleWriteError(error, res, fallbackMessage) {
  if (error.code === 11000) {
    return res.status(400).json({ message: "News headline already exists." });
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({ message: error.message });
  }
  console.error("News write error:", error);
  return res.status(500).json({ message: fallbackMessage || error.message });
}

// Find a PUBLISHED news item by ObjectId or slug (drafts look like 404s).
async function findPublished(idOrSlug) {
  const param = decodeURIComponent(idOrSlug);
  if (mongoose.Types.ObjectId.isValid(param)) {
    const byId = await News.findOne(publishedFilter({ _id: param }));
    if (byId) return byId;
  }
  return News.findOne(publishedFilter({ slug: param }));
}

// =========================================================
// SOCIAL SHARE (public, published only — drafts must not leak
// through the Facebook preview page either)
// =========================================================
router.get("/share/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res
        .status(404)
        .send("<html><body><h1>News article not found</h1></body></html>");
    }
    const news = await News.findOne(
      publishedFilter({ _id: req.params.id }),
    );

    if (!news) {
      return res
        .status(404)
        .send("<html><body><h1>News article not found</h1></body></html>");
    }

    const description = news.content
      ? news.content
          .toString()
          .replace(/<[^>]*>?/gm, "")
          .substring(0, 150) + "..."
      : "নিউজ ও আপডেট পেতে আমাদের সাথেই থাকুন।";

    res.send(`
      <!DOCTYPE html>
      <html lang="bn">
      <head>
          <meta charset="UTF-8">
          <title>${news.title}</title>
          <meta property="og:title" content="${news.title}" />
          <meta property="og:description" content="${description}" />
          <meta property="og:image" content="${news.image?.url || ""}" />
          <meta property="og:url" content="https://advprince.com/news/${news.slug}" />
          <meta property="og:type" content="article" />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content="${news.title}" />
          <meta name="twitter:image" content="${news.image?.url || ""}" />
      </head>
      <body>
          <script>
              window.location.href = "https://advprince.com/news/${news.slug}";
          </script>
          <p>Redirecting to news...</p>
      </body>
      </html>
    `);
  } catch (error) {
    res.status(500).send("Server Error");
  }
});

// =========================================================
// SPECIAL / ADMIN ROUTES — must stay ABOVE the dynamic
// GET /:idOrSlug route at the bottom, or it swallows them.
// =========================================================

// Slug migration fixer (was public! now admin-only). Fills in missing /
// empty slugs, suffixing on collision instead of erroring.
router.get("/utils/migrate-slugs-fix", requireAdmin, async (req, res) => {
  try {
    const newsList = await News.find({
      $or: [{ slug: { $exists: false } }, { slug: null }, { slug: "" }],
    });
    const existing = await News.find({ slug: { $nin: [null, ""] } }, "slug").lean();
    const taken = new Set(existing.map((n) => n.slug));

    let count = 0;
    const errors = [];
    for (const news of newsList) {
      if (!news.title) continue;
      const slug = pickUniqueSlug(slugifyTitle(news.title) || "untitled", taken);
      try {
        await News.updateOne({ _id: news._id }, { $set: { slug } });
        taken.add(slug);
        count += 1;
      } catch (err) {
        errors.push({ id: news._id, error: err.message });
      }
    }

    res.json({
      message: `News Migration Complete! ${count} news items updated successfully.`,
      errors,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin list: ALL statuses (draft + published), newest first.
router.get("/admin/all", requireAdmin, async (req, res) => {
  try {
    const newsList = await News.find().sort({ createdAt: -1 });
    res.send(newsList);
  } catch (error) {
    res.status(500).json({ message: "Error fetching news" });
  }
});

// Admin get-one: includes drafts (for the editor).
router.get("/admin/:id", requireAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "News article not found" });
    }
    const news = await News.findById(req.params.id);
    if (!news) {
      return res.status(404).json({ message: "News article not found" });
    }
    res.send(news);
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

// =========================================================
// ADMIN WRITE ROUTES (requireAdmin: signed-in AND role=admin)
// Legacy paths kept; REST aliases added for the new admin panel:
//   POST /api/news/create-news    == POST   /api/news
//   PUT  /api/news/update-news/:id == PUT   /api/news/:id
//   DELETE /api/news/delete-news/:id == DELETE /api/news/:id
// =========================================================

async function createNews(req, res) {
  try {
    const news = await News.create(pickEditable(req.body));
    res.send(news);
  } catch (error) {
    handleWriteError(error, res);
  }
}
router.post("/create-news", requireAdmin, createNews);
router.post("/", requireAdmin, createNews);

async function updateNews(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "News article not found" });
    }
    const news = await News.findById(req.params.id);
    if (!news) {
      return res.status(404).json({ message: "News article not found" });
    }
    // Load + assign + save (instead of findByIdAndUpdate) so the model's
    // pre-validate slug regeneration + unique-suffix logic runs.
    Object.assign(news, pickEditable(req.body));
    await news.save();
    res.send(news);
  } catch (error) {
    handleWriteError(error, res, "Error updating news");
  }
}
router.put("/update-news/:id", requireAdmin, updateNews);
router.put("/:id", requireAdmin, updateNews);

async function deleteNews(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "News article not found" });
    }
    const news = await News.findById(req.params.id);
    if (!news) {
      return res.status(404).json({ message: "News article not found" });
    }

    if (news.image && news.image.public_id) {
      try {
        await cloudinary.uploader.destroy(news.image.public_id);
      } catch (err) {
        // A Cloudinary hiccup must not block deleting the post.
        console.error("Cloudinary destroy failed:", err.message);
      }
    }

    await News.findByIdAndDelete(req.params.id);
    res.status(200).json({
      message: "News and image deleted successfully",
      id: req.params.id,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error deleting news" });
  }
}
router.delete("/delete-news/:id", requireAdmin, deleteNews);
router.delete("/:id", requireAdmin, deleteNews);

// =========================================================
// PUBLIC ROUTES (published only; legacy no-status docs count
// as published — see publishedFilter)
// =========================================================

router.get("/", async (req, res) => {
  try {
    const newsList = await News.find(publishedFilter()).sort({ createdAt: -1 });
    res.send(newsList);
  } catch (error) {
    res.status(500).json({ message: "Error fetching news" });
  }
});

// View counter. Public, no auth. Dedupe is the frontend's job
// (sessionStorage: count once per browser session per post); this
// endpoint just increments a published item and returns the new total.
// Drafts/unknown slugs 404 and are never incremented.
router.post("/:idOrSlug/view", async (req, res) => {
  try {
    const param = decodeURIComponent(req.params.idOrSlug);
    const filter = mongoose.Types.ObjectId.isValid(param)
      ? publishedFilter({ _id: param })
      : publishedFilter({ slug: param });
    let news = await News.findOneAndUpdate(
      filter,
      { $inc: { views: 1 } },
      { new: true },
    );
    if (!news && mongoose.Types.ObjectId.isValid(param)) {
      news = await News.findOneAndUpdate(
        publishedFilter({ slug: param }),
        { $inc: { views: 1 } },
        { new: true },
      );
    }
    if (!news) {
      return res.status(404).json({ message: "News article not found" });
    }
    res.json({ views: news.views || 0 });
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
    const news = await findPublished(req.params.idOrSlug);
    if (!news) {
      return res.status(404).json({ message: "News article not found" });
    }
    res.send(news);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
});

module.exports = router;
