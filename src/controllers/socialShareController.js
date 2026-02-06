const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    let blog;

    // ১. প্রথমে ID দিয়ে চেক (WhatsApp/LinkedIn এর জন্য)
    if (mongoose.Types.ObjectId.isValid(param)) {
        blog = await Blog.findById(param);
    } 
    
    // ২. ID না হলে Slug দিয়ে চেক (Facebook এর জন্য)
    if (!blog) {
        let decodedParam;
        try {
             decodedParam = decodeURIComponent(param);
        } catch (e) {
             decodedParam = param;
        }

        // 🧠 সুপার স্মার্ট সার্চ লজিক:
        // আমরা সম্ভাব্য সব ফরম্যাট দিয়ে খুঁজব যাতে মিস না হয়
        blog = await Blog.findOne({
            $or: [
                { slug: param },                     // ১. হুবহু যা এসেছে
                { slug: decodedParam },              // ২. ডিকোড করা বাংলা
                { slug: decodedParam.replace(/\s+/g, '-') }, // ৩. স্পেস থাকলে হাইফেন দিয়ে চেক
                { slug: param.replace(/%20/g, '-') } // ৪. %20 থাকলে হাইফেন দিয়ে চেক
            ]
        });
    }

    // ৩. যদি তবুও না পাওয়া যায় (তখনই কেবল হোমপেইজ দেখাবে)
    if (!blog) {
        console.log("❌ Blog really not found for:", param);
        return res.status(404).send("Blog Not Found");
    }

    // ৪. ডাটা প্রসেসিং
    const title = blog.title;
    const description = blog.content
        ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '').trim()
        : "Read this blog on Advocate Shamiul Islam's website.";

    // ৫. ইমেজ প্রসেসিং (ফেসবুক ও হোয়াটসঅ্যাপ আলাদা)
    let image = "https://i.ibb.co/CKZXsVd5/image.png"; 
    
    if (blog.image && blog.image.url) image = blog.image.url;
    else if (typeof blog.image === 'string') image = blog.image;

    // Facebook এর জন্য অরিজিনাল ছবিই থাকুক (রিস্ক ফ্রি)
    let facebookImage = image;

    // WhatsApp এর জন্য অপটিমাইজড ছবি
    let whatsappImage = image;
    if (image.includes("cloudinary.com")) {
        // সাইজ কমিয়ে দিলাম
        whatsappImage = image.replace("/upload/", "/upload/w_800,c_fill,q_auto,f_jpg/");
    }

    const targetLink = blog.slug ? blog.slug : blog._id;
    const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

    // ৬. HTML রিটার্ন
    const html = `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <title>${title}</title>
        
        <meta property="og:type" content="article" />
        <meta property="og:url" content="${frontendUrl}" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}..." />
        <meta property="og:image" content="${facebookImage}" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${title}">
        <meta name="twitter:description" content="${description}...">
        <meta name="twitter:image" content="${whatsappImage}">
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