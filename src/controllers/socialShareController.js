const express = require("express");
const mongoose = require("mongoose");
const Blog = require("../models/Blog");
const router = express.Router();

router.get("/share/blog/:idOrSlug", async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    let blog;

    // ১. ID দিয়ে খোঁজা (WhatsApp/LinkedIn এর জন্য)
    if (mongoose.Types.ObjectId.isValid(param)) {
      blog = await Blog.findById(param);
    }

    // ব্যাকআপ: যদি কেউ পুরনো স্লাগ লিংক থেকে আসে
    if (!blog) {
      blog = await Blog.findOne({ slug: param });
    }

    if (!blog) return res.status(404).send("Blog Not Found");

    const title = blog.title;
    const description = blog.content
      ? blog.content
          .substring(0, 150)
          .replace(/<[^>]*>?/gm, "")
          .trim()
      : "Read this blog on Advocate Shamiul Islam's website.";

    // ২. ইমেজ অপটিমাইজেশন
    let image = blog.image?.url || "https://i.ibb.co/CKZXsVd5/image.png";

    if (image.includes("cloudinary.com")) {
      image = image.replace(
        "/upload/",
        "/upload/w_800,h_420,c_fill,q_auto,f_jpg/",
      );
    }

    // ৩. রিডাইরেক্ট এবং এপিআই ইউআরএল
    const targetSlug = blog.slug ? blog.slug : blog._id;
    const frontendUrl = `https://www.advprince.com/blogs/${targetSlug}`;

    // 🛑 এটিই আসল ফিক্স: ফেসবুককে এই এপিআই লিংকের ভেতরেই আটকে রাখা
    const currentApiUrl = `https://www.advprince.com/api/share/blog/${param}`;

    const html = `<!DOCTYPE html>
    <html lang="en">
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
        <meta name="twitter:image" content="${image}">
    </head>
    <body>
        <script>
            // মানুষ ইউজার হলে তাকে স্লাগ লিংকে পাঠিয়ে দাও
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
