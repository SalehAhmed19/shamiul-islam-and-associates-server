const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
// const Blog = require("./models/Blog"); // এই ফাইলে এটি ব্যবহার হচ্ছে না, তাই কমেন্ট করা হলো
const app = express();
dotenv.config();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
// সার্ভারলেস এনভায়রনমেন্টে কানেকশন হ্যান্ডেল করার জন্য এটি গ্লোবালি কল করা ভালো
connectDB();

// Routes definition (সরাসরি কল করতে হবে, কোনো ফাংশনের ভেতরে নয়)
app.use("/api/blogs", require("./controllers/blogsController"));

// Root Route
app.get("/", (req, res) => {
    res.send("Hello from the server! Deployed on Vercel.");
});

// Start the server (Local Development এর জন্য)
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// Vercel-এর জন্য export (অত্যন্ত জরুরি)
module.exports = app;