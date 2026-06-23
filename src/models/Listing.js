const mongoose = require('mongoose');

const ListingSchema = new mongoose.Schema({
  images: {
    type: [String],
    required: true,
    validate: [arrayLimit, '{PATH} must be between 1 and 5 photos']
  },
  title: {
    type: String,
    required: true,
    maxlength: 70,
    trim: true
  },
  description: {
    type: String,
    required: true,
    maxlength: 1000,
    trim: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  brand: {
    type: String,
    trim: true,
    default: ''
  },
  model: {
    type: String,
    trim: true,
    default: ''
  },
  condition: {
    type: String,
    required: true,
    enum: ['New', 'Like New', 'Good', 'Fair', 'Poor'],
    default: 'Good'
  },
  color: {
    type: String,
    trim: true,
    default: ''
  },
  price: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  attributes: {
    type: [String],
    default: []
  },
  tags: {
    type: [String],
    default: []
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

function arrayLimit(val) {
  return val.length >= 1 && val.length <= 5;
}

module.exports = mongoose.model('Listing', ListingSchema);
