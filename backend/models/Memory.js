const mongoose = require('mongoose');

const MemorySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  note: {
    type: String,
    default: "",
  },
  date: {
    type: Date,
    default: Date.now,
  },
  moodLabel: {
    type: String,
    enum: ["Adventurous", "Happy", "Nostalgic", "Peaceful", "Romantic", "Sad", "Excited"],
    default: "Happy",
  },
  memoryType: {
    type: String,
    enum: ["First Visit", "Lived Here", "Traveled Here", "Want to Go", "Milestone"],
    required: true,
  },
  photo: {
    type: String, // base64
  },
  lat: {
    type: Number,
    required: true,
  },
  lng: {
    type: Number,
    required: true,
  },
  address: {
    type: String,
  },
  sessionId: {
    type: String,
    required: true,
  }
}, { timestamps: true });

module.exports = mongoose.model('Memory', MemorySchema);
