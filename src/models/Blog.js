

// module.exports = mongoose.model('Blog', blogSchema);
const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema(
  {
    id: { 
      type: Number, 
      // required: true, 
      // unique: true 
    },

    title: {
      type: String,
      required: [true, 'Please add a title'],
      trim: true
    },

    // ✅ ১. নতুন স্লাগ ফিল্ড যুক্ত করা হলো
    slug: {
      type: String,
      unique: true, // এটি অবশ্যই ইউনিক হতে হবে
      index: true   // দ্রুত সার্চের জন্য
    },

    category: {
      type: String,
      required: true,
      index: true
    },

    date: {
      type: String,
      required: true
    },

    author: {
      type: String,
      required: true
    },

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

    relatedVideoLink: {
      type: String,
      required: false,
      maxLength: 300
    },

    content: {
      type: Object, 
      required: true
    }
  },
  {
    timestamps: true
  }
);

// ✅ ২. বাংলা ও ইংরেজি টাইটেল থেকে স্লাগ বানানোর অটোমেটিক লজিক
// ডাটাবেজে সেভ হওয়ার ঠিক আগে এই ফাংশনটি কাজ করবে
blogSchema.pre('validate', function() { 
  
  if (this.title) {
    let tempSlug = this.title.trim();

    tempSlug = tempSlug.replace(/\s+/g, '-');
    tempSlug = tempSlug.replace(/[^\w\u0980-\u09FF\-]+/g, '');
    tempSlug = tempSlug.replace(/\-\-+/g, '-');
    
    this.slug = tempSlug.replace(/^-+/, '').replace(/-+$/, '');
  }

  // next(); <-- এই লাইনটিও ডিলিট করে দিন। এর কোনো দরকার নেই।
});

module.exports = mongoose.model('Blog', blogSchema);