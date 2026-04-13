const express = require('express');
const axios = require('axios');
const router = express.Router();

const moodCache = new Map(); // Simple JS Map for caching

const MOOD_CONFIG = {
  "Adventurous": {
    icon: "🏔️",
    tags: [
      'node["natural"="peak"]',
      'node["leisure"="nature_reserve"]',
      'node["tourism"="viewpoint"]',
      'node["highway"="trailhead"]'
    ]
  },
  "Hungry": {
    icon: "🍽️",
    tags: [
      'node["amenity"="restaurant"]',
      'node["amenity"="cafe"]',
      'node["amenity"="fast_food"]',
      'node["amenity"="food_court"]'
    ]
  },
  "Tired": {
    icon: "😴",
    tags: [
      'node["tourism"="hotel"]',
      'node["tourism"="hostel"]',
      'node["leisure"="spa"]',
      'node["leisure"="park"]["name"]'
    ]
  },
  "Social": {
    icon: "🎉",
    tags: [
      'node["amenity"="bar"]',
      'node["amenity"="pub"]',
      'node["leisure"="bowling_alley"]',
      'node["amenity"="cinema"]'
    ]
  },
  "Romantic": {
    icon: "💕",
    tags: [
      'node["tourism"="viewpoint"]',
      'node["leisure"="garden"]',
      'node["amenity"="restaurant"]["cuisine"="italian"]',
      'node["leisure"="park"]["name"]'
    ]
  },
  "Productive": {
    icon: "💼",
    tags: [
      'node["amenity"="coworking_space"]',
      'node["amenity"="library"]',
      'node["amenity"="cafe"]["internet_access"="wlan"]',
      'node["office"="coworking"]'
    ]
  },
  "Bored": {
    icon: "🎭",
    tags: [
      'node["tourism"="museum"]',
      'node["amenity"="cinema"]',
      'node["leisure"="arcade"]',
      'node["tourism"="attraction"]'
    ]
  }
};

router.post('/recommendations', async (req, res) => {
  try {
    const { mood, lat, lng, radius = 3000 } = req.body;
    
    if (!mood || !lat || !lng || !MOOD_CONFIG[mood]) {
      return res.status(400).json({ message: "Invalid parameters or mood." });
    }

    const r = Math.min(Math.max(Number(radius), 100), 8000);
    const latFix = Number(lat).toFixed(2);
    const lngFix = Number(lng).toFixed(2);
    
    const cacheKey = `${mood}-${latFix}-${lngFix}-${r}`;
    
    if (moodCache.has(cacheKey)) {
      const cached = moodCache.get(cacheKey);
      if (Date.now() - cached.timestamp < 5 * 60 * 1000) {
        return res.json(cached.results);
      } else {
        moodCache.delete(cacheKey);
      }
    }

    // Build Overpass QL
    // Build Overpass QL
    const config = MOOD_CONFIG[mood];
    const queries = config.tags.map(tag => `${tag}(around:${r},${lat},${lng});`).join('\n  ');
    const overpassQuery = `[out:json][timeout:8];\n(\n  ${queries}\n);\nout body 20;`;

    const endpoints = [
      'https://overpass-api.de/api/interpreter',
      'https://z.overpass-api.de/api/interpreter',
      'https://lz4.overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter'
    ];

    let response = null;
    let fallbackError = null;

    for (const url of endpoints) {
      try {
        response = await axios.post(url, "data=" + encodeURIComponent(overpassQuery), {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 15000 
        });
        if (response && response.data) {
          break; // success
        }
      } catch (err) {
        fallbackError = err;
        console.warn(`Overpass API ${url} failed:`, err.message);
      }
    }

    if (!response || !response.data || !response.data.elements) {
      throw new Error(`All Overpass API endpoints failed. Last error: ${fallbackError?.message}`);
    }

    const results = response.data.elements.map(el => {
      const tags = el.tags || {};
      let category = "place";
      for (const k of ['amenity', 'tourism', 'leisure', 'natural', 'highway', 'office']) {
        if (tags[k]) { category = tags[k]; break; }
      }
      const addressStr = [tags['addr:street'], tags['addr:city']].filter(Boolean).join(", ");
      
      return {
        id: el.id.toString(),
        name: tags.name || "Unnamed Place",
        lat: el.lat,
        lng: el.lon,
        category: category,
        mood: mood,
        address: addressStr,
        icon: config.icon
      };
    });

    moodCache.set(cacheKey, { timestamp: Date.now(), results });
    res.json(results);

  } catch (error) {
    console.error("Overpass API Error:", error.message);
    res.status(503).json({ message: "Overpass API unavailable, try again shortly." });
  }
});

module.exports = router;
