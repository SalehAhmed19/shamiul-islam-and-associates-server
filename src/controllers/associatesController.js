const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Associate = require("../models/Associate");
const { requireAdmin } = require("../middlewares/requireAdmin");
const cloudinary = require("../config/cloudinary");

// Fields the admin editor may set; _id/timestamps never come from the body.
const EDITABLE_FIELDS = ["name", "court", "position", "image"];

function pickEditable(body) {
  const picked = {};
  for (const field of EDITABLE_FIELDS) {
    if (body && body[field] !== undefined) picked[field] = body[field];
  }
  return picked;
}

// Public reads.
router.get("/", async (req, res) => {
  try {
    const associates = await Associate.find();
    res.send(associates);
  } catch (error) {
    res.status(500).json({ message: "Error fetching associates" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Associate not found" });
    }
    const associate = await Associate.findById(req.params.id);
    if (!associate) {
      return res.status(404).json({ message: "Associate not found" });
    }
    res.send(associate);
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

// Admin writes (signed-in AND role=admin; was any signed-in user).
router.post("/create-associate", requireAdmin, async (req, res) => {
  try {
    const associate = await Associate.create(pickEditable(req.body));
    res.send(associate);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
});

router.put("/update-associate/:id", requireAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Associate not found" });
    }
    // { new: true }: return the UPDATED document (the old code returned
    // the pre-update one).
    const associate = await Associate.findByIdAndUpdate(
      req.params.id,
      pickEditable(req.body),
      { new: true, runValidators: true },
    );
    if (!associate) {
      return res.status(404).json({ message: "Associate not found" });
    }
    res.send(associate);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
});

router.delete("/delete-associate/:id", requireAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).send({ message: "Associate not found" });
    }
    const associate = await Associate.findById(req.params.id);
    if (!associate) {
      return res.status(404).send({ message: "Associate not found" });
    }

    if (associate.image && associate.image.public_id) {
      try {
        await cloudinary.uploader.destroy(associate.image.public_id);
      } catch (err) {
        // A Cloudinary hiccup must not block deleting the record.
        console.error("Cloudinary destroy failed:", err.message);
      }
    }

    await Associate.findByIdAndDelete(req.params.id);
    res.send({ message: "Associate and image deleted successfully", associate });
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: error.message });
  }
});

module.exports = router;
