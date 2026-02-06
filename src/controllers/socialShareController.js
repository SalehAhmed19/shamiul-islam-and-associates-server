// const express = require('express');
// const mongoose = require('mongoose');
// const Blog = require('../models/Blog');
// const router = express.Router();

// router.get('/share/blog/:idOrSlug', async (req, res) => {
//   try {
//     const param = req.params.idOrSlug;
    
//     // ১. হাইব্রিড সার্চ (ID বা Slug - সব সাপোর্ট করবে)
//     let decodedParam;
//     try {
//         decodedParam = decodeURIComponent(param);
//     } catch (e) {
//         decodedParam = param;
//     }

//     let blog;
//     if (mongoose.Types.ObjectId.isValid(decodedParam)) {
//         blog = await Blog.findById(decodedParam);
//     } else {
//         blog = await Blog.findOne({
//             $or: [ { slug: decodedParam }, { slug: param } ]
//         });
//     }

//     if (!blog) return res.status(404).send("Blog not found");

//     const title = blog.title;
//     // ডেসক্রিপশন ক্লিন করা
//     const description = blog.content
//         ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim()
//         : "Read this blog on Advocate Shamiul Islam's website.";

//     // =======================================================
//     // 🖼️ ইমেজ লজিক (Facebook vs WhatsApp)
//     // =======================================================
    
//     // ১. মেইন ইমেজ (ফেসবুকের জন্য অরিজিনালটাই রাখলাম)
//     let originalImage = "https://i.ibb.co/CKZXsVd5/image.png"; 

//     if (blog.image) {
//         if (typeof blog.image === 'string') originalImage = blog.image;
//         else if (blog.image.url) originalImage = blog.image.url;
//     }

//     // ২. হোয়াটসঅ্যাপ/লিঙ্কডইন-এর জন্য ছোট ইমেজ তৈরি (Cloudinary হলে)
//     // আমরা সাইজ ৬০০ পিক্সেল করে দেব, যাতে ৩০০ কেবির নিচে থাকে
//     let smallImage = originalImage;

//     if (originalImage.includes("cloudinary.com") && originalImage.includes("/upload/")) {
//         // w_600 = প্রস্থ ৬০০, h_315 = উচ্চতা ৩১৫ (১.৯১:১ রেশিও - যা লিঙ্কডইন ভালোবাসে)
//         // q_auto = অটোমেটিক কমপ্রেশন
//         smallImage = originalImage.replace("/upload/", "/upload/w_600,h_315,c_fill,q_auto,f_jpg/");
//     }

//     const targetLink = blog.slug ? blog.slug : blog._id;
//     const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

//     const html = `<!DOCTYPE html>
//     <html lang="en">
//     <head>
//         <meta charset="UTF-8">
//         <meta name="viewport" content="width=device-width, initial-scale=1.0">
//         <title>${title}</title>

//         <meta property="og:site_name" content="Advocate Shamiul Islam" />
//         <meta property="og:type" content="article" />
//         <meta property="og:url" content="${frontendUrl}" />
//         <meta property="og:title" content="${title}" />
//         <meta property="og:description" content="${description}..." />
        
//         <meta property="og:image" content="${originalImage}" />
//         <meta property="og:image:secure_url" content="${originalImage}" />
//         <meta property="og:image:type" content="image/jpeg" />
        
//         <meta property="og:image:width" content="600" />
//         <meta property="og:image:height" content="315" />

//         <meta name="twitter:card" content="summary_large_image">
//         <meta name="twitter:title" content="${title}">
//         <meta name="twitter:description" content="${description}...">
//         <meta name="twitter:image" content="${smallImage}">

//     </head>
//     <body>
//         <script>window.location.href = "${frontendUrl}";</script>
//     </body>
//     </html>`;

//     res.send(html);

//   } catch (error) {
//     console.error("Share error:", error);
//     res.status(500).send("Server Error");
//   }
// });

// module.exports = router;
// // const express = require('express');
// // const mongoose = require('mongoose');
// // const Blog = require('../models/Blog');
// // const router = express.Router();

// // router.get('/share/blog/:idOrSlug', async (req, res) => {
// //   try {
// //     const param = req.params.idOrSlug;
// //     console.log("Searching for:", param); // লগে দেখব কী খুঁজছে

// //     let blog;

// //     // ১. প্রথমে চেক করি এটি Valid ID কিনা
// //     if (mongoose.Types.ObjectId.isValid(param)) {
// //         blog = await Blog.findById(param);
// //     } 
    
// //     // ২. যদি ID না হয়, অথবা ID দিয়ে না পাওয়া যায়, তখন Slug দিয়ে খুঁজব
// //     if (!blog) {
// //         // স্লাগ ডিকোড করার চেষ্টা (বাংলা ফন্টের জন্য)
// //         let decodedSlug = param;
// //         try {
// //             decodedParam = decodeURIComponent(param);
// //         } catch (e) {
// //             decodedParam = param;
// //         }

// //         // ৩. সুপার সার্চ: এনকোডেড বা ডিকোড—যেকোনো একভাবে পেলেই হবে
// //         blog = await Blog.findOne({
// //             $or: [
// //                 { slug: param },          // হুবহু যা এসেছে
// //                 { slug: decodedParam }    // ডিকোড করার পর
// //             ]
// //         });
// //     }

// //     // ৪. যদি তবুও না পাওয়া যায় (এটিই ফেসবুকে হোমপেজ দেখানোর কারণ)
// //     if (!blog) {
// //         console.log("❌ Blog Not Found for:", param);
// //         return res.status(404).send("Blog Not Found");
// //     }

// //     // ৫. ডাটা রেডি করা
// //     const title = blog.title;
// //     const description = blog.content
// //         ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim()
// //         : "Read this blog on Advocate Shamiul Islam's website.";

// //     // =======================================================
// //     // 🖼️ ইমেজ লজিক (সবচেয়ে নিরাপদ পদ্ধতি)
// //     // =======================================================
    
// //     // ডিফল্ট ইমেজ (যদি ব্লগে ছবি না থাকে)
// //     let finalImage = "https://i.ibb.co/CKZXsVd5/image.png"; 

// //     // ব্লগের ইমেজ সেট করা
// //     if (blog.image) {
// //         if (typeof blog.image === 'string') finalImage = blog.image;
// //         else if (blog.image.url) finalImage = blog.image.url;
// //     }

// //     // Cloudinary অপটিমাইজেশন (Facebook & WhatsApp উভয়ের জন্য ব্যালেন্সড সাইজ)
// //     // আমরা সাইজ ৮০০ রাখব (ফেসবুকের জন্য ভালো, হোয়াটসঅ্যাপও সাপোর্ট করবে)
// //     if (finalImage.includes("cloudinary.com") && finalImage.includes("/upload/")) {
// //         // w_800: কোয়ালিটি ভালো থাকবে
// //         // q_auto: সাইজ কমাবে
// //         finalImage = finalImage.replace("/upload/", "/upload/w_800,c_fill,q_auto,f_jpg/");
// //     }

// //     const targetLink = blog.slug ? blog.slug : blog._id;
// //     const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

// //     // ৬. HTML রিটার্ন (Facebook & WhatsApp উভয়ের জন্য)
// //     const html = `<!DOCTYPE html>
// //     <html lang="en">
// //     <head>
// //         <meta charset="UTF-8">
// //         <meta name="viewport" content="width=device-width, initial-scale=1.0">
// //         <title>${title}</title>

// //         <meta property="og:type" content="article" />
// //         <meta property="og:site_name" content="Advocate Shamiul Islam" />
// //         <meta property="og:url" content="${frontendUrl}" />
// //         <meta property="og:title" content="${title}" />
// //         <meta property="og:description" content="${description}..." />
        
// //         <meta property="og:image" content="${finalImage}" />
// //         <meta property="og:image:secure_url" content="${finalImage}" />
// //         <meta property="og:image:type" content="image/jpeg" />
// //         <meta property="og:image:width" content="800" />
        
// //         <meta name="twitter:card" content="summary_large_image">
// //         <meta name="twitter:title" content="${title}">
// //         <meta name="twitter:image" content="${finalImage}">
// //     </head>
// //     <body>
// //         <script>window.location.href = "${frontendUrl}";</script>
// //     </body>
// //     </html>`;

// //     res.send(html);

// //   } catch (error) {
// //     console.error("Server Error:", error);
// //     res.status(500).send("Server Error");
// //   }
// // });

// // module.exports = router;

const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const router = express.Router();

router.get('/share/blog/:idOrSlug', async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    let blog;

    // ১. যদি ID আসে (WhatsApp/LinkedIn থেকে)
    if (mongoose.Types.ObjectId.isValid(param)) {
        blog = await Blog.findById(param);
    } 
    
    // ২. যদি Slug আসে (Facebook থেকে)
    if (!blog) {
        // বাংলা লিংকের এনকোডিং সমস্যা মেটানোর জন্য ২ ভাবে খুঁজব
        let decodedParam;
        try {
             decodedParam = decodeURIComponent(param);
        } catch (e) {
             decodedParam = param;
        }

        blog = await Blog.findOne({
            $or: [
                { slug: param },         // হুবহু URL যা এসেছে
                { slug: decodedParam }   // ডিকোড করা বাংলা টেক্সট
            ]
        });
    }

    // ৩. যদি ব্লগ না পাওয়া যায় (এটিই ফেসবুকে হোমপেইজ দেখানোর কারণ)
    if (!blog) {
        console.log("Blog not found for:", param);
        return res.status(404).send("Blog Not Found");
    }

    // ৪. ইমেজ প্রসেসিং
    const title = blog.title;
    const description = blog.content
        ? blog.content.substring(0, 150).replace(/<[^>]*>?/gm, '').trim()
        : "Read this blog on Advocate Shamiul Islam's website.";

    let image = "https://i.ibb.co/CKZXsVd5/image.png"; 
    if (blog.image && blog.image.url) image = blog.image.url;
    else if (typeof blog.image === 'string') image = blog.image;

    // WhatsApp-এর জন্য আইডি লিংকে হিট পড়লে আমরা ইমেজ ছোট করে দেব
    let socialImage = image;
    if (image.includes("cloudinary.com")) {
        // সেফ সাইজ: 800px (ফেসবুক ও হোয়াটসঅ্যাপ দুটোর জন্যই ভালো)
        socialImage = image.replace("/upload/", "/upload/w_800,c_fill,q_auto,f_jpg/");
    }

    const targetLink = blog.slug ? blog.slug : blog._id;
    const frontendUrl = `https://www.advprince.com/blogs/${targetLink}`;

    const html = `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta title="${title}">
        
        <meta property="og:type" content="article" />
        <meta property="og:url" content="${frontendUrl}" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}..." />
        <meta property="og:image" content="${socialImage}" />
        
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${title}">
        <meta name="twitter:image" content="${socialImage}">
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