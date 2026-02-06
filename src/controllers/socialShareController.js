const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    
    // ১. হাইব্রিড সার্চ (ID বা Slug - সব সাপোর্ট করবে)
    let decodedParam;
    try {
        decodedParam = decodeURIComponent(param);
    } catch (e) {
        decodedParam = param;
    }

    let blog;
    if (mongoose.Types.ObjectId.isValid(decodedParam)) {
        blog = await Blog.findById(decodedParam);
    } else {
        blog = await Blog.findOne({
            $or: [ { slug: decodedParam }, { slug: param } ]
        });
    }

    if (!blog) return res.status(404).send("Blog not found");

    const title = blog.title;
    // ডেসক্রিপশন ক্লিন করা
    const description = blog.content
        ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim()
        : "Read this blog on Advocate Shamiul Islam's website.";

    // =======================================================
    // 🖼️ ইমেজ লজিক (Facebook vs WhatsApp)
    // =======================================================
    
    // ১. মেইন ইমেজ (ফেসবুকের জন্য অরিজিনালটাই রাখলাম)
    let originalImage = "https://i.ibb.co/CKZXsVd5/image.png"; 

    if (blog.image) {
        if (typeof blog.image === 'string') originalImage = blog.image;
        else if (blog.image.url) originalImage = blog.image.url;
    }

    // ২. হোয়াটসঅ্যাপ/লিঙ্কডইন-এর জন্য ছোট ইমেজ তৈরি (Cloudinary হলে)
    // আমরা সাইজ ৬০০ পিক্সেল করে দেব, যাতে ৩০০ কেবির নিচে থাকে
    let smallImage = originalImage;

    if (originalImage.includes("cloudinary.com") && originalImage.includes("/upload/")) {
        // w_600 = প্রস্থ ৬০০, h_315 = উচ্চতা ৩১৫ (১.৯১:১ রেশিও - যা লিঙ্কডইন ভালোবাসে)
        // q_auto = অটোমেটিক কমপ্রেশন
        smallImage = originalImage.replace("/upload/", "/upload/w_600,h_315,c_fill,q_auto,f_jpg/");
    }

    const targetLink = blog.slug ? blog.slug : blog._id;
    const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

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
        
        <meta property="og:image" content="${originalImage}" />
        <meta property="og:image:secure_url" content="${originalImage}" />
        <meta property="og:image:type" content="image/jpeg" />
        
        <meta property="og:image:width" content="600" />
        <meta property="og:image:height" content="315" />

        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${title}">
        <meta name="twitter:description" content="${description}...">
        <meta name="twitter:image" content="${smallImage}">

    </head>
    <body>
        <script>window.location.href = "${frontendUrl}";</script>
    </body>
    </html>`;

    res.send(html);

  } catch (error) {
    console.error("Share error:", error);
    res.status(500).send("Server Error");
  }
});

module.exports = router;