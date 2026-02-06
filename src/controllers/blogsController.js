// const express = require("express")
// const router = express.Router();
// const Blog = require("../models/Blog");
// const { ClerkExpressRequireAuth } = require("@clerk/clerk-sdk-node");
// const requireAuth = ClerkExpressRequireAuth()
// const cloudinary = require("../config/cloudinary");

// router.get("/", async(req, res) => {
//     const blogs = await Blog.find()
//     res.send(blogs)
// })
// router.get("/:id", async(req, res) => {
//     const blog = await Blog.findById({_id:req.params.id})
//     res.send(blog)
// })
// router.post("/create-blog",requireAuth, async(req, res) => {
//     const blog = await Blog.create(req.body)
//     res.send(blog)
// })
// router.put("/update-blog/:id",requireAuth, async(req, res) => {
//     console.log("id for edit", req.params.id)
//     const blog = await Blog.findByIdAndUpdate(req.params.id, req.body)
//     res.send(blog)
// })
// router.delete("/delete-blog/:id", requireAuth, async (req, res) => {
//     try {
//         const blog = await Blog.findById(req.params.id);

//         if (!blog) {
//             return res.status(404).json({ message: "Blog not found" });
//         }

//         if (blog.image && blog.image.public_id) {
//             await cloudinary.uploader.destroy(blog.image.public_id);
//         }

//         await Blog.findByIdAndDelete(req.params.id);

//         res.status(200).json({ message: "Blog and image deleted successfully", id: req.params.id });

//     } catch (error) {
//         console.log(error);
//         res.status(500).json({ message: "Error deleting blog" });
//     }
// });

// module.exports = router
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose"); // আইডি চেক করার জন্য লাগবে
const Blog = require("../models/Blog");
const { ClerkExpressRequireAuth } = require("@clerk/clerk-sdk-node");
const requireAuth = ClerkExpressRequireAuth();
const cloudinary = require("../config/cloudinary");

// ১. সব ব্লগ পাওয়ার জন্য
router.get("/", async (req, res) => {
    try {
        // নতুন ব্লগ আগে দেখানোর জন্য sort({ createdAt: -1 }) দেওয়া ভালো
        const blogs = await Blog.find().sort({ createdAt: -1 });
        res.send(blogs);
    } catch (error) {
        res.status(500).json({ message: "Error fetching blogs" });
    }
});

// ✅ ২. নির্দিষ্ট ব্লগ পাওয়ার জন্য (ID অথবা Slug দিয়ে)
router.get("/:idOrSlug", async (req, res) => {
    try {
        const param = req.params.idOrSlug;
        let blog;

        // চেক করছি এটা কি ভ্যালিড MongoDB ID?
        if (mongoose.Types.ObjectId.isValid(param)) {
            // যদি আইডি হয়, তাহলে আইডি দিয়ে খুঁজবে
            blog = await Blog.findById(param);
        } else {
            // যদি আইডি না হয়, তার মানে এটা স্লাগ
            // বাংলা স্লাগ ডিকোড করার জন্য decodeURIComponent ব্যবহার করছি
            const slug = decodeURIComponent(param);
            blog = await Blog.findOne({ slug: slug });
        }

        if (!blog) {
            return res.status(404).json({ message: "Blog not found" });
        }

        res.send(blog);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Server Error" });
    }
});

// ৩. ব্লগ তৈরি (Slug অটোমেটিক তৈরি হবে Model এর কারণে)
router.post("/create-blog", requireAuth, async (req, res) => {
    try {
        const blog = await Blog.create(req.body);
        res.send(blog);
    } catch (error) {
        // যদি ডুপ্লিকেট টাইটেল/স্লাগ থাকে
        if (error.code === 11000) {
            return res.status(400).json({ message: "Title already exists. Please choose a different title." });
        }
        res.status(500).json({ message: error.message });
    }
});

// ৪. ব্লগ আপডেট
// router.put("/update-blog/:id", requireAuth, async (req, res) => {
//     try {
//         // নোট: findByIdAndUpdate সাধারণ 'pre-save' হুক বাইপাস করে।
//         // তাই টাইটেল এডিট করলে স্লাগ আপডেট নাও হতে পারে।
//         // স্লাগ আপডেট করতে চাইলে { new: true } এর সাথে ম্যানুয়াল লজিক লাগে।
//         // তবে SEO এর জন্য স্লাগ পরিবর্তন না করাই ভালো।
        
//         const blog = await Blog.findByIdAndUpdate(req.params.id, req.body, { 
//             new: true, // আপডেটেড ডাটা রিটার্ন করবে
//             runValidators: true 
//         });
//         res.send(blog);
//     } catch (error) {
//         res.status(500).json({ message: "Error updating blog" });
//     }
// });
// routes/blogRoutes.js

router.put("/update-blog/:id", requireAuth, async (req, res) => {
    try {
        // ১. যদি ফ্রন্টএন্ড থেকে slug আসে এবং সেটা null বা ফাঁকা হয়, তবে সেটা ডিলিট করে দাও
        if (req.body.slug === null || req.body.slug === "") {
            delete req.body.slug;
        }

        // ২. এখন আপডেট করো
        const blog = await Blog.findByIdAndUpdate(req.params.id, req.body, { 
            new: true, 
            runValidators: true 
        });
        
        res.send(blog);
    } catch (error) {
        // ডুপ্লিকেট এরর হ্যান্ডেলিং
        if (error.code === 11000) {
            return res.status(400).json({ message: "Slug or Title already exists." });
        }
        console.log(error);
        res.status(500).json({ message: "Error updating blog" });
    }
});

// ৫. ব্লগ ডিলিট
router.delete("/delete-blog/:id", requireAuth, async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);

        if (!blog) {
            return res.status(404).json({ message: "Blog not found" });
        }

        // ছবি ডিলিট করা হচ্ছে
        if (blog.image && blog.image.public_id) {
            await cloudinary.uploader.destroy(blog.image.public_id);
        }

        await Blog.findByIdAndDelete(req.params.id);

        res.status(200).json({ message: "Blog and image deleted successfully", id: req.params.id });

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Error deleting blog" });
    }
});

// routes/blogRoutes.js

// router.get("/utils/migrate-slugs-fix", async (req, res) => {
//     try {
//         // ১. যেসব ব্লগের স্লাগ নেই, তাদের খুঁজে বের করি
//         const blogs = await Blog.find({ slug: { $exists: false } });

//         let count = 0;
//         let errors = [];

//         for (const blog of blogs) {
//             if (blog.title) {
//                 // ২. ম্যানুয়াল স্লাগ জেনারেশন লজিক
//                 let tempSlug = blog.title.trim();
                
//                 // বাংলা ও ইংরেজি মিক্সড লজিক
//                 tempSlug = tempSlug.replace(/\s+/g, '-');
//                 tempSlug = tempSlug.replace(/[^\w\u0980-\u09FF\-]+/g, '');
//                 tempSlug = tempSlug.replace(/\-\-+/g, '-');
//                 tempSlug = tempSlug.replace(/^-+/, '').replace(/-+$/, '');

//                 try {
//                     // ✅ save() বাদ দিয়ে updateOne ব্যবহার করছি
//                     // এটি কোনো 'pre' হুক কল করবে না, তাই 'next is not a function' এরর আসবে না
//                     await Blog.updateOne(
//                         { _id: blog._id },
//                         { $set: { slug: tempSlug } }
//                     );
//                     count++;
//                 } catch (err) {
//                     console.log(err);
//                     errors.push({ id: blog._id, error: err.message });
//                 }
//             }
//         }

//         res.json({ 
//             message: `Migration Complete! ${count} blogs updated successfully.`, 
//             errors: errors 
//         });

//     } catch (error) {
//         res.status(500).json({ error: error.message });
//     }
// });

module.exports = router;