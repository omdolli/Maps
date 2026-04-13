const express = require('express');
const router = express.Router();
const Memory = require('../models/Memory');

// Get all memories for a specific session
router.get('/', async (req, res) => {
  const { sessionId } = req.query;
  if (!sessionId) {
    return res.status(400).json({ message: 'Session ID is required.' });
  }

  try {
    const memories = await Memory.find({ sessionId }).sort({ date: -1, createdAt: -1 });
    res.json(memories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add a new memory
router.post('/', async (req, res) => {
  const { title, note, date, moodLabel, memoryType, photo, lat, lng, address, sessionId } = req.body;
  if (!title || lat == null || lng == null || !memoryType || !sessionId) {
    return res.status(400).json({ message: 'Missing required fields.' });
  }
  
  // Validate photo size (approx 2MB limit for base64 strings)
  if (photo) {
    const maxSize = 2 * 1024 * 1024 * 1.37;
    if (photo.length > maxSize) {
      return res.status(400).json({ message: 'Photo exceeds 2MB limit.' });
    }
  }

  const memory = new Memory({
    title,
    note,
    date,
    moodLabel,
    memoryType,
    photo,
    lat,
    lng,
    address,
    sessionId
  });

  try {
    const newMemory = await memory.save();
    res.status(201).json(newMemory);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update a memory
router.put('/:id', async (req, res) => {
  const { title, note, date, moodLabel, memoryType, photo } = req.body;
  // Note: we do not update lat, lng, or sessionId
  
  if (photo) {
    const maxSize = 2 * 1024 * 1024 * 1.37;
    if (photo.length > maxSize) {
      return res.status(400).json({ message: 'Photo exceeds 2MB limit.' });
    }
  }

  try {
    const memory = await Memory.findById(req.params.id);
    if (!memory) return res.status(404).json({ message: 'Memory not found' });
    
    // Only update allowed fields
    if (title !== undefined) memory.title = title;
    if (note !== undefined) memory.note = note;
    if (date !== undefined) memory.date = date;
    if (moodLabel !== undefined) memory.moodLabel = moodLabel;
    if (memoryType !== undefined) memory.memoryType = memoryType;
    if (photo !== undefined) memory.photo = photo;

    const updatedMemory = await memory.save();
    res.json(updatedMemory);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete a memory
router.delete('/:id', async (req, res) => {
  try {
    const memory = await Memory.findById(req.params.id);
    if (!memory) return res.status(404).json({ message: 'Memory not found' });
    
    await memory.deleteOne();
    res.json({ success: true, message: 'Memory deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
