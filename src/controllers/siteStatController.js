const express = require("express");
const router = express.Router();
const SiteStat = require("../models/SiteStat");
const { createDedupe, visitorKey } = require("../utils/visitorDedupe");

// Visitor counter.
//
// OLD (abusable): GET /api/stats/visitors?increment=true incremented on
// every request — anyone could inflate the count with a refresh loop.
//
// NEW:
//   GET  /api/stats/visitors       -> { totalVisitors } (read-only;
//                                     ?increment is IGNORED for
//                                     back-compat with the old frontend)
//   POST /api/stats/visitors/view  -> { totalVisitors, counted }
//                                     increments at most once per
//                                     (IP + User-Agent) per 24h
//                                     (in-memory dedupe, see
//                                     utils/visitorDedupe).
//
// FRONTEND CHANGE NEEDED (TotalVisitors.tsx + dashboardV2/Dashboard.tsx):
// stop sending GET ?increment=...; instead, once per browser
// (localStorage "hasVisitedSite" flag, as today) call
// POST /api/stats/visitors/view and display its totalVisitors; otherwise
// GET /api/stats/visitors. The dashboard should only GET (viewing the
// admin panel is not a site visit).
const dedupe = createDedupe(); // 24h window

function clientIp(req) {
  return (
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.ip ||
    req.socket?.remoteAddress ||
    "unknown"
  );
}

async function getOrCreateStats() {
  let stats = await SiteStat.findOne();
  if (!stats) {
    stats = await SiteStat.create({ totalVisitors: 0 });
  }
  return stats;
}

router.get("/visitors", async (req, res) => {
  try {
    const stats = await getOrCreateStats();
    // NOTE: req.query.increment is deliberately ignored (see header).
    res.json({ totalVisitors: stats.totalVisitors });
  } catch (error) {
    res.status(500).json({ message: "Error fetching stats" });
  }
});

router.post("/visitors/view", async (req, res) => {
  try {
    const key = visitorKey(clientIp(req), req.headers["user-agent"]);
    if (!dedupe.shouldCount(key)) {
      const stats = await getOrCreateStats();
      return res.json({ totalVisitors: stats.totalVisitors, counted: false });
    }
    const stats = await SiteStat.findOneAndUpdate(
      {},
      { $inc: { totalVisitors: 1 } },
      { new: true, upsert: true },
    );
    return res.json({ totalVisitors: stats.totalVisitors, counted: true });
  } catch (error) {
    return res.status(500).json({ message: "Error updating stats" });
  }
});

module.exports = router;
