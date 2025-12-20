const express = require("express")
const router = express.Router();
const Associate = require("../models/Associate");
const { ClerkExpressRequireAuth } = require("@clerk/clerk-sdk-node");
const requireAuth = ClerkExpressRequireAuth()

router.get("/", async(req, res) => {
    const associates = await Associate.find()
    res.send(associates)
})
router.get("/:id", async(req, res) => {
    const associate = await Associate.findById({_id:req.params.id})
    res.send(associate)
})
router.post("/create-associate",requireAuth, async(req, res) => {
    const associate = await Associate.create(req.body)
    res.send(associate)
})
router.put("/update-associate/:id",requireAuth, async(req, res) => {
    console.log("id for edit", req.params.id)
    const associate = await Associate.findByIdAndUpdate(req.params.id, req.body)
    res.send(associate)
})
router.delete("/delete-associate/:id",requireAuth, async(req, res) => {
    const associate = await Associate.findByIdAndDelete(req.params.id)
    res.send(associate)
})

module.exports = router