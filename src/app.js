// const express = require("express");
// const cors = require("cors");
// const dotenv = require("dotenv");
// const mongoose = require("mongoose");
// const connectDB = require("./config/db");
// const Blog = require("./models/Blog");
// const app = express();
// dotenv.config();

// const allowedOrigins = [
//   process.env.PRODUCTION_FRONTEND_URL, // Your production frontend
//   process.env.LOCAL_FRONTEND_URL || 'http://localhost:5173',                         // Your local dev (Vite default)                         // Your local dev (CRA default)
// ];

// // Middleware
// app.use(cors({
//   origin: function (origin, callback) {
//     // Allow requests with no origin (like mobile apps or curl requests)
//     if (!origin) return callback(null, true);
    
//     if (allowedOrigins.indexOf(origin) !== -1) {
//       callback(null, true);
//     } else {
//       callback(new Error('Not allowed by CORS'));
//     }
//   },
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
//   credentials: true // Allow cookies/authorization headers if needed
// }));
// app.use(express.json());

// // MongoDB Connection
// connectDB();

// // Routes
// app.get("/", (req, res) => {
//     res.send("Hello from the server!");
// });

// // Start the server
// const PORT = process.env.PORT || 4000;

// async function run() {
//   try {
//     // 
//     // get blogs
//     app.use("/api/blogs", require("./controllers/blogsController"));
    
//     // get associates
//     app.use("/api/associates", require("./controllers/associatesController"));
    
//   } finally {
//     // Ensures that the client will close when you finish/error
//     // await client.close();
//   }
// }
// run().catch(console.dir);

// // test
// app.get("/", async(req, res)=>{
//     res.send("Hello from the server!")
// })


// app.listen(PORT, () => {
//     console.log(`Server is running on port ${PORT}`);
// });

// // // Vercel-এর জন্য এই লাইনটি খুবই গুরুত্বপূর্ণ
// // module.exports = app;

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
];

// app.use(cors({
//   origin: function (origin, callback) {
//     // Postman বা Server-to-server রিকোয়েস্টে origin থাকে না
//     if (!origin) return callback(null, true);
    
//     if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes(origin)) {
//       callback(null, true);
//     } else {
//       console.log("Blocked by CORS from Origin:", origin); // এটি আপনাকে ডিব্যাগ করতে সাহায্য করবে
//       callback(new Error('Not allowed by CORS'));
//     }
//   },
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
//   credentials: true
// }));

// Middleware
app.use(cors({ origin: '*' }));

app.use(express.json());

// Routes
// ১. হোম রুট একবারে রাখুন
app.get("/", (req, res) => {
    res.status(200).send("Shamiul Islam & Associates Server is Live!");
});

// ২. কন্ট্রোলারগুলো এখানে ইমপোর্ট করুন (async run ফাংশনের বাইরে রাখা ভালো)
app.use("/api/blogs", require("./controllers/blogsController"));
app.use("/api/associates", require("./controllers/associatesController"));

// Start the server
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// // Vercel বা Serverless এর জন্য
// module.exports = app;