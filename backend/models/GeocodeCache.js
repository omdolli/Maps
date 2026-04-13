const mongoose = require('mongoose');

const GeocodeCacheSchema = new mongoose.Schema({
  query: {
    type: String,
    required: true,
    unique: true,
  },
  results: {
    type: Array,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: { expires: '7d' }, // 7 days TTL index
  },
});

module.exports = mongoose.model('GeocodeCache', GeocodeCacheSchema);
