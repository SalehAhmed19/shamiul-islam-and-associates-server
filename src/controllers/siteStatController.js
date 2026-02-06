const express = require("express");
const router = express.Router();
const SiteStat = require("../models/SiteStat");

// ভিজিটর সংখ্যা পাওয়া এবং বাড়ানো
router.get("/visitors", async (req, res) => {
    try {
        let stats = await SiteStat.findOne();
        
        // যদি প্রথমবার হয় এবং কোনো ডাটা না থাকে, তবে নতুন তৈরি করো
        if (!stats) {
            stats = await SiteStat.create({ totalVisitors: 1 });
        }

        // ইউজার যদি 'increment=true' পাঠায়, তবেই সংখ্যা বাড়াবো
        if (req.query.increment === "true") {
            stats.totalVisitors += 1;
            await stats.save();
        }

        res.json({ totalVisitors: stats.totalVisitors });
    } catch (error) {
        res.status(500).json({ message: "Error fetching stats" });
    }
});

module.exports = router;