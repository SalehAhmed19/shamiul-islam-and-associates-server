const express = require("express")
const router = express.Router();
const Blog = require("../models/Blog")

router.get("/", async(req, res) => {
    const blogs = await Blog.find()
    res.json(blogs)
})
router.get("/:id", async(req, res) => {
    console.log("HHI", req.params.id)
    const blog = await Blog.findById({_id:req.params.id})
    res.json(blog)
})

module.exports = router