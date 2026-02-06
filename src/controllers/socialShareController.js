// controllers/socialShareController.js (বা shareRoutes.js)

const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog'); // পাথ ঠিক আছে কিনা দেখে নেবেন
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    
    // ১. বাংলা লিংক ডিকোড করা
    let decodedParam;
    try {
        decodedParam = decodeURIComponent(param);
    } catch (e) {
        decodedParam = param;
    }

    let blog;

    // ২. ব্লগ খোঁজা (ID বা Slug দিয়ে)
    if (mongoose.Types.ObjectId.isValid(decodedParam)) {
        blog = await Blog.findById(decodedParam);
    } else {
        blog = await Blog.findOne({ slug: decodedParam });
    }

    if (!blog) return res.status(404).send("Blog not found");

    const title = blog.title;
    
    // ৩. ডেসক্রিপশন ক্লিন করা
    const description = blog.content
        ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '') 
        : "Read this amazing blog on Advocate Shamiul Islam's website.";
        
    // =================================================================
    // 🚀 আসল ফিক্স: হোয়াটসঅ্যাপের জন্য ছবি ছোট করা (Image Resizing) 
    // =================================================================
    
    let image = blog.image?.url || "https://i.ibb.co/CKZXsVd5/image.png"; 

    // যদি ইমেজটি Cloudinary-র হয়, তবে আমরা সাইজ ছোট করে দেব
    if (image.includes("cloudinary.com")) {
        // 'upload/' এর পরে w_600 (width 600px) এবং q_auto (quality auto) বসাচ্ছি
        // এতে ছবির সাইজ 2MB থেকে কমে 50KB হয়ে যাবে -> হোয়াটসঅ্যাপ খুশি হবে ✅
        image = image.replace("/upload/", "/upload/w_600,q_auto,f_jpg/");
    }

    const targetLink = blog.slug ? blog.slug : blog._id;
    const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

    // ৪. মেটা ট্যাগ জেনারেট
    const html = `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        
        <meta property="og:site_name" content="Advocate Shamiul Islam" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}..." />
        
        <meta property="og:image" content="${image}" />
        <meta property="og:image:secure_url" content="${image}" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="600" />
        <meta property="og:image:height" content="315" />
        
        <meta property="og:type" content="article" />

        <title>${title}</title>
    </head>
    <body>
        <script>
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