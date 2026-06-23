require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const listingRoutes = require('./routes/listings');

// Initialize app
const app = express();

// Connect to MongoDB
connectDB();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static uploads directory for local storage fallback
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/listings', listingRoutes);

// Health check / API status endpoint
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date(),
    storage: require('./services/storageService').isCloudinaryConfigured ? 'cloudinary' : 'local',
    ai: process.env.GEMINI_API_KEY ? 'gemini-active' : 'mock-mode'
  });
});

// Serve frontend in production (optional, currently configured for dev)
app.use('/', (req, res) => {
  res.send('Marketplace AI Lister Backend API is running.');
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
