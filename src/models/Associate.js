const mongoose = require("mongoose");

const AssociateSchema = new mongoose.Schema({
    name: { type: String, required: true },
    court: { type: String, required: true },
    position: { type: String, required: true },
    image: { type: String, required: true },
});

module.exports = mongoose.model("Associate", AssociateSchema);