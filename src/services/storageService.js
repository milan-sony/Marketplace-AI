const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

// Check if Cloudinary is configured
const isCloudinaryConfigured = 
  process.env.CLOUDINARY_CLOUD_NAME && 
  process.env.CLOUDINARY_API_KEY && 
  process.env.CLOUDINARY_API_SECRET;

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log('Cloudinary Storage Service Configured.');
} else {
  console.log('Cloudinary credentials missing. Falling back to LOCAL storage service.');
  // Ensure local uploads directory exists
  const uploadDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
}

/**
 * Uploads a file buffer to storage.
 * @param {Buffer} fileBuffer - The file buffer from multer.
 * @param {string} originalName - Original name of the file to determine extension.
 * @param {string} reqHost - The host to build the local URL (e.g. localhost:5000)
 * @returns {Promise<string>} The uploaded image URL.
 */
const uploadImage = async (fileBuffer, originalName, reqHost) => {
  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder: 'marketplace_lister' },
        (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error);
            reject(error);
          } else {
            resolve(result.secure_url);
          }
        }
      );
      uploadStream.end(fileBuffer);
    });
  } else {
    // Fallback: Local Disk Storage
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(originalName) || '.jpg';
    const filename = `${uniqueSuffix}${ext}`;
    const uploadPath = path.join(__dirname, '../../uploads', filename);

    return new Promise((resolve, reject) => {
      fs.writeFile(uploadPath, fileBuffer, (error) => {
        if (error) {
          console.error('Local file write error:', error);
          reject(error);
        } else {
          // Return the URL for local access
          const localUrl = `${reqHost}/uploads/${filename}`;
          resolve(localUrl);
        }
      });
    });
  }
};

module.exports = {
  uploadImage,
  isCloudinaryConfigured
};
