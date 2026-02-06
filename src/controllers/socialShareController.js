const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    
    console.log("Incoming Param from WhatsApp:", param); // লগে দেখার জন্য

    let blog;

    // ১. প্রথমে চেক করি এটা ভ্যালিড ID কিনা (ID তে কোনো ঝামেলা নেই)
    if (mongoose.Types.ObjectId.isValid(param)) {
        blog = await Blog.findById(param);
    } else {
        // ২. যদি ID না হয়, তার মানে Slug। এখানে আমরা ২ ভাবে খুঁজব।
        
        // অপশন A: ডিকোড করা (বাংলা)
        let decodedSlug = param;
        try {
            decodedParam = decodeURIComponent(param);
        } catch (e) {
            console.log("Decoding failed");
        }

        // অপশন B: ডাইরেক্ট যা এসেছে (এনকোড করা)
        const rawSlug = param;

        // ৩. সুপার সার্চ: আমরা ডাটাবেসকে বলব, "এই দুইটার যেকোনো একটা মিললেই হবে"
        blog = await Blog.findOne({
            $or: [
                { slug: decodedSlug }, // বাংলা দিয়ে খোঁজো
                { slug: rawSlug }      // এনকোড করা টেক্সট দিয়ে খোঁজো
            ]
        });
    }

    // ব্লগ না পেলে এখান থেকেই বিদায়
    if (!blog) {
        console.log("Blog NOT found for slug:", param);
        return res.status(404).send("Blog not found in database");
    }

    // ৪. বাকি সব আগের মতোই (Safe Code)
    const title = blog.title;
    const description = blog.content
        ? blog.content.substring(0, 160).replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim()
        : "Read this blog on Advocate Shamiul Islam's website.";
        
    // ইমেজ হ্যান্ডলিং (আগের মতো সেফ রাখা হলো)
    let image = "https://i.ibb.co/CKZXsVd5/image.png"; 
    if (blog.image) {
        if (typeof blog.image === 'string') image = blog.image;
        else if (blog.image.url) image = blog.image.url;
    }

    const targetLink = blog.slug ? blog.slug : blog._id;
    const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

    const html = `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        
        <meta property="og:site_name" content="Advocate Shamiul Islam" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}..." />
        <meta property="og:image" content="${image}" />
        <meta property="og:image:width" content="600" />
        <meta property="og:image:height" content="315" />
        <meta property="og:type" content="article" />

        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${title}">
        <meta name="twitter:image" content="${image}">

        <title>${title}</title>
    </head>
    <body>
        <script>window.location.href = "${frontendUrl}";</script>
    </body>
    </html>`;

    // হেডার সেট করে দিচ্ছি যাতে বট কনফিউজড না হয়
    res.setHeader('Content-Type', 'text/html');
    res.send(html);

  } catch (error) {
    console.error("Share error:", error);
    res.status(500).send("Server Error");
  }
});

module.exports = router;