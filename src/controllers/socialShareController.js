// Social-share preview page: GET /api/share/:type/:idOrSlug
// (type = "blog" | "news"). Bots read the OG tags; humans are redirected
// to the frontend page. Published documents only — a draft must not leak
// its title/content through a share link.
const express = require("express");
const mongoose = require("mongoose");
const Blog = require("../models/Blog");
const News = require("../models/News");
const { publishedFilter } = require("../utils/contentHelpers");
const router = express.Router();

router.get("/share/:type/:idOrSlug", async (req, res) => {
  try {
    const { type, idOrSlug } = req.params;
    const Model = type === "news" ? News : Blog;
    const folder = type === "news" ? "news" : "blogs";

    let data = null;
    if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
      data = await Model.findOne(publishedFilter({ _id: idOrSlug }));
    }
    if (!data) {
      data = await Model.findOne(
        publishedFilter({ slug: decodeURIComponent(idOrSlug) }),
      );
    }

    if (!data) return res.status(404).send(`${type} Not Found`);

    const title = data.title;
    const description = data.content
      ? data.content
          .toString()
          .replace(/<[^>]*>?/gm, "")
          .substring(0, 160)
          .trim()
      : "";

    const image =
      data.image?.url || "https://www.advprince.com/default-preview.png";

    const frontendUrl = `https://www.advprince.com/${folder}/${data.slug || data._id}`;
    const apiShareUrl = `https://www.advprince.com/api/share/${type}/${data._id}`;

    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
          <meta charset="UTF-8">
          <title>${title}</title>
          <meta property="og:title" content="${title}" />
          <meta property="og:description" content="${description}..." />
          <meta property="og:image" content="${image}" />
          <meta property="og:url" content="${apiShareUrl}" />
          <meta property="og:type" content="article" />
          <meta name="twitter:card" content="summary_large_image">
          <meta name="twitter:title" content="${title}">
          <meta name="twitter:image" content="${image}">
      </head>
      <body>
          <script>
              window.location.href = "${frontendUrl}";
          </script>
      </body>
      </html>
    `);
  } catch (error) {
    res.status(500).send("Server Error");
  }
});

module.exports = router;
