const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema(
  {
   
    id: { 
      type: Number, // changed to Number to match your data (id: 1, id: 2)
      // required: true, 
      // unique: true 
    },

    title: {
      type: String,
      required: [true, 'Please add a title'],
      trim: true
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
      type: Object, // Stores Tiptap JSON
      required: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Blog', blogSchema);