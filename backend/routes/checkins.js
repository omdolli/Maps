const express = require('express');
const router = express.Router();
const CheckIn = require('../models/CheckIn');

const ALLOWED_EMOJIS = ['📍', '🍽️', '☕', '🎉', '😍', '⚠️', '💡', '🌧️', '🔥', '👋'];
const MAX_RADIUS = 30000;
const DEFAULT_RADIUS = 10000;
const PHOTO_MAX_CHARS = 2.8 * 1024 * 1024; // ~2MB base64

// GET /api/checkins?lat=&lng=&radius=&sessionId=
router.get('/', async (req, res) => {
  try {
    const { lat, lng, sessionId } = req.query;
    const radius = Math.min(parseFloat(req.query.radius) || DEFAULT_RADIUS, MAX_RADIUS);

    if (!lat || !lng) {
      return res.status(400).json({ message: 'lat and lng are required.' });
    }

    const latF = parseFloat(lat);
    const lngF = parseFloat(lng);

    // Bounding box filter (approximate, ~1 degree lat ≈ 111km)
    const latDelta = radius / 111000;
    const lngDelta = radius / (111000 * Math.cos(latF * Math.PI / 180));

    const checkIns = await CheckIn.find({
      lat: { $gte: latF - latDelta, $lte: latF + latDelta },
      lng: { $gte: lngF - lngDelta, $lte: lngF + lngDelta }
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    // Compute derived fields and strip full likes array
    const result = checkIns.map(c => ({
      _id:        c._id,
      message:    c.message,
      emoji:      c.emoji,
      photo:      c.photo || '',
      lat:        c.lat,
      lng:        c.lng,
      address:    c.address,
      expiresAt:  c.expiresAt,
      createdAt:  c.createdAt,
      likesCount: c.likes.length,
      likedByMe:  sessionId ? c.likes.includes(sessionId) : false,
      isOwner:    sessionId ? c.sessionId === sessionId : false
    }));

    res.json(result);
  } catch (err) {
    console.error('GET /checkins error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/checkins
router.post('/', async (req, res) => {
  try {
    const { message, emoji, photo, lat, lng, address, sessionId } = req.body;

    // Validate required fields
    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message is required.' });
    }
    if (message.length > 280) {
      return res.status(400).json({ message: 'Message must be under 280 characters.' });
    }
    if (!emoji || !ALLOWED_EMOJIS.includes(emoji)) {
      return res.status(400).json({ message: 'Invalid emoji selection.' });
    }
    if (lat == null || lng == null) {
      return res.status(400).json({ message: 'Location (lat, lng) is required.' });
    }
    if (!sessionId) {
      return res.status(400).json({ message: 'sessionId is required.' });
    }
    if (photo && photo.length > PHOTO_MAX_CHARS) {
      return res.status(400).json({ message: 'Photo must be under 2MB.' });
    }

    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const checkIn = new CheckIn({
      message: message.trim(),
      emoji,
      photo: photo || '',
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      address: address || '',
      sessionId,
      likes: [],
      expiresAt
    });

    const saved = await checkIn.save();

    res.status(201).json({
      _id:        saved._id,
      message:    saved.message,
      emoji:      saved.emoji,
      photo:      saved.photo,
      lat:        saved.lat,
      lng:        saved.lng,
      address:    saved.address,
      expiresAt:  saved.expiresAt,
      createdAt:  saved.createdAt,
      likesCount: 0,
      likedByMe:  false,
      isOwner:    true
    });
  } catch (err) {
    console.error('POST /checkins error:', err.message);
    res.status(400).json({ message: err.message });
  }
});

// POST /api/checkins/:id/like
router.post('/:id/like', async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ message: 'sessionId is required.' });
    }

    const checkIn = await CheckIn.findById(req.params.id);
    if (!checkIn) {
      return res.status(404).json({ message: 'Check-in not found.' });
    }

    const alreadyLiked = checkIn.likes.includes(sessionId);
    if (alreadyLiked) {
      checkIn.likes = checkIn.likes.filter(id => id !== sessionId);
    } else {
      checkIn.likes.push(sessionId);
    }

    await checkIn.save();

    res.json({
      likesCount: checkIn.likes.length,
      likedByMe: !alreadyLiked
    });
  } catch (err) {
    console.error('POST /checkins/:id/like error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/checkins/:id
router.delete('/:id', async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ message: 'sessionId is required.' });
    }

    const checkIn = await CheckIn.findById(req.params.id);
    if (!checkIn) {
      return res.status(404).json({ message: 'Check-in not found.' });
    }
    if (checkIn.sessionId !== sessionId) {
      return res.status(403).json({ message: 'You can only delete your own check-ins.' });
    }

    await checkIn.deleteOne();
    res.json({ success: true });
  } catch (err) {
    console.error('DELETE /checkins/:id error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
