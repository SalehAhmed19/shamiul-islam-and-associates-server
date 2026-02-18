const express = require("express");
const mongoose = require("mongoose");
const Blog = require("../models/Blog");
const News = require("../models/News"); // ✅ নিউজ মডেল ইম্পোর্ট করুন
const router = express.Router();

// ডাইনামিক রাউট: এখানে :type হবে 'blog' অথবা 'news'
router.get("/share/:type/:idOrSlug", async (req, res) => {
  try {
    const { type, idOrSlug } = req.params;
    let contentData;

    // ১. টাইপ অনুযায়ী মডেল সিলেক্ট করা
    const Model = type === "news" ? News : Blog;
    const folderPath = type === "news" ? "news" : "blogs";

    // ২. ID অথবা Slug দিয়ে ডাটা খোঁজা
    if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
      contentData = await Model.findById(idOrSlug);
    }

    if (!contentData) {
      contentData = await Model.findOne({ slug: idOrSlug });
    }

    if (!contentData)
      return res
        .status(404)
        .send(`${type === "news" ? "News" : "Blog"} Not Found`);

    // ৩. মেটা ডাটা প্রিপারেশন
    const title = contentData.title;
    const description = contentData.content
      ? contentData.content
          .toString()
          .replace(/<[^>]*>?/gm, "") // HTML ট্যাগ রিমুভ
          .substring(0, 150)
          .trim()
      : `Read this ${type} on Advocate Shamiul Islam's website.`;

    // ৪. ইমেজ অপ্টিমাইজেশন
    let image = contentData.image?.url || "https://i.ibb.co/CKZXsVd5/image.png";
    if (image.includes("cloudinary.com")) {
      image = image.replace(
        "/upload/",
        "/upload/w_800,h_420,c_fill,q_auto,f_jpg/",
      );
    }

    // ৫. রিডাইরেক্ট ইউআরএল সেট করা
    const targetSlug = contentData.slug ? contentData.slug : contentData._id;
    const frontendUrl = `https://www.advprince.com/${folderPath}/${targetSlug}`;

    // ফেসবুক বটকে এই এপিআই লিংকেই আটকে রাখা
    const currentApiUrl = `https://www.advprince.com/api/share/${type}/${idOrSlug}`;

    const html = `<!DOCTYPE html>
    <html lang="bn">
    <head>
        <meta charset="UTF-8">
        <title>${title}</title>
        
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="Advocate Shamiul Islam" />
        <meta property="og:url" content="${currentApiUrl}" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}..." />
        <meta property="og:image" content="${image}" />
        <meta property="og:image:secure_url" content="${image}" />
        <meta property="og:image:width" content="800" />
        <meta property="og:image:height" content="420" />
        
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${title}">
        <meta name="twitter:description" content="${description}...">
        <meta name="twitter:image" content="${image}">
    </head>
    <body>
        <script>
            // আসল ইউজার হলে তাকে ফ্রন্টএন্ডে পাঠিয়ে দাও
            window.location.href = "${frontendUrl}";
        </script>
    </body>
    </html>`;

    res.send(html);
  } catch (error) {
    console.error(error);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
