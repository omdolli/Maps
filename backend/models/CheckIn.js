const mongoose = require('mongoose');

const ALLOWED_EMOJIS = ['📍', '🍽️', '☕', '🎉', '😍', '⚠️', '💡', '🌧️', '🔥', '👋'];

const CheckInSchema = new mongoose.Schema({
  message: {
    type: String,
    required: true,
    maxlength: 280,
    trim: true
  },
  emoji: {
    type: String,
    required: true,
    enum: ALLOWED_EMOJIS,
    default: '📍'
  },
  photo: {
    type: String,
    default: ''
  },
  lat: {
    type: Number,
    required: true
  },
  lng: {
    type: Number,
    required: true
  },
  address: {
    type: String,
    default: ''
  },
  sessionId: {
    type: String,
    required: true
  },
  likes: {
    type: [String],
    default: []
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, { timestamps: true });

// TTL index — MongoDB auto-deletes documents after expiresAt
CheckInSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('CheckIn', CheckInSchema);
module.exports.ALLOWED_EMOJIS = ALLOWED_EMOJIS;
