const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    
    // ১. বাংলা লিংক ডিকোড (Safe Decoding)
    let decodedParam;
    try {
        decodedParam = decodeURIComponent(param);
    } catch (e) {
        decodedParam = param;
    }

    let blog;

    // ২. ব্লগ খুঁজে বের করা
    if (mongoose.Types.ObjectId.isValid(decodedParam)) {
        blog = await Blog.findById(decodedParam);
    } else {
        blog = await Blog.findOne({ slug: decodedParam });
    }

    if (!blog) return res.status(404).send("Blog not found");

    const title = blog.title;
    
    // ৩. ডেসক্রিপশন ছোট করা (WhatsApp সর্বোচ্চ ১৫০-১৬০ ক্যারেক্টার দেখায়)
    const description = blog.content
        ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim()
        : "Read this amazing blog on Advocate Shamiul Islam's website.";
        
    // =================================================================
    // 🚀 ফিক্স ১: ইমেজের সাইজ এবং রেশিও ফিক্স (Aspect Ratio 1.91:1)
    // =================================================================
    let image = blog.image?.url || "https://i.ibb.co/CKZXsVd5/image.png"; 

    if (image.includes("cloudinary.com")) {
        // w_600 এবং h_315 দিলে রেশিও 1.91:1 হয়, যা হোয়াটসঅ্যাপ/লিঙ্কডইন এর স্ট্যান্ডার্ড
        // c_fill দিলে ছবি কেটে বা জুম করে খাপ খাইয়ে নেবে, চ্যাপ্টা হবে না
        image = image.replace("/upload/", "/upload/w_600,h_315,c_fill,q_auto,f_jpg/");
    }

    const targetLink = blog.slug ? blog.slug : blog._id;
    const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

    // ৪. মেটা ট্যাগ (OG + Twitter Card)
    // হোয়াটসঅ্যাপ এবং লিঙ্কডইন অনেক সময় 'twitter:card' ট্যাগ ফলো করে
    const html = `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        
        <meta property="og:type" content="article" />
        <meta property="og:url" content="${frontendUrl}" />
        <meta property="og:site_name" content="Advocate Shamiul Islam" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}..." />
        <meta property="og:image" content="${image}" />
        <meta property="og:image:width" content="600" />
        <meta property="og:image:height" content="315" />
        <meta property="og:image:alt" content="${title}" />

        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:url" content="${frontendUrl}">
        <meta name="twitter:title" content="${title}">
        <meta name="twitter:description" content="${description}...">
        <meta name="twitter:image" content="${image}">

        <title>${title}</title>
    </head>
    <body>
        <script>
            // সাথে সাথে রিডাইরেক্ট
            window.location.href = "${frontendUrl}";
        </script>
    </body>
    </html>`;

    res.send(html);

  } catch (error) {
    console.error("Share preview error:", error);
    res.status(500).send("DETAILS: " + error.message);
  }
});

module.exports = router;