// ============================================================
// Admin-panel package version of src/app.js.
// Base: live clone + prerender route (prerender-fix package)
//       + contact route (react-redesign package).
// ⚠️ DIFF-CHECK against the live repo's src/app.js before replacing:
// if live has routes/settings not in the clone, merge them in —
// do not blindly overwrite.
// ============================================================
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

// Load Environment Variables
dotenv.config();

const PORT = process.env.PORT || 4000;
const app = express();

// Behind Render's proxy: trust one proxy hop so req.ip is the real
// client IP (visitor-counter dedupe + contact rate limit).
app.set("trust proxy", 1);

// MongoDB Connection
connectDB();

// CORS Configuration
const allowedOrigins = [
  process.env.PRODUCTION_FRONTEND_URL, // Render Dashboard এ এটি অবশ্যই সেট করবেন
  process.env.LOCAL_FRONTEND_URL || "http://localhost:5173",
  "https://advprince.com", // আপনার নতুন ডোমেইন
  "https://www.advprince.com", // www সহ ভার্সন
];

app.use(
  cors({
    origin: function (origin, callback) {
      // Postman বা Server-to-server রিকোয়েস্টে origin থাকে না
      if (!origin) return callback(null, true);

      if (
        allowedOrigins.indexOf(origin) !== -1 ||
        allowedOrigins.includes(origin)
      ) {
        callback(null, true);
      } else {
        console.log("Blocked by CORS from Origin:", origin);
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
  }),
);

// Middleware
app.use(express.json());

// ==========================================
// 🚀 UPTIMEROBOT PING ROUTE
// ==========================================
app.get("/api/ping", (req, res) => {
  res.status(200).send("সার্ভার জেগে আছে!");
});

// ==========================================
// 🛣️ ROUTES
// ==========================================

// ১. হোম রুট
app.get("/", (req, res) => {
  res.status(200).send("Shamiul Islam & Associates Server is Live!");
});

// Sitemap Generator
app.use("/", require("./controllers/siteMapGeneratorController"));

// ২. মেইন এপিআই রাউটগুলো
app.use("/api/blogs", require("./controllers/blogsController"));
app.use("/api/associates", require("./controllers/associatesController"));
app.use("/api", require("./controllers/socialShareController"));
// Crawler prerender (Googlebot/social bots get full HTML for blog/news)
app.use("/api", require("./controllers/prerenderController"));
// app.use("/api", require("./controllers/newsShareController"));
app.use("/api/stats", require("./controllers/siteStatController"));

// ✅ ৩. নিউজ রাউট (নতুন যুক্ত করা হলো)
// নোট: আগের স্টেপে আমরা ফাইলটি 'routes' ফোল্ডারে বানিয়েছিলাম
app.use("/api/news", require("./controllers/newsController"));

// Contact form: POST public; inbox endpoints admin-only (requireAdmin)
app.use("/api/contact", require("./controllers/contactController"));

// ==========================================
// 🛑 GLOBAL ERROR HANDLER
// ==========================================
app.use((err, req, res, next) => {
  console.error("Global Error:", err.message);

  // Clerk এর Unauthenticated এরর হ্যান্ডেল করা
  if (err.message === "Unauthenticated") {
    return res
      .status(401)
      .json({ message: "Unauthenticated: Please login again." });
  }

  res.status(500).json({ message: err.message || "Internal Server Error" });
});

// ==========================================
// 🎧 SERVER LISTENER
// ==========================================
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
