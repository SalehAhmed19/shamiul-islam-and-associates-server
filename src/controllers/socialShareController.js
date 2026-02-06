// backend/routes/shareRoutes.js

const express = require('express');
const Blog = require('../models/Blog');
const router = express.Router();


router.get('/share/blog/:id', async (req, res) => {
  try {
    const blogId = req.params.id;
    
    // ১. ডাটাবেজ থেকে ব্লগটি খুঁজে বের করুন
    const blog = await Blog.findById(blogId); 

    if (!blog) return res.status(404).send("Blog not found");

    // ২. ব্লগের টাইটেল, ইমেজ এবং আসল ফ্রন্টএন্ড লিংক রেডি করুন
    const title = blog.title;
    
    // HTML ট্যাগ ক্লিন করে শুধু টেক্সট নেওয়া হচ্ছে (ডেসক্রিপশনের জন্য)
    const description = blog.content
        ? blog.content.substring(0, 200).replace(/<[^>]*>?/gm, '') 
        : "Read this amazing blog on Advocate Shamiul Islam's website.";
        
    const image = blog.image?.url || "https://i.ibb.co/CKZXsVd5/image.png"; // ইমেজ না থাকলে ডিফল্ট ইমেজ
    const frontendUrl = `https://www.advprince.com/blogs/${blog._id}`;

    // ৩. সার্ভার থেকে সরাসরি HTML রিটার্ন করুন (এটি ফেসবুক বট পড়বে)
    // const html = `
    //   <!DOCTYPE html>
    //   <html lang="en">
    //   <head>
    //     <meta charset="UTF-8">
    //     <meta name="viewport" content="width=device-width, initial-scale=1.0">
        
    //     <meta property="og:site_name" content="Advocate Shamiul Islam">
    //     <meta property="og:title" content="${title}">
    //     <meta property="og:description" content="${description}...">
    //     <meta property="og:image" content="${image}">
    //     <meta property="og:type" content="article">

    //     <meta name="twitter:card" content="summary_large_image">
    //     <meta name="twitter:title" content="${title}">
    //     <meta name="twitter:description" content="${description}...">
    //     <meta name="twitter:image" content="${image}">

    //     <title>${title}</title>

    //     <script>
    //       window.location.href = "${frontendUrl}";
    //     </script>
    //   </head>
    //   <body>
    //     <p>Redirecting to blog...</p>
    //   </body>
    //   </html>
    // `;
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    
    <meta property="og:site_name" content="Advocate Shamiul Islam" />
    <meta property="og:title" content="${blog.title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${blog.image?.url}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:type" content="article" />

    <title>${blog.title}</title>
</head>
<body>
    <script>
        // ইউজারকে ফ্রন্টএন্ডে পাঠিয়ে দেওয়া হচ্ছে
        window.location.href = "${frontendUrl}";
    </script>
</body>
</html>`;

    res.send(html);

  } catch (error) {
    console.error("Share preview error:", error);
    res.status(500).send("Error generating preview");
  }
});

module.exports = router;