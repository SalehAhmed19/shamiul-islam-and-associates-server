const express = require("express")
const router = express.Router();
const Associate = require("../models/Associate");
const { ClerkExpressRequireAuth } = require("@clerk/clerk-sdk-node");
const requireAuth = ClerkExpressRequireAuth()
const cloudinary = require("../config/cloudinary");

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
router.delete("/delete-associate/:id", requireAuth, async (req, res) => {
    try {
        // ১. আগে ডাটাবেজ থেকে অ্যাসোসিয়েট খুঁজে বের করুন (ডিলিট করার আগে)
        const associate = await Associate.findById(req.params.id);

        if (!associate) {
            return res.status(404).send({ message: "Associate not found" });
        }

        // ২. চেক করুন ইমেজ এবং public_id আছে কিনা
        if (associate.image && associate.image.public_id) {
            // ৩. Cloudinary থেকে ইমেজ ডিলিট করুন
            await cloudinary.uploader.destroy(associate.image.public_id);
        }

        // ৪. এখন ডাটাবেজ থেকে ডকুমেন্টটি ডিলিট করুন
        await Associate.findByIdAndDelete(req.params.id);

        res.send({ message: "Associate and image deleted successfully", associate });

    } catch (error) {
        console.log(error);
        res.status(500).send({ message: error.message });
    }
});

module.exports = router