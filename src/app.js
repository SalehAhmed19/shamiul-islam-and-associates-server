const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Blog = require("./models/Blog");
const app = express();
dotenv.config();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
connectDB();

// Routes
app.get("/", (req, res) => {
    res.send("Hello from the server!");
});

// Start the server
const PORT = process.env.PORT || 4000;

async function run() {
  try {
    // 
    // get blogs
    app.use("/api/blogs", require("./controllers/blogsController"));
    
    // get associates
    app.use("/api/associates", require("./controllers/associatesController"));

    // delete images
    app.use("/api/images", require("./controllers/imageController"));
    
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

// test
app.get("/", async(req, res)=>{
    res.send("Hello from the server!")
})


app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// // Vercel-এর জন্য এই লাইনটি খুবই গুরুত্বপূর্ণ
// module.exports = app;