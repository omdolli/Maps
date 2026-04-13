const express = require('express');
const router = express.Router();
const Place = require('../models/Place');

// Get all places
router.get('/', async (req, res) => {
  try {
    const places = await Place.find().sort({ createdAt: -1 });
    res.json(places);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add a new place
router.post('/', async (req, res) => {
  const { name, address, lat, lng, category, osm_id, osm_type } = req.body;
  if (!name || lat == null || lng == null) {
    return res.status(400).json({ message: 'Name, lat, and lng are required.' });
  }
  
  const place = new Place({
    name,
    address,
    lat,
    lng,
    category,
    osm_id,
    osm_type
  });

  try {
    const newPlace = await place.save();
    res.status(201).json(newPlace);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete a place
router.delete('/:id', async (req, res) => {
  try {
    const place = await Place.findById(req.params.id);
    if (!place) return res.status(404).json({ message: 'Place not found' });
    
    await place.deleteOne();
    res.json({ message: 'Place deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
