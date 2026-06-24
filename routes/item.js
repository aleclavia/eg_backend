const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const itemController = require('../controllers/item');
const { authenticate, isAdmin } = require('../middleware/auth');

const uploadDir = path.join(__dirname, '..', 'uploads');

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed.'));
  }
});

// Wrap multer so upload errors return JSON instead of an HTML error page
const uploadImages = (req, res, next) => {
  upload.array('images', 5)(req, res, (err) => {
    if (err) {
      const message = err instanceof multer.MulterError
        ? `Upload error: ${err.message}.`
        : err.message;
      return res.status(400).json({ message });
    }
    next();
  });
};

// Public routes
router.get('/', itemController.getAllItems);
router.get('/search', itemController.searchItems);
router.get('/:id', itemController.getItemById);

// Admin routes
router.post('/', authenticate, isAdmin, uploadImages, itemController.createItem);
router.put('/:id', authenticate, isAdmin, uploadImages, itemController.updateItem);
router.delete('/:id', authenticate, isAdmin, itemController.deleteItem);

module.exports = router;
