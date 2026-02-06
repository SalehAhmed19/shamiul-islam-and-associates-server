// backend/routes/shareRoutes.js

const express = require('express');
const mongoose = require('mongoose'); // ✅ ১. এটি ইমপোর্ট করতে হবে
const Blog = require('../models/Blog');
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;

    const decodedParam = decodeURIComponent(param);

    let blog;

    if (mongoose.Types.ObjectId.isValid(decodedParam)) {
        // যদি ID হয়
        blog = await Blog.findById(decodedParam);
    } else {
        // যদি ID না হয়, তবে Slug দিয়ে খুঁজবে
        blog = await Blog.findOne({ slug: decodedParam });
    }

    if (!blog) return res.status(404).send("Blog not found");

    // ৪. ব্লগের টাইটেল, ইমেজ এবং ডেসক্রিপশন রেডি করুন
    const title = blog.title;
    
    // HTML ট্যাগ ক্লিন করে শুধু টেক্সট নেওয়া হচ্ছে
    const description = blog.content
        ? blog.content.substring(0, 200).replace(/<[^>]*>?/gm, '') 
        : "Read this amazing blog on Advocate Shamiul Islam's website.";
        
    const image = blog.image?.url || "https://i.ibb.co/CKZXsVd5/image.png"; 

    // ✅ ৫. রিডাইরেক্ট লিংক হবে Slug দিয়ে (যাতে ক্লিক করলে সুন্দর লিংক ওপেন হয়)
    // যদি কোনো কারণে slug না থাকে, তবে ব্যাকআপ হিসেবে _id ব্যবহার করবে
    const targetLink = blog.slug ? blog.slug : blog._id;
    const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

    // ৬. HTML রিটার্ন (ফেসবুক বটের জন্য)
    const html = `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        
        <meta property="og:site_name" content="Advocate Shamiul Islam" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}..." />
        <meta property="og:image" content="${image}" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:type" content="article" />

        <title>${title}</title>
    </head>
    <body>
        <script>
            // ইউজারকে ফ্রন্টএন্ডে পাঠিয়ে দেওয়া হচ্ছে
            window.location.href = "${frontendUrl}";
        </script>
    </body>
    </html>`;

    res.send(html);

  } catch (error) {
    console.error("Share preview error:", error);
    res.status(500).send("DETAILS: " + error.message);
    // res.status(500).send("Error generating preview");
  }
});

module.exports = router;