// const express = require("express");
// const mongoose = require("mongoose");
// const Blog = require("../models/Blog");
// const router = express.Router();

// router.get("/share/blog/:idOrSlug", async (req, res) => {
//   try {
//     const param = req.params.idOrSlug;
//     let blog;

//     // ১. ID দিয়ে খোঁজা (WhatsApp/LinkedIn এর জন্য)
//     if (mongoose.Types.ObjectId.isValid(param)) {
//       blog = await Blog.findById(param);
//     }

//     // ব্যাকআপ: যদি কেউ পুরনো স্লাগ লিংক থেকে আসে
//     if (!blog) {
//       blog = await Blog.findOne({ slug: param });
//     }

//     if (!blog) return res.status(404).send("Blog Not Found");

//     const title = blog.title;
//     const description = blog.content
//       ? blog.content
//           .substring(0, 150)
//           .replace(/<[^>]*>?/gm, "")
//           .trim()
//       : "Read this blog on Advocate Shamiul Islam's website.";

//     // ২. ইমেজ অপটিমাইজেশন
//     let image = blog.image?.url || "https://i.ibb.co/CKZXsVd5/image.png";

//     if (image.includes("cloudinary.com")) {
//       image = image.replace(
//         "/upload/",
//         "/upload/w_800,h_420,c_fill,q_auto,f_jpg/",
//       );
//     }

//     // ৩. রিডাইরেক্ট এবং এপিআই ইউআরএল
//     const targetSlug = blog.slug ? blog.slug : blog._id;
//     const frontendUrl = `https://www.advprince.com/blogs/${targetSlug}`;

//     // 🛑 এটিই আসল ফিক্স: ফেসবুককে এই এপিআই লিংকের ভেতরেই আটকে রাখা
//     const currentApiUrl = `https://www.advprince.com/api/share/blog/${param}`;

//     const html = `<!DOCTYPE html>
//     <html lang="en">
//     <head>
//         <meta charset="UTF-8">
//         <title>${title}</title>

//         <meta property="og:type" content="article" />
//         <meta property="og:site_name" content="Advocate Shamiul Islam" />

//         <meta property="og:url" content="${currentApiUrl}" />

//         <meta property="og:title" content="${title}" />
//         <meta property="og:description" content="${description}..." />
//         <meta property="og:image" content="${image}" />
//         <meta property="og:image:secure_url" content="${image}" />
//         <meta property="og:image:width" content="800" />
//         <meta property="og:image:height" content="420" />

//         <meta name="twitter:card" content="summary_large_image">
//         <meta name="twitter:title" content="${title}">
//         <meta name="twitter:image" content="${image}">
//     </head>
//     <body>
//         <script>
//             // মানুষ ইউজার হলে তাকে স্লাগ লিংকে পাঠিয়ে দাও
//             window.location.href = "${frontendUrl}";
//         </script>
//     </body>
//     </html>`;

//     res.send(html);
//   } catch (error) {
//     console.error(error);
//     res.status(500).send("Server Error");
//   }
// });

// module.exports = router;
const express = require("express");
const mongoose = require("mongoose");
const Blog = require("../models/Blog");
const News = require("../models/News");
const router = express.Router();

router.get("/share/:type/:idOrSlug", async (req, res) => {
  try {
    const { type, idOrSlug } = req.params;
    const Model = type === "news" ? News : Blog;
    const folder = type === "news" ? "news" : "blogs";

    let data;
    if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
      data = await Model.findById(idOrSlug);
    }
    if (!data) {
      data = await Model.findOne({ slug: idOrSlug });
    }

    if (!data) return res.status(404).send(`${type} Not Found`);

    const title = data.title;
    const description = data.content
      ? data.content
          .toString()
          .replace(/<[^>]*>?/gm, "")
          .substring(0, 160)
          .trim()
      : "";

    const image =
      data.image?.url || "https://www.advprince.com/default-preview.png";

    // রিডাইরেকশনের জন্য সুন্দর স্লাগ ইউআরএল
    const frontendUrl = `https://www.advprince.com/${folder}/${data.slug || data._id}`;

    // ফেসবুক বটের জন্য এপিআই লিঙ্ক (আইডি ভিত্তিক)
    const apiShareUrl = `https://www.advprince.com/api/share/${type}/${data._id}`;

    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
          <meta charset="UTF-8">
          <title>${title}</title>
          <meta property="og:title" content="${title}" />
          <meta property="og:description" content="${description}..." />
          <meta property="og:image" content="${image}" />
          <meta property="og:url" content="${apiShareUrl}" />
          <meta property="og:type" content="article" />
          <meta name="twitter:card" content="summary_large_image">
          <meta name="twitter:title" content="${title}">
          <meta name="twitter:image" content="${image}">
      </head>
      <body>
          <script>
              // ইউজারকে সরাসরি ফ্রন্টেন্ডের সুন্দর স্লাগ লিংকে পাঠিয়ে দিবে
              window.location.href = "${frontendUrl}";
          </script>
      </body>
      </html>
    `);
  } catch (error) {
    res.status(500).send("Server Error");
  }
});

module.exports = router;
