// Crawler prerender: full HTML for blog/news pages so Googlebot (and social
// bots) see title, meta, canonical, Article schema and the full content in
// the first response — the React SPA only shows an empty shell until JS runs.
// Humans never reach here: Vercel rewrites only bot user-agents to this route,
// everyone else gets the SPA as before. Same content as the SPA page
// (no cloaking): same title, same body text, canonical = the SPA URL.
const express = require("express");
const mongoose = require("mongoose");
const Blog = require("../models/Blog");
const News = require("../models/News");
const {
  buildPrerenderHtml,
  buildNotFoundHtml,
} = require("../utils/prerenderHtml");

const router = express.Router();

const CACHE_HEADER =
  "public, max-age=3600, stale-while-revalidate=86400";

async function handlePrerender(type, req, res) {
  try {
    const Model = type === "news" ? News : Blog;
    const param = decodeURIComponent(req.params.slug);

    let doc = null;
    if (mongoose.Types.ObjectId.isValid(param)) {
      doc = await Model.findById(param).lean();
    }
    if (!doc) {
      doc = await Model.findOne({ slug: param }).lean();
    }

    res.set("Content-Type", "text/html; charset=utf-8");

    if (!doc) {
      res.set("Cache-Control", "public, max-age=300");
      return res.status(404).send(buildNotFoundHtml(type));
    }

    const related = await Model.find({}, "title slug")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    res.set("Cache-Control", CACHE_HEADER);
    return res
      .status(200)
      .send(buildPrerenderHtml({ type, doc, related }));
  } catch (error) {
    console.error("Prerender Error:", error);
    return res.status(500).send("Server Error");
  }
}

router.get("/prerender/blog/:slug", (req, res) =>
  handlePrerender("blog", req, res),
);
router.get("/prerender/news/:slug", (req, res) =>
  handlePrerender("news", req, res),
);

module.exports = router;
