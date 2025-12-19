const express = require("express");
const router = express.Router();
const cloudinary = require('cloudinary').v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

router.delete('/delete-image', async (req, res) => {
  const { publicId } = req.body;
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    res.json({ message: "Deleted successfully", result });
  } catch (error) {
    res.status(500).json({ error: "Deletion failed" });
  }
});

export default router;