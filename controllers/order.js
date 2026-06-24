const db = require('../models');
const Order = db.Order;
const Item = db.Item;
const User = db.User;
const Stock = db.Stock;
const { Op } = require('sequelize');
const nodemailer = require('nodemailer');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const generateTransactionId = () => {
  const prefix = 'ECH';
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
};

const sendEmail = async (to, subject, html, attachments = []) => {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: process.env.EMAIL_PORT || 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    await transporter.sendMail({
      from: `"Echelon Garage" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
      attachments
    });

    return true;
  } catch (error) {
    console.error('Email sending failed:', error.message);
    return false;
  }
};

const generateReceiptPDF = (order, user, item) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const uploadDir = path.join(__dirname, '..', 'uploads');
    fs.mkdirSync(uploadDir, { recursive: true });
    const filePath = path.join(uploadDir, `receipt_${order.transactionId}.pdf`);
    const stream = fs.createWriteStream(filePath);

    doc.pipe(stream);

    doc.fontSize(24).font('Helvetica-Bold').text('ECHELON GARAGE', { align: 'center' });
    doc.fontSize(12).font('Helvetica').text('"Old School Soul, Retro Ride Revival."', { align: 'center' });
    doc.moveDown(2);

    doc.fontSize(16).font('Helvetica-Bold').text('ORDER RECEIPT', { align: 'center' });
    doc.moveDown();

    doc.fontSize(11).font('Helvetica');
    doc.text(`Transaction ID: ${order.transactionId}`);
    doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString()}`);
    doc.text(`Status: ${order.status}`);
    doc.moveDown();

    doc.font('Helvetica-Bold').text('Customer Details:');
    doc.font('Helvetica');
    doc.text(`Name: ${user.firstName} ${user.lastName}`);
    doc.text(`Email: ${user.email}`);
    doc.text(`Phone: ${user.phone || 'N/A'}`);
    doc.moveDown();

    doc.font('Helvetica-Bold').text('Motorcycle Details:');
    doc.font('Helvetica');
    doc.text(`Name: ${item.name}`);
    doc.text(`Brand: ${item.brand}`);
    doc.text(`Model: ${item.model}`);
    doc.text(`Year: ${item.year}`);
    doc.text(`Category: ${item.category}`);
    doc.moveDown();

    doc.font('Helvetica-Bold').fontSize(14).text(`Total Price: $${parseFloat(order.price).toLocaleString()}`, { align: 'right' });
    doc.moveDown(2);

    doc.fontSize(9).font('Helvetica').text('Thank you for choosing Echelon Garage!', { align: 'center' });
    doc.text('For inquiries, contact us at support@echelongarage.com', { align: 'center' });

    doc.end();

    stream.on('finish', () => resolve(filePath));
    stream.on('error', reject);
  });
};

const createOrder = async (req, res) => {
  try {
    const { itemId, paymentMethod, notes } = req.body;

    if (!itemId) {
      return res.status(400).json({ message: 'Item ID is required.' });
    }

    const item = await Item.findByPk(itemId);
    if (!item) {
      return res.status(404).json({ message: 'Motorcycle not found.' });
    }

    if (item.status !== 'available') {
      return res.status(400).json({ message: 'This motorcycle is no longer available.' });
    }

    const transactionId = generateTransactionId();

    const order = await Order.create({
      transactionId,
      userId: req.user.id,
      itemId,
      price: item.price,
      paymentMethod,
      notes
    });

    await item.update({ status: 'reserved' });

    res.status(201).json({ message: 'Order placed successfully.', order });
  } catch (error) {
    res.status(500).json({ message: 'Failed to place order.', error: error.message });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 10, search } = req.query;
    const offset = (page - 1) * limit;

    let where = {};
    if (status) where.status = status;
    if (search) {
      where.transactionId = { [Op.like]: `%${search}%` };
    }

    if (req.user.role !== 'admin') {
      where.userId = req.user.id;
    }

    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [
        { model: User, attributes: ['id', 'firstName', 'lastName', 'email'] },
        { model: Item, attributes: ['id', 'name', 'brand', 'model', 'category', 'images'] }
      ],
      offset: parseInt(offset),
      limit: parseInt(limit),
      order: [['createdAt', 'DESC']]
    });

    res.status(200).json({
      orders: rows,
      totalItems: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page)
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch orders.', error: error.message });
  }
};

const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findByPk(id, {
      include: [
        { model: User, attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] },
        { model: Item }
      ]
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (req.user.role !== 'admin' && order.userId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    res.status(200).json({ order });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch order.', error: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Pending', 'Approved', 'Sold', 'Cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }

    const order = await Order.findByPk(id, {
      include: [
        { model: User },
        { model: Item }
      ]
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const previousStatus = order.status;
    await order.update({ status });

    if (status === 'Sold') {
      await order.Item.update({ status: 'sold' });
      const stock = await Stock.findOne({ where: { itemId: order.itemId } });
      if (stock) await stock.update({ quantity: 0 });
    } else if (status === 'Cancelled') {
      await order.Item.update({ status: 'available' });
      const stock = await Stock.findOne({ where: { itemId: order.itemId } });
      if (stock) await stock.update({ quantity: 1 });
    }

    // Send email notification
    const emailHtml = `
      <h2>Order Status Update - Echelon Garage</h2>
      <p>Dear ${order.User.firstName},</p>
      <p>Your order <strong>${order.transactionId}</strong> has been updated.</p>
      <p>Status: <strong>${previousStatus}</strong> → <strong>${status}</strong></p>
      <p>Motorcycle: ${order.Item.name} (${order.Item.brand} ${order.Item.model})</p>
      <p>Price: $${parseFloat(order.price).toLocaleString()}</p>
      <br>
      <p>Thank you for choosing Echelon Garage!</p>
    `;

    let attachments = [];
    if (status === 'Sold' || status === 'Approved') {
      try {
        const pdfPath = await generateReceiptPDF(order, order.User, order.Item);
        attachments.push({
          filename: `receipt_${order.transactionId}.pdf`,
          path: pdfPath
        });
      } catch (pdfErr) {
        console.error('PDF generation failed:', pdfErr.message);
      }
    }

    await sendEmail(order.User.email, `Order ${order.transactionId} - Status Update`, emailHtml, attachments);

    res.status(200).json({ message: 'Order status updated successfully.', order });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update order status.', error: error.message });
  }
};

const deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findByPk(id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (order.status !== 'Cancelled') {
      const item = await Item.findByPk(order.itemId);
      if (item) await item.update({ status: 'available' });
    }

    await order.destroy();
    res.status(200).json({ message: 'Order deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete order.', error: error.message });
  }
};

module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder
};
