

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

// Load Environment Variables
dotenv.config();

const app = express();

// MongoDB Connection
connectDB();

// CORS Configuration
const allowedOrigins = [
  process.env.PRODUCTION_FRONTEND_URL, // Render Dashboard এ এটি অবশ্যই সেট করবেন
  process.env.LOCAL_FRONTEND_URL || 'http://localhost:5173',
  "https://advprince.com",      // আপনার নতুন ডোমেইন
  "https://www.advprince.com"   // www সহ ভার্সন (নিরাপত্তার জন্য রাখা ভালো)
];

app.use(cors({
  origin: function (origin, callback) {
    // Postman বা Server-to-server রিকোয়েস্টে origin থাকে না
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log("Blocked by CORS from Origin:", origin); // এটি আপনাকে ডিব্যাগ করতে সাহায্য করবে
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  credentials: true
}));

// Middleware
// app.use(cors({ origin: '*' }));

app.use(express.json());

// Routes
// ১. হোম রুট একবারে রাখুন
app.get("/", (req, res) => {
    res.status(200).send("Shamiul Islam & Associates Server is Live!");
});


app.use("/", require("./controllers/siteMapGeneratorController"));
// ২. কন্ট্রোলারগুলো এখানে ইমপোর্ট করুন (async run ফাংশনের বাইরে রাখা ভালো)
app.use("/api/blogs", require("./controllers/blogsController"));
app.use("/api/associates", require("./controllers/associatesController"));
app.use("/api", require("./controllers/socialShareController"));
app.use("/api/stats", require("./controllers/siteStatController"));

// Start the server
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// // Vercel বা Serverless এর জন্য
// module.exports = app;