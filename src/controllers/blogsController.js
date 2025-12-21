const express = require("express")
const router = express.Router();
const Blog = require("../models/Blog");
const { ClerkExpressRequireAuth } = require("@clerk/clerk-sdk-node");
const requireAuth = ClerkExpressRequireAuth()
const cloudinary = require("../config/cloudinary");

router.get("/", async(req, res) => {
    const blogs = await Blog.find()
    res.send(blogs)
})
router.get("/:id", async(req, res) => {
    const blog = await Blog.findById({_id:req.params.id})
    res.send(blog)
})
router.post("/create-blog",requireAuth, async(req, res) => {
    const blog = await Blog.create(req.body)
    res.send(blog)
})
router.put("/update-blog/:id",requireAuth, async(req, res) => {
    console.log("id for edit", req.params.id)
    const blog = await Blog.findByIdAndUpdate(req.params.id, req.body)
    res.send(blog)
})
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

module.exports = router