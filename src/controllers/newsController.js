const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const News = require("../models/News"); // ✅ News মডেল ইম্পোর্ট
const { ClerkExpressRequireAuth } = require("@clerk/clerk-sdk-node");
const requireAuth = ClerkExpressRequireAuth();
const cloudinary = require("../config/cloudinary");

// ✅ ২.১ সোশ্যাল মিডিয়া শেয়ারিং রাউট (ফেসবুক প্রিভিউ ফিক্সার)
// এটি /api/news/share/:id পাথে কাজ করবে
router.get("/share/:id", async (req, res) => {
  try {
    const news = await News.findById(req.params.id);

    if (!news) {
      return res
        .status(404)
        .send("<html><body><h1>News article not found</h1></body></html>");
    }

    // প্লেইন টেক্সট ডেসক্রিপশন তৈরি (HTML ট্যাগ রিমুভ করে)
    const description = news.content
      ? news.content
          .toString()
          .replace(/<[^>]*>?/gm, "")
          .substring(0, 150) + "..."
      : "নিউজ ও আপডেট পেতে আমাদের সাথেই থাকুন।";

    // এই পেজটি শুধুমাত্র ফেসবুক/সোশ্যাল মিডিয়া বট দেখবে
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
              // যদি কোনো মানুষ এই লিংকে ঢোকে, তাকে সরাসরি মেইন নিউজ পেজে পাঠিয়ে দিবে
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

// ১. মাইগ্রেশন রাউট (Slug Fixer for News)
router.get("/utils/migrate-slugs-fix", async (req, res) => {
  try {
    // যাদের স্লাগ নেই তাদের খুঁজছি
    const newsList = await News.find({ slug: { $exists: false } });

    let count = 0;
    let errors = [];

    for (const news of newsList) {
      if (news.title) {
        // স্লাগ জেনারেট লজিক (Same as Blog)
        let tempSlug = news.title
          .trim()
          .replace(/\s+/g, "-")
          .replace(/[^\w\u0980-\u09FF\-]+/g, "")
          .replace(/\-\-+/g, "-")
          .replace(/^-+/, "")
          .replace(/-+$/, "");

        try {
          await News.updateOne({ _id: news._id }, { $set: { slug: tempSlug } });
          count++;
        } catch (err) {
          console.log(err);
          errors.push({ id: news._id, error: err.message });
        }
      }
    }

    res.json({
      message: `News Migration Complete! ${count} news items updated successfully.`,
      errors: errors,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =========================================================
// 🌍 PUBLIC ROUTES
// =========================================================

// ২. সব নিউজ পাওয়া (All News)
router.get("/", async (req, res) => {
  try {
    const newsList = await News.find().sort({ createdAt: -1 });
    res.send(newsList);
  } catch (error) {
    res.status(500).json({ message: "Error fetching news" });
  }
});

// =========================================================
// 🔒 PROTECTED ROUTES (Require Auth)
// =========================================================

// ৩. নিউজ তৈরি (Create)
router.post("/create-news", requireAuth, async (req, res) => {
  try {
    const news = await News.create(req.body);
    res.send(news);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "News headline already exists." });
    }

    console.error("💥 CREATE NEWS ERROR TRACE:", error);

    res.status(500).json({ message: error.message });
  }
});

// ৪. নিউজ আপডেট (Update)
router.put("/update-news/:id", requireAuth, async (req, res) => {
  try {
    // ফ্রন্টএন্ড থেকে নাল স্লাগ আসলে রিমুভ করা
    if (req.body.slug === null || req.body.slug === "") {
      delete req.body.slug;
    }

    const news = await News.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.send(news);
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Slug or Headline already exists." });
    }
    console.log(error);
    res.status(500).json({ message: "Error updating news" });
  }
});

// ৫. নিউজ ডিলিট (Delete)
router.delete("/delete-news/:id", requireAuth, async (req, res) => {
  try {
    const news = await News.findById(req.params.id);

    if (!news) {
      return res.status(404).json({ message: "News not found" });
    }

    // ক্লাউডিনারি থেকে ইমেজ ডিলিট
    if (news.image && news.image.public_id) {
      await cloudinary.uploader.destroy(news.image.public_id);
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
});

// =========================================================
// ⚠️ DYNAMIC ROUTES (MUST BE AT THE VERY BOTTOM)
// =========================================================

// ৬. নির্দিষ্ট নিউজ পাওয়া (Single News by ID or Slug)
router.get("/:idOrSlug", async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    let news;

    if (mongoose.Types.ObjectId.isValid(param)) {
      news = await News.findById(param);
    } else {
      const slug = decodeURIComponent(param);
      news = await News.findOne({ slug: slug });
    }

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
