const mongoose = require("mongoose");

const newsSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      // required: false,
      // unique: true
    },

    title: {
      type: String,
      required: [true, "Please add a news headline"],
      trim: true,
    },

    // ✅ ১. নিউজের স্লাগ (ইউনিক ইউআরএল এর জন্য)
    slug: {
      type: String,
      unique: true,
      index: true,
    },

    // ❌ category: নিউজের জন্য ক্যাটাগরি ফিল্ড বাদ দেওয়া হয়েছে

    date: {
      type: String,
      required: true,
    },

    author: {
      type: String,
      required: true,
    },

    image: {
      url: {
        type: String,
        required: false,
      },
      public_id: {
        type: String,
        required: false,
      },
    },

    // ❌ relatedVideoLink: নিউজের জন্য ভিডিও লিংক বাদ দেওয়া হয়েছে

    content: {
      type: Object, // Tiptap editor এর HTML বা JSON রাখার জন্য
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// ✅ ২. বাংলা ও ইংরেজি টাইটেল থেকে স্লাগ বানানোর অটোমেটিক লজিক
newsSchema.pre("validate", function () {
  if (this.title) {
    let tempSlug = this.title.trim();

    // স্পেসকে হাইফেন (-) দিয়ে রিপ্লেস করা
    tempSlug = tempSlug.replace(/\s+/g, "-");

    // বাংলা ক্যারেক্টার (u0980-u09FF), ইংরেজি অক্ষর, নাম্বার এবং হাইফেন বাদে সব রিমুভ করা
    tempSlug = tempSlug.replace(/[^\w\u0980-\u09FF\-]+/g, "");

    // ডাবল হাইফেন থাকলে একটা হাইফেন করা
    tempSlug = tempSlug.replace(/\-\-+/g, "-");

    // শুরু বা শেষের হাইফেন মুছে স্লাগ সেট করা
    this.slug = tempSlug.replace(/^-+/, "").replace(/-+$/, "");
  }
});

module.exports = mongoose.model("News", newsSchema);
