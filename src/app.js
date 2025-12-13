const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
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

// test
app.get("/", async(req, res)=>{
    res.send("Hello from the server!")
})

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});