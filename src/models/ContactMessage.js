const mongoose = require("mongoose");

// Contact form submissions from the website (POST /api/contact).
// `service` is optional extra (the form's "Area of practice" select);
// the required core fields are name / phone / email / subject / message.
const contactMessageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please add your name"],
      trim: true,
      maxlength: [100, "Name is too long"],
    },
    phone: {
      type: String,
      required: [true, "Please add your phone number"],
      trim: true,
      maxlength: [25, "Phone number is too long"],
    },
    email: {
      type: String,
      required: [true, "Please add your email"],
      trim: true,
      lowercase: true,
      maxlength: [150, "Email is too long"],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please add a valid email"],
    },
    service: {
      type: String,
      required: false,
      trim: true,
      maxlength: [80, "Service is too long"],
      default: "",
    },
    subject: {
      type: String,
      required: [true, "Please add a subject"],
      trim: true,
      maxlength: [200, "Subject is too long"],
    },
    message: {
      type: String,
      required: [true, "Please add a message"],
      trim: true,
      maxlength: [5000, "Message is too long"],
    },
    status: {
      type: String,
      enum: ["new", "read", "replied", "archived"],
      default: "new",
      index: true,
    },
    // Whether the notification email actually went out (save never depends on it).
    emailNotified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("ContactMessage", contactMessageSchema);
