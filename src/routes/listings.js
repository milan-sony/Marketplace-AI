const express = require('express');
const router = express.Router();
const multer = require('multer');
const Listing = require('../models/Listing');
const { uploadImage } = require('../services/storageService');
const { analyzeProductImages } = require('../services/aiService');

// Configure multer (memory storage for stream/buffer upload)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit per file
    files: 5 // max 5 files
  }
});

// Middleware for parsing multipart uploads and catching errors
const handleUpload = (req, res, next) => {
  const uploadHandler = upload.array('images', 5);
  
  uploadHandler(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({ error: 'You can upload a maximum of 5 photos.' });
      }
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File size too large. Limit is 10MB per image.' });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    } else if (err) {
      return res.status(500).json({ error: `Server upload error: ${err.message}` });
    }
    next();
  });
};

/**
 * @route   POST /api/listings/analyze
 * @desc    Upload 1-5 images and analyze them with Vision AI
 * @access  Public
 */
router.post('/analyze', handleUpload, async (req, res) => {
  try {
    const files = req.files;
    
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'Please upload at least 1 photo (maximum 5).' });
    }

    console.log(`Received ${files.length} images for analysis.`);

    // 1. Upload images (Cloudinary or local storage)
    const host = `${req.protocol}://${req.get('host')}`;
    const uploadPromises = files.map(file => 
      uploadImage(file.buffer, file.originalname, host)
    );
    
    const imageUrls = await Promise.all(uploadPromises);
    console.log('Images uploaded successfully:', imageUrls);

    // 2. Perform Vision AI Analysis
    console.log('Sending images to Vision AI...');
    const aiAnalysis = await analyzeProductImages(files);
    console.log('Vision AI Analysis finished:', aiAnalysis);

    // 3. Return both the uploaded image URLs and AI suggestions
    res.json({
      images: imageUrls,
      analysis: aiAnalysis
    });

  } catch (error) {
    console.error('Error during photo analysis:', error);
    res.status(500).json({ 
      error: 'An error occurred during analysis.', 
      details: error.message 
    });
  }
});

/**
 * @route   POST /api/listings
 * @desc    Save a listing
 * @access  Public
 */
router.post('/', async (req, res) => {
  try {
    const { 
      images, 
      title, 
      description, 
      category, 
      brand, 
      model, 
      condition, 
      color, 
      price, 
      attributes, 
      tags 
    } = req.body;

    // Simple validation
    if (!images || images.length === 0) {
      return res.status(400).json({ error: 'At least one image is required.' });
    }
    if (!title) return res.status(400).json({ error: 'Title is required.' });
    if (!description) return res.status(400).json({ error: 'Description is required.' });
    if (!category) return res.status(400).json({ error: 'Category is required.' });
    if (!condition) return res.status(400).json({ error: 'Condition is required.' });
    if (price === undefined || price === null || price < 0) {
      return res.status(400).json({ error: 'Valid price is required.' });
    }

    const newListing = new Listing({
      images,
      title,
      description,
      category,
      brand: brand || '',
      model: model || '',
      condition,
      color: color || '',
      price,
      attributes: attributes || [],
      tags: tags || []
    });

    const savedListing = await newListing.save();
    res.status(201).json(savedListing);
  } catch (error) {
    console.error('Error saving listing:', error);
    res.status(500).json({ error: 'Failed to create listing.', details: error.message });
  }
});

/**
 * @route   GET /api/listings
 * @desc    Get all listings
 * @access  Public
 */
router.get('/', async (req, res) => {
  try {
    const listings = await Listing.find().sort({ createdAt: -1 });
    res.json(listings);
  } catch (error) {
    console.error('Error fetching listings:', error);
    res.status(500).json({ error: 'Failed to fetch listings.' });
  }
});

/**
 * @route   DELETE /api/listings/:id
 * @desc    Delete a listing
 * @access  Public
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedListing = await Listing.findByIdAndDelete(id);
    
    if (!deletedListing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    // Optional: If using local storage, delete files from upload folder
    // For simplicity, we just keep files to avoid deleting uploads needed for other historical listings
    
    res.json({ message: 'Listing deleted successfully.', id });
  } catch (error) {
    console.error('Error deleting listing:', error);
    res.status(500).json({ error: 'Failed to delete listing.' });
  }
});

module.exports = router;
