const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    let blog;

    // ১. যেহেতু ফ্রন্টএন্ড থেকে এখন শুধু ID আসছে, তাই আমরা ID দিয়েই খুঁজব
    if (mongoose.Types.ObjectId.isValid(param)) {
        blog = await Blog.findById(param);
    } 
    
    // ব্যাকআপ: যদি কেউ পুরনো লিংক (Slug) থেকে আসে, তার জন্যও ব্যবস্থা রাখা হলো
    if (!blog) {
        blog = await Blog.findOne({ slug: param });
    }

    if (!blog) return res.status(404).send("Blog Not Found");

    // ২. মেটা ডাটা রেডি করা
    const title = blog.title;
    const description = blog.content
        ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '').trim()
        : "Read this blog on Advocate Shamiul Islam's website.";

    // ৩. ইমেজ অপটিমাইজেশন (যেহেতু সব ID লিংক, তাই আমরা সেফ সাইজ ব্যবহার করব)
    // WhatsApp এবং Facebook—উভয়কে খুশি রাখার জন্য 'Magic Size' (800px) ব্যবহার করছি।
    let image = blog.image?.url || "https://i.ibb.co/CKZXsVd5/image.png"; 

    if (image.includes("cloudinary.com")) {
        // w_800: কোয়ালিটি ভালো থাকবে (ফেসবুকের জন্য)
        // q_auto: সাইজ কম থাকবে (হোয়াটসঅ্যাপের জন্য)
        image = image.replace("/upload/", "/upload/w_800,c_fill,q_auto,f_jpg/");
    }

    // ✅ ৪. আসল জাদু এখানে (Redirect Logic)
    // লিংক শেয়ার হয়েছে ID দিয়ে, কিন্তু আমরা ইউজারকে পাঠাবো Slug লিংকে
    const targetSlug = blog.slug ? blog.slug : blog._id;
    const frontendUrl = `https://www.advprince.com/blogs/${targetSlug}`;

    const html = `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <title>${title}</title>
        
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="Advocate Shamiul Islam" />
        
        <meta property="og:url" content="${frontendUrl}" />
        
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}..." />
        <meta property="og:image" content="${image}" />
        <meta property="og:image:width" content="800" />
        
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${title}">
        <meta name="twitter:image" content="${image}">
    </head>
    <body>
        <script>window.location.href = "${frontendUrl}";</script>
    </body>
    </html>`;

    res.send(html);

  } catch (error) {
    console.error(error);
    res.status(500).send("Server Error");
  }
});

module.exports = router;