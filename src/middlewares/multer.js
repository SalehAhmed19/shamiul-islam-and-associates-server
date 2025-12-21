// middleware/multer.js
const multer = require("multer");
const path = require("path");

// স্টোরেজ কনফিগারেশন (Temporary Storage)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/"); // এই ফোল্ডারটি আপনার প্রোজেক্টে থাকতে হবে বা অটো তৈরি হবে না
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname)); 
  },
});

// ফাইল ফিল্টার (শুধু ইমেজ অ্যালাউ করার জন্য)
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only images are allowed"), false);
  }
};

const upload = multer({ 
    storage: storage,
    fileFilter: fileFilter 
});

module.exports = upload;