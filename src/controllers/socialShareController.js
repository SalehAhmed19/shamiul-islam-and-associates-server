// const express = require('express');
// const mongoose = require('mongoose');
// const Blog = require('../models/Blog');
// const router = express.Router();

// router.get('/share/blog/:idOrSlug', async (req, res) => {
//   try {
//     const param = req.params.idOrSlug;
//     console.log("Searching for:", param); // লগ চেক করার জন্য

//     let blog;

//     // ১. প্রথমে ID দিয়ে চেক (WhatsApp/LinkedIn এর জন্য)
//     if (mongoose.Types.ObjectId.isValid(param)) {
//         blog = await Blog.findById(param);
//     } 
    
//     // ২. ID না হলে Slug দিয়ে চেক (Facebook এর জন্য)
//     if (!blog) {
//         let decodedParam;
//         try {
//              decodedParam = decodeURIComponent(param);
//         } catch (e) {
//              decodedParam = param;
//         }

//         // 🧠 সুপার স্মার্ট সার্চ: ৪ ভাবে খুঁজব যাতে মিস না হয়
//         blog = await Blog.findOne({
//             $or: [
//                 { slug: param },                     // ১. হুবহু যা URL এ এসেছে
//                 { slug: decodedParam },              // ২. বাংলা ডিকোড করার পর
//                 { slug: decodedParam.replace(/\s+/g, '-') }, // ৩. স্পেস থাকলে হাইফেন দিয়ে
//                 { slug: decodedParam.trim() }        // ৪. আগে পিছে স্পেস থাকলে ফেলে দিয়ে
//             ]
//         });
//     }

//     // ৩. যদি ব্লগ না পাওয়া যায় (তখনই কেবল Home Page দেখাবে)
//     if (!blog) {
//         console.log("❌ Blog Not Found. Sending 404.");
//         return res.status(404).send("Blog Not Found");
//     }

//     // ৪. বাকি সব লজিক
//     const title = blog.title;
//     const description = blog.content
//         ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '').trim()
//         : "Read this blog on Advocate Shamiul Islam's website.";

//     let image = blog.image?.url || "https://i.ibb.co/CKZXsVd5/image.png"; 

//     // ৫. Facebook এর জন্য অরিজিনাল ছবিই যাবে
//     // WhatsApp এর জন্য অপটিমাইজড ছবি যাবে (আইডি লিংকে হিট করলে)
//     let finalImage = image;
//     if (mongoose.Types.ObjectId.isValid(param) && image.includes("cloudinary.com")) {
//         // শুধুমাত্র WhatsApp (ID Link) এর জন্য সাইজ ছোট হবে
//         finalImage = image.replace("/upload/", "/upload/w_600,h_315,c_fill,q_auto,f_jpg/");
//     }

//     const targetLink = blog.slug ? blog.slug : blog._id;
//     const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

//     const html = `<!DOCTYPE html>
//     <html lang="en">
//     <head>
//         <meta charset="UTF-8">
//         <title>${title}</title>
        
//         <meta property="og:type" content="article" />
//         <meta property="og:url" content="${frontendUrl}" />
//         <meta property="og:title" content="${title}" />
//         <meta property="og:description" content="${description}..." />
//         <meta property="og:image" content="${image}" /> <meta name="twitter:card" content="summary_large_image">
//         <meta name="twitter:image" content="${finalImage}">
//     </head>
//     <body>
//         <script>window.location.href = "${frontendUrl}";</script>
//     </body>
//     </html>`;

//     res.send(html);

//   } catch (error) {
//     console.error(error);
//     res.status(500).send("Server Error");
//   }
// });

// module.exports = router;

const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    console.log("Searching DB for:", param); // লগে দেখব কী খুঁজছে

    let blog;

    // ১. প্রথমে ID দিয়ে খোঁজা (WhatsApp/LinkedIn এর জন্য)
    if (mongoose.Types.ObjectId.isValid(param)) {
        blog = await Blog.findById(param);
    } 
    
    // ২. ID না হলে Slug দিয়ে খোঁজা (Facebook এর জন্য)
    if (!blog) {
        let decodedParam;
        try {
             decodedParam = decodeURIComponent(param);
        } catch (e) {
             decodedParam = param;
        }

        // 🧠 সুপার স্মার্ট সার্চ লজিক (৪ ভাবে খুঁজবে)
        blog = await Blog.findOne({
            $or: [
                { slug: param },                     // ১. হুবহু যা URL এ এসেছে
                { slug: decodedParam },              // ২. বাংলা ডিকোড করার পর
                { slug: decodedParam.replace(/\s+/g, '-') }, // ৩. স্পেস থাকলে হাইফেন দিয়ে রিপ্লেস করে
                { slug: decodedParam.trim() }        // ৪. আগে পিছে স্পেস থাকলে ফেলে দিয়ে
            ]
        });
    }

    // ৩. যদি তবুও না পাওয়া যায় (তখনই কেবল Home Page দেখাবে)
    if (!blog) {
        console.log("❌ Blog Not Found. Sending 404.");
        return res.status(404).send("Blog Not Found");
    }

    // ৪. ডাটা রেডি করা
    const title = blog.title;
    const description = blog.content
        ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '').trim()
        : "Read this blog on Advocate Shamiul Islam's website.";

    // ৫. ইমেজ সেটআপ
    let image = blog.image?.url || "https://i.ibb.co/CKZXsVd5/image.png"; 

    // Facebook এর জন্য অরিজিনাল ছবি (যাতে লিংক না ভাঙ্গে)
    let facebookImage = image;

    // WhatsApp (ID Link) এর জন্য ছোট ছবি
    let whatsappImage = image;
    if (mongoose.Types.ObjectId.isValid(param) && image.includes("cloudinary.com")) {
        whatsappImage = image.replace("/upload/", "/upload/w_600,h_315,c_fill,q_auto,f_jpg/");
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