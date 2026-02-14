// const express = require("express");
// const PORT = process.env.PORT || 4000;
// const cors = require("cors");
// const dotenv = require("dotenv");
// const connectDB = require("./config/db");

// // Load Environment Variables
// dotenv.config();

// const app = express();

// // MongoDB Connection
// connectDB();

// // CORS Configuration
// const allowedOrigins = [
//   process.env.PRODUCTION_FRONTEND_URL, // Render Dashboard এ এটি অবশ্যই সেট করবেন
//   process.env.LOCAL_FRONTEND_URL || "http://localhost:5173",
//   "https://advprince.com", // আপনার নতুন ডোমেইন
//   "https://www.advprince.com", // www সহ ভার্সন (নিরাপত্তার জন্য রাখা ভালো)
// ];

// app.use(
//   cors({
//     origin: function (origin, callback) {
//       // Postman বা Server-to-server রিকোয়েস্টে origin থাকে না
//       if (!origin) return callback(null, true);

//       if (
//         allowedOrigins.indexOf(origin) !== -1 ||
//         allowedOrigins.includes(origin)
//       ) {
//         callback(null, true);
//       } else {
//         console.log("Blocked by CORS from Origin:", origin); // এটি আপনাকে ডিব্যাগ করতে সাহায্য করবে
//         callback(new Error("Not allowed by CORS"));
//       }
//     },
//     methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
//     credentials: true,
//   }),
// );

// // Middleware
// // app.use(cors({ origin: '*' }));

// app.use(express.json());

// // Routes
// // ১. হোম রুট একবারে রাখুন
// app.get("/", (req, res) => {
//   res.status(200).send("Shamiul Islam & Associates Server is Live!");
// });

// app.use("/", require("./controllers/siteMapGeneratorController"));
// // ২. কন্ট্রোলারগুলো এখানে ইমপোর্ট করুন (async run ফাংশনের বাইরে রাখা ভালো)
// app.use("/api/blogs", require("./controllers/blogsController"));
// app.use("/api/associates", require("./controllers/associatesController"));
// app.use("/api", require("./controllers/socialShareController"));
// app.use("/api/stats", require("./controllers/siteStatController"));

// // ... আপনার সব রাউট (app.use('/api/...'))

// // 🛑 গ্লোবাল এরর হ্যান্ডলার (Clerk এবং অন্যান্য এরর JSON হিসেবে পাঠানোর জন্য)
// app.use((err, req, res, next) => {
//   console.error("Global Error:", err.message);

//   // Clerk এর Unauthenticated এরর হ্যান্ডেল করা
//   if (err.message === "Unauthenticated") {
//     return res
//       .status(401)
//       .json({ message: "Unauthenticated: Please login again." });
//   }

//   res.status(500).json({ message: err.message || "Internal Server Error" });
// });

// // ... আপনার সব রাউট (app.use('/api/...'))

// // 🛑 গ্লোবাল এরর হ্যান্ডলার (Clerk এবং অন্যান্য এরর JSON হিসেবে পাঠানোর জন্য)
// app.use((err, req, res, next) => {
//   console.error("Global Error:", err.message);

//   // Clerk এর Unauthenticated এরর হ্যান্ডেল করা
//   if (err.message === "Unauthenticated") {
//     return res
//       .status(401)
//       .json({ message: "Unauthenticated: Please login again." });
//   }

//   res.status(500).json({ message: err.message || "Internal Server Error" });
// });

// // ... আপনার সব রাউট (app.use('/api/...'))

// // 🛑 গ্লোবাল এরর হ্যান্ডলার (Clerk এবং অন্যান্য এরর JSON হিসেবে পাঠানোর জন্য)
// app.use((err, req, res, next) => {
//   console.error("Global Error:", err.message);

//   // Clerk এর Unauthenticated এরর হ্যান্ডেল করা
//   if (err.message === "Unauthenticated") {
//     return res
//       .status(401)
//       .json({ message: "Unauthenticated: Please login again." });
//   }

//   res.status(500).json({ message: err.message || "Internal Server Error" });
// });

// // ... আপনার সব রাউট (app.use('/api/...'))

// // 🛑 গ্লোবাল এরর হ্যান্ডলার (Clerk এবং অন্যান্য এরর JSON হিসেবে পাঠানোর জন্য)
// app.use((err, req, res, next) => {
//   console.error("Global Error:", err.message);

//   // Clerk এর Unauthenticated এরর হ্যান্ডেল করা
//   if (err.message === "Unauthenticated") {
//     return res
//       .status(401)
//       .json({ message: "Unauthenticated: Please login again." });
//   }

//   res.status(500).json({ message: err.message || "Internal Server Error" });
// });

// // app.listen(...)

// app.listen(PORT, () => {
//   console.log(`Server is running on port ${PORT}`);
// });

// // // Vercel বা Serverless এর জন্য
// // module.exports = app;

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

// Load Environment Variables
dotenv.config();

const PORT = process.env.PORT || 4000;
const app = express();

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
// 🚀 UPTIMEROBOT PING ROUTE (এখানে যোগ করা হলো)
// ==========================================
app.get("/api/ping", (req, res) => {
  res.status(200).send("সার্ভার জেগে আছে!");
});

// Routes
// ১. হোম রুট
app.get("/", (req, res) => {
  res.status(200).send("Shamiul Islam & Associates Server is Live!");
});

app.use("/", require("./controllers/siteMapGeneratorController"));
// ২. কন্ট্রোলারগুলো
app.use("/api/blogs", require("./controllers/blogsController"));
app.use("/api/associates", require("./controllers/associatesController"));
app.use("/api", require("./controllers/socialShareController"));
app.use("/api/stats", require("./controllers/siteStatController"));

// 🛑 গ্লোবাল এরর হ্যান্ডলার (Clerk এবং অন্যান্য এরর) - শুধু একবার রাখলেই হবে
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

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
