const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard');
const { authenticate, isAdmin } = require('../middleware/auth');

// Admin dashboard routes
router.get('/stats', authenticate, isAdmin, dashboardController.getDashboardStats);
router.get('/sales-report', authenticate, isAdmin, dashboardController.getSalesReport);
router.get('/charts', authenticate, isAdmin, dashboardController.getChartData);
router.get('/inquiries', authenticate, isAdmin, dashboardController.getInquiries);
router.put('/inquiries/:id/respond', authenticate, isAdmin, dashboardController.respondToInquiry);

// User inquiry route
router.post('/inquiries', authenticate, dashboardController.createInquiry);

module.exports = router;
