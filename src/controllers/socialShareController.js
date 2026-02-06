const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog'); // আপনার ফাইলের নাম ছোট হাতের হলে 'blog' লিখবেন
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    const decodedParam = decodeURIComponent(param);

    let blog;

    if (mongoose.Types.ObjectId.isValid(decodedParam)) {
        blog = await Blog.findById(decodedParam);
    } else {
        blog = await Blog.findOne({ slug: decodedParam });
    }

    if (!blog) return res.status(404).send("Blog not found");

    // ১. বাংলা কন্টেন্টের জন্য হেডার সেট করা (LinkedIn ও WA এর জন্য মাস্ট)
    res.setHeader('Content-Type', 'text/html; charset=utf-8');

    const title = blog.title;
    const description = blog.content
        ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '') 
        : "Read this amazing blog on Advocate Shamiul Islam's website.";
        
    let image = blog.image?.url || "https://i.ibb.co/CKZXsVd5/image.png"; 

    // ২. LinkedIn ও WhatsApp এর জন্য ইমেজ সাইজ ফিক্স (Cloudinary)
    if (image.includes("cloudinary.com")) {
        // LinkedIn রিকমেন্ড করে 1200x627, আমরা সেফ সাইজ দিচ্ছি
        image = image.replace("/upload/", "/upload/w_1200,h_630,c_fill,q_auto,f_jpg/");
    }

    const targetLink = blog.slug ? blog.slug : blog._id;
    // ৩. খেয়াল রাখবেন: এখানে যেন শেষে কোনো স্ল্যাশ না থাকে এবং www থাকে (যদি আপনার ডোমেইনে থাকে)
    const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

    const html = `<!DOCTYPE html>
    <html lang="bn"> <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        
        <meta property="og:site_name" content="Advocate Shamiul Islam" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}..." />
        <meta property="og:url" content="${frontendUrl}" /> <meta property="og:type" content="article" />
        
        <meta property="og:image" content="${image}" />
        <meta property="og:image:secure_url" content="${image}" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="${title}" />
        <meta name="twitter:description" content="${description}..." />
        <meta name="twitter:image" content="${image}" />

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