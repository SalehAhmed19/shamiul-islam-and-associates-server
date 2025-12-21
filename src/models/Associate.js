const mongoose = require("mongoose");

const AssociateSchema = new mongoose.Schema({
    name: { type: String, required: true },
    court: { type: String, required: true },
    position: { type: String, required: true },
    image: {
      url: {
        type: String,
        required: false
      },
      public_id: {
        type: String,
        required: false
      }
    },
});

module.exports = mongoose.model("Associate", AssociateSchema);