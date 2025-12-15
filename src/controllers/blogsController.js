const express = require("express")
const router = express.Router();
const Blog = require("../models/Blog");
const { ClerkExpressRequireAuth } = require("@clerk/clerk-sdk-node");
const requireAuth = ClerkExpressRequireAuth()

router.get("/", async(req, res) => {
    const blogs = await Blog.find()
    res.json(blogs)
})
router.get("/:id", async(req, res) => {
    const blog = await Blog.findById({_id:req.params.id})
    res.json(blog)
})
router.post("/create-blog",requireAuth, async(req, res) => {
    const blog = await Blog.create(req.body)
    res.json(blog)
})
router.put("/update-blog/:id",requireAuth, async(req, res) => {
    console.log("id for edit", req.params.id)
    const blog = await Blog.findByIdAndUpdate(req.params.id, req.body)
    res.json(blog)
})
router.delete("/delete-blog/:id",requireAuth, async(req, res) => {
    const blog = await Blog.findByIdAndDelete(req.params.id)
    res.json(blog)
})

module.exports = router