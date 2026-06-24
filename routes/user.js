const express = require('express');
const router = express.Router();
const userController = require('../controllers/user');
const { authenticate, isAdmin } = require('../middleware/auth');

// Public routes
router.post('/register', userController.register);
router.post('/login', userController.login);

// Protected routes
router.post('/logout', authenticate, userController.logout);
router.get('/profile', authenticate, userController.getProfile);
router.put('/profile', authenticate, userController.updateProfile);

// Admin routes
router.get('/', authenticate, isAdmin, userController.getAllUsers);
router.put('/:id/role', authenticate, isAdmin, userController.updateUserRole);
router.put('/:id/deactivate', authenticate, isAdmin, userController.deactivateUser);

module.exports = router;
