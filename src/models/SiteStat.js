const mongoose = require("mongoose");

const siteStatSchema = new mongoose.Schema({
  totalVisitors: {
    type: Number,
    default: 0
  }
});

module.exports = mongoose.model("SiteStat", siteStatSchema);