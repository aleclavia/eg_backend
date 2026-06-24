const db = require('../models');
const Order = db.Order;
const Item = db.Item;
const User = db.User;
const { Op, fn, col, literal } = require('sequelize');

const getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let where = { status: 'Sold' };
    if (startDate && endDate) {
      where.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const totalSales = await Order.findAll({
      where,
      attributes: [
        [fn('COUNT', col('Order.id')), 'totalTransactions'],
        [fn('SUM', col('price')), 'totalRevenue']
      ],
      raw: true
    });

    const salesByCategory = await Order.findAll({
      where,
      include: [{ model: Item, attributes: [] }],
      attributes: [
        [col('Item.category'), 'category'],
        [fn('COUNT', col('Order.id')), 'count'],
        [fn('SUM', col('Order.price')), 'revenue']
      ],
      group: ['Item.category'],
      raw: true
    });

    const monthlySales = await Order.findAll({
      where,
      attributes: [
        [fn('MONTH', col('Order.createdAt')), 'month'],
        [fn('YEAR', col('Order.createdAt')), 'year'],
        [fn('COUNT', col('Order.id')), 'count'],
        [fn('SUM', col('Order.price')), 'revenue']
      ],
      group: [fn('MONTH', col('Order.createdAt')), fn('YEAR', col('Order.createdAt'))],
      order: [[fn('YEAR', col('Order.createdAt')), 'ASC'], [fn('MONTH', col('Order.createdAt')), 'ASC']],
      raw: true
    });

    res.status(200).json({
      summary: totalSales[0],
      salesByCategory,
      monthlySales
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate sales report.', error: error.message });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const totalMotorcycles = await Item.count();
    const availableMotorcycles = await Item.count({ where: { status: 'available' } });
    const soldMotorcycles = await Item.count({ where: { status: 'sold' } });
    const totalUsers = await User.count();
    const totalOrders = await Order.count();
    const pendingOrders = await Order.count({ where: { status: 'Pending' } });

    const totalRevenue = await Order.sum('price', { where: { status: 'Sold' } });

    const recentOrders = await Order.findAll({
      include: [
        { model: User, attributes: ['firstName', 'lastName'] },
        { model: Item, attributes: ['name', 'brand'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: 5
    });

    res.status(200).json({
      stats: {
        totalMotorcycles,
        availableMotorcycles,
        soldMotorcycles,
        totalUsers,
        totalOrders,
        pendingOrders,
        totalRevenue: totalRevenue || 0
      },
      recentOrders
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch dashboard stats.', error: error.message });
  }
};

const getChartData = async (req, res) => {
  try {
    // Bar chart - Sales by category
    const salesByCategory = await Order.findAll({
      where: { status: 'Sold' },
      include: [{ model: Item, attributes: [] }],
      attributes: [
        [col('Item.category'), 'category'],
        [fn('COUNT', col('Order.id')), 'count'],
        [fn('SUM', col('Order.price')), 'revenue']
      ],
      group: ['Item.category'],
      raw: true
    });

    // Line chart - Monthly sales
    const monthlySales = await Order.findAll({
      where: { status: 'Sold' },
      attributes: [
        [fn('MONTH', col('Order.createdAt')), 'month'],
        [fn('YEAR', col('Order.createdAt')), 'year'],
        [fn('COUNT', col('Order.id')), 'count'],
        [fn('SUM', col('Order.price')), 'revenue']
      ],
      group: [fn('MONTH', col('Order.createdAt')), fn('YEAR', col('Order.createdAt'))],
      order: [[fn('YEAR', col('Order.createdAt')), 'ASC'], [fn('MONTH', col('Order.createdAt')), 'ASC']],
      raw: true
    });

    // Pie chart - Inventory distribution by category
    const inventoryByCategory = await Item.findAll({
      attributes: [
        'category',
        [fn('COUNT', col('id')), 'count']
      ],
      group: ['category'],
      raw: true
    });

    res.status(200).json({
      barChart: salesByCategory,
      lineChart: monthlySales,
      pieChart: inventoryByCategory
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch chart data.', error: error.message });
  }
};

const getInquiries = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let where = {};
    if (status) where.status = status;

    const { count, rows } = await db.Inquiry.findAndCountAll({
      where,
      include: [
        { model: User, attributes: ['firstName', 'lastName', 'email'] },
        { model: Item, attributes: ['name', 'brand', 'model'] }
      ],
      offset: parseInt(offset),
      limit: parseInt(limit),
      order: [['createdAt', 'DESC']]
    });

    res.status(200).json({
      inquiries: rows,
      totalItems: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page)
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch inquiries.', error: error.message });
  }
};

const respondToInquiry = async (req, res) => {
  try {
    const { id } = req.params;
    const { response } = req.body;

    const inquiry = await db.Inquiry.findByPk(id, {
      include: [{ model: User }, { model: Item }]
    });

    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found.' });
    }

    await inquiry.update({ response, status: 'responded' });

    res.status(200).json({ message: 'Response sent successfully.', inquiry });
  } catch (error) {
    res.status(500).json({ message: 'Failed to respond to inquiry.', error: error.message });
  }
};

const createInquiry = async (req, res) => {
  try {
    const { itemId, message } = req.body;

    if (!itemId || !message) {
      return res.status(400).json({ message: 'Item ID and message are required.' });
    }

    const item = await Item.findByPk(itemId);
    if (!item) {
      return res.status(404).json({ message: 'Motorcycle not found.' });
    }

    const inquiry = await db.Inquiry.create({
      userId: req.user.id,
      itemId,
      message
    });

    res.status(201).json({ message: 'Inquiry submitted successfully.', inquiry });
  } catch (error) {
    res.status(500).json({ message: 'Failed to submit inquiry.', error: error.message });
  }
};

module.exports = {
  getSalesReport,
  getDashboardStats,
  getChartData,
  getInquiries,
  respondToInquiry,
  createInquiry
};
