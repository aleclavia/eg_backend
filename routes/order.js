const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order');
const { authenticate, isAdmin } = require('../middleware/auth');

// Protected routes
router.post('/', authenticate, orderController.createOrder);
router.get('/', authenticate, orderController.getAllOrders);
router.get('/:id', authenticate, orderController.getOrderById);

// Admin routes
router.put('/:id/status', authenticate, isAdmin, orderController.updateOrderStatus);
router.delete('/:id', authenticate, isAdmin, orderController.deleteOrder);

module.exports = router;
