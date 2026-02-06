// const mongoose = require('mongoose');

// const blogSchema = new mongoose.Schema(
//   {
   
//     id: { 
//       type: Number, // changed to Number to match your data (id: 1, id: 2)
//       // required: true, 
//       // unique: true 
//     },

//     title: {
//       type: String,
//       required: [true, 'Please add a title'],
//       trim: true
//     },

//     category: {
//       type: String,
//       required: true,
//       index: true
//     },

//     date: {
//       type: String,
//       required: true
//     },

//     author: {
//       type: String,
//       required: true
//     },

//     image: {
//       url: {
//         type: String,
//         required: false
//       },
//       public_id: {
//         type: String,
//         required: false
//       }
//     },

//     relatedVideoLink: {
//       type: String,
//       required: false,
//       maxLength: 300
//     },

//     content: {
//       type: Object, // Stores Tiptap JSON
//       required: true
//     }
//   },
//   {
//     timestamps: true
//   }
// );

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
blogSchema.pre('validate', function(next) {
  
  // যদি টাইটেল থাকে এবং স্লাগ না থাকে (বা টাইটেল চেঞ্জ হয়)
  if (this.title) {
    let tempSlug = this.title.trim();

    // ক. সব স্পেসকে হাইফেন (-) দিয়ে রিপ্লেস করবে
    tempSlug = tempSlug.replace(/\s+/g, '-');

    // খ. বাংলা অক্ষর, ইংরেজি অক্ষর, সংখ্যা এবং হাইফেন বাদে বাকি সব বিশেষ চিহ্ন (যেমন ?, !, :) মুছে ফেলবে
    // \u0980-\u09FF হলো বাংলা অক্ষরের ইউনিকোড রেঞ্জ
    tempSlug = tempSlug.replace(/[^\w\u0980-\u09FF\-]+/g, '');

    // গ. একাধিক হাইফেন থাকলে একটা বানাবে (যেমন: আইন--আদালত -> আইন-আদালত)
    tempSlug = tempSlug.replace(/\-\-+/g, '-');

    // ঘ. শুরু বা শেষের হাইফেন মুছে ফেলবে
    this.slug = tempSlug.replace(/^-+/, '').replace(/-+$/, '');
  }

  next();
});

module.exports = mongoose.model('Blog', blogSchema);