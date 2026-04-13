const mongoose = require('mongoose');

const PlaceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  address: {
    type: String,
  },
  lat: {
    type: Number,
    required: true,
  },
  lng: {
    type: Number,
    required: true,
  },
  category: {
    type: String,
    enum: ['Home', 'Work', 'Food', 'Hotel', 'Other'],
    default: 'Other',
  },
  osm_id: {
    type: Number,
  },
  osm_type: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Place', PlaceSchema);
