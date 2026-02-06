const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    
    // ১. সেফ ডিকোডিং
    let decodedParam;
    try {
        decodedParam = decodeURIComponent(param);
    } catch (e) {
        decodedParam = param;
    }

    let blog;

    // ২. ব্লগ খোঁজা
    if (mongoose.Types.ObjectId.isValid(decodedParam)) {
        blog = await Blog.findById(decodedParam);
    } else {
        blog = await Blog.findOne({ slug: decodedParam });
    }

    if (!blog) return res.status(404).send("Blog not found");

    // ৩. টাইটেল ও ডেসক্রিপশন রেডি করা
    const title = blog.title;
    const description = blog.content
        ? blog.content.substring(0, 160).replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim()
        : "Read this blog on Advocate Shamiul Islam's website.";
        
    // =======================================================
    // ⚠️ কোনো রিসাইজ লজিক নেই - ডাইরেক্ট অরিজিনাল ইমেজ ⚠️
    // =======================================================
    // আমরা চেক করছি image অবজেক্ট নাকি স্ট্রিং, যাতে এরর না খায়
    let image = "https://i.ibb.co/CKZXsVd5/image.png"; // ডিফল্ট

    if (blog.image) {
        if (typeof blog.image === 'string') {
            image = blog.image;
        } else if (blog.image.url) {
            image = blog.image.url;
        }
    }

    // টার্গেট ফ্রন্টএন্ড লিংক
    const targetLink = blog.slug ? blog.slug : blog._id;
    const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

    // ৪. সলিড মেটা ট্যাগ (Basic & Strong)
    const html = `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>

        <meta property="og:site_name" content="Advocate Shamiul Islam" />
        <meta property="og:type" content="article" />
        <meta property="og:url" content="${frontendUrl}" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}..." />
        <meta property="og:image" content="${image}" />
        <meta property="og:image:secure_url" content="${image}" />
        
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${title}">
        <meta name="twitter:description" content="${description}...">
        <meta name="twitter:image" content="${image}">

    </head>
    <body>
        <script>
            // হিউম্যান ইউজার হলে রিডাইরেক্ট হবে
            window.location.href = "${frontendUrl}";
        </script>
    </body>
    </html>`;

    res.send(html);

  } catch (error) {
    console.error("Share error:", error);
    res.status(500).send("Server Error");
  }
});

module.exports = router;