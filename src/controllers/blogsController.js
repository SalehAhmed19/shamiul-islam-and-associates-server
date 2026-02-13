const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Blog = require("../models/Blog");
const { ClerkExpressRequireAuth } = require("@clerk/clerk-sdk-node");
const requireAuth = ClerkExpressRequireAuth();
const cloudinary = require("../config/cloudinary");

// =========================================================
// ⚠️ SPECIAL ROUTES (MUST BE AT THE TOP)
// এগুলো সবার উপরে থাকতে হবে, নাহলে নিচের ডায়নামিক রাউট সব আটকে দেবে
// =========================================================

// ১. মাইগ্রেশন রাউট (Slug Fixer)
router.get("/utils/migrate-slugs-fix", async (req, res) => {
    try {
        // যাদের স্লাগ নেই তাদের খুঁজছি
        const blogs = await Blog.find({ slug: { $exists: false } });

        let count = 0;
        let errors = [];

        for (const blog of blogs) {
            if (blog.title) {
                // স্লাগ জেনারেট লজিক
                let tempSlug = blog.title.trim()
                    .replace(/\s+/g, '-')
                    .replace(/[^\w\u0980-\u09FF\-]+/g, '')
                    .replace(/\-\-+/g, '-')
                    .replace(/^-+/, '').replace(/-+$/, '');

                try {
                    // updateOne ব্যবহার করছি (Validation Bypass করার জন্য)
                    await Blog.updateOne(
                        { _id: blog._id },
                        { $set: { slug: tempSlug } }
                    );
                    count++;
                } catch (err) {
                    console.log(err);
                    errors.push({ id: blog._id, error: err.message });
                }
            }
        }

        res.json({ 
            message: `Migration Complete! ${count} blogs updated successfully.`, 
            errors: errors 
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// =========================================================
// 🌍 PUBLIC ROUTES
// =========================================================

// ২. সব ব্লগ পাওয়া (All Blogs)
router.get("/", async (req, res) => {
    try {
        const blogs = await Blog.find().sort({ createdAt: -1 });
        res.send(blogs);
    } catch (error) {
        res.status(500).json({ message: "Error fetching blogs" });
    }
});


// =========================================================
// 🔒 PROTECTED ROUTES (Require Auth)
// =========================================================

// ৩. ব্লগ তৈরি (Create)
// router.post("/create-blog", requireAuth, async (req, res) => {
//     try {
//         const blog = await Blog.create(req.body);
//         res.send(blog);
//     } catch (error) {
//         if (error.code === 11000) {
//             return res.status(400).json({ message: "Title already exists. Please choose a different title." });
//         }
//         res.status(500).json({ message: error.message });
//     }
// });

router.post("/create-blog", requireAuth, async (req, res) => {
    try {
        const blog = await Blog.create(req.body);
        res.send(blog);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: "Title already exists." });
        }
        
        // 🔴 এই লাইনটি যোগ করুন 🔴
        console.error("💥 CREATE BLOG ERROR TRACE:", error);
        
        res.status(500).json({ message: error.message });
    }
});

// ৪. ব্লগ আপডেট (Update)
router.put("/update-blog/:id", requireAuth, async (req, res) => {
    try {
        // ফ্রন্টএন্ড থেকে নাল স্লাগ আসলে রিমুভ করা
        if (req.body.slug === null || req.body.slug === "") {
            delete req.body.slug;
        }

        const blog = await Blog.findByIdAndUpdate(req.params.id, req.body, { 
            new: true, 
            runValidators: true 
        });
        
        res.send(blog);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: "Slug or Title already exists." });
        }
        console.log(error);
        res.status(500).json({ message: "Error updating blog" });
    }
});

// ৫. ব্লগ ডিলিট (Delete)
router.delete("/delete-blog/:id", requireAuth, async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);

        if (!blog) {
            return res.status(404).json({ message: "Blog not found" });
        }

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


// =========================================================
// ⚠️ DYNAMIC ROUTES (MUST BE AT THE VERY BOTTOM)
// সবার শেষে থাকবে, কারণ এটি যেকোনো কিছুকেই ID বা Slug মনে করে
// =========================================================

// ৬. নির্দিষ্ট ব্লগ পাওয়া (Single Blog by ID or Slug)
router.get("/:idOrSlug", async (req, res) => {
    try {
        const param = req.params.idOrSlug;
        let blog;

        if (mongoose.Types.ObjectId.isValid(param)) {
            blog = await Blog.findById(param);
        } else {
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

module.exports = router;