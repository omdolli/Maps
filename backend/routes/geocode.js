const express = require('express');
const axios = require('axios');
const router = express.Router();
const mongoose = require('mongoose');

// In-memory fallback cache (used when MongoDB is unavailable)
const memoryCache = new Map();

// Lazily require GeocodeCache only when Mongoose is connected
function getGeocodeCache() {
  if (mongoose.connection.readyState === 1) {
    return require('../models/GeocodeCache');
  }
  return null;
}

// POST /api/geocode
router.post('/', async (req, res) => {
  const { query, userLat, userLon, strictBound } = req.body;
  if (!query) {
    return res.status(400).json({ message: 'Query is required.' });
  }

  // Create a unique key for the cache based on parameters
  const cacheKey = JSON.stringify({ query, userLat, userLon, strictBound });

  // 1. Check in-memory cache first (always works)
  if (memoryCache.has(cacheKey)) {
    return res.json(memoryCache.get(cacheKey));
  }

  try {
    // 2. Check MongoDB cache (if available)
    const GeocodeCache = getGeocodeCache();
    if (GeocodeCache) {
      try {
        const cachedResults = await GeocodeCache.findOne({ query: cacheKey });
        if (cachedResults) {
          memoryCache.set(cacheKey, cachedResults.results); // Also store in memory
          return res.json(cachedResults.results);
        }
      } catch (dbErr) {
        console.warn('MongoDB cache read failed (non-fatal):', dbErr.message);
      }
    }

    // 3. Fetch from Nominatim
    let url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=15`;
    
    if (userLat != null && userLon != null) {
      const lat = parseFloat(userLat);
      const lon = parseFloat(userLon);
      const left = lon - 0.5;
      const top = lat + 0.5;
      const right = lon + 0.5;
      const bottom = lat - 0.5;
      url += `&viewbox=${left},${top},${right},${bottom}${strictBound ? '&bounded=1' : ''}`;
    }

    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'MapsClone/1.0',
      },
      timeout: 10000,
    });

    const results = response.data;

    // 4. Save to in-memory cache
    memoryCache.set(cacheKey, results);

    // 5. Save to MongoDB cache (if available, non-blocking)
    if (GeocodeCache) {
      GeocodeCache.findOneAndUpdate(
        { query: cacheKey },
        { query: cacheKey, results },
        { upsert: true, new: true }
      ).catch(e => console.warn('MongoDB cache write failed (non-fatal):', e.message));
    }

    res.json(results);
  } catch (err) {
    console.error('Geocode Proxy Error:', err.message);
    res.status(500).json({ message: 'Failed to fetch results from OSM.', error: err.message });
  }
});

module.exports = router;
