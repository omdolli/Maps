require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// MongoDB URI
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/maps_app';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('MongoDB connection established successfully'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
const placesRouter = require('./routes/places');
const geocodeRouter = require('./routes/geocode');
const memoriesRouter = require('./routes/memories');
const moodRouter = require('./routes/mood');
const checkInsRouter = require('./routes/checkins');
app.use('/api/places', placesRouter);
app.use('/api/geocode', geocodeRouter);
app.use('/api/memories', memoriesRouter);
app.use('/api/mood', moodRouter);
app.use('/api/checkins', checkInsRouter);

app.listen(port, () => {
  console.log(`Server is running on port: ${port}`);
});
