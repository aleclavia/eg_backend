const db = require('../models');
const Item = db.Item;
const Stock = db.Stock;
const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs');

const createItem = async (req, res) => {
  try {
    const { name, brand, model, year, price, category, description } = req.body;

    if (!name || !brand || !model || !year || !price || !category) {
      return res.status(400).json({ message: 'All required fields must be provided.' });
    }

    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map(file => `/uploads/${file.filename}`);
    }

    const item = await Item.create({
      name, brand, model, year, price, category, description, images
    });

    await Stock.create({ itemId: item.id, quantity: 1 });

    res.status(201).json({ message: 'Motorcycle added successfully.', item });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add motorcycle.', error: error.message });
  }
};

const getAllItems = async (req, res) => {
  try {
    const { search, category, minPrice, maxPrice, status, page = 1, limit = 10, sort = 'createdAt', order = 'DESC' } = req.query;
    const offset = (page - 1) * limit;

    let where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { brand: { [Op.like]: `%${search}%` } },
        { model: { [Op.like]: `%${search}%` } }
      ];
    }

    if (category) {
      where.category = category;
    }

    if (status) {
      where.status = status;
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price[Op.gte] = parseFloat(minPrice);
      if (maxPrice) where.price[Op.lte] = parseFloat(maxPrice);
    }

    const { count, rows } = await Item.findAndCountAll({
      where,
      include: [{ model: Stock }],
      offset: parseInt(offset),
      limit: parseInt(limit),
      order: [[sort, order]]
    });

    res.status(200).json({
      items: rows,
      totalItems: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page)
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch motorcycles.', error: error.message });
  }
};

const getItemById = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await Item.findByPk(id, {
      include: [{ model: Stock }]
    });

    if (!item) {
      return res.status(404).json({ message: 'Motorcycle not found.' });
    }

    res.status(200).json({ item });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch motorcycle.', error: error.message });
  }
};

const updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, brand, model, year, price, category, description, status } = req.body;

    const item = await Item.findByPk(id);
    if (!item) {
      return res.status(404).json({ message: 'Motorcycle not found.' });
    }

    let images = item.images || [];
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map(file => `/uploads/${file.filename}`);
      images = [...images, ...newImages];
    }

    await item.update({ name, brand, model, year, price, category, description, status, images });

    if (status === 'sold') {
      const stock = await Stock.findOne({ where: { itemId: id } });
      if (stock) {
        await stock.update({ quantity: 0 });
      }
    }

    res.status(200).json({ message: 'Motorcycle updated successfully.', item });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update motorcycle.', error: error.message });
  }
};

const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await Item.findByPk(id);

    if (!item) {
      return res.status(404).json({ message: 'Motorcycle not found.' });
    }

    if (item.images && item.images.length > 0) {
      item.images.forEach(img => {
        const filePath = path.join(__dirname, '..', img);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    }

    await Stock.destroy({ where: { itemId: id } });
    await item.destroy();

    res.status(200).json({ message: 'Motorcycle deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete motorcycle.', error: error.message });
  }
};

const searchItems = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(200).json({ items: [] });
    }

    const items = await Item.findAll({
      where: {
        [Op.or]: [
          { name: { [Op.like]: `%${q}%` } },
          { brand: { [Op.like]: `%${q}%` } },
          { model: { [Op.like]: `%${q}%` } },
          { category: { [Op.like]: `%${q}%` } }
        ],
        status: 'available'
      },
      limit: 10,
      attributes: ['id', 'name', 'brand', 'model', 'price', 'category', 'images']
    });

    res.status(200).json({ items });
  } catch (error) {
    res.status(500).json({ message: 'Search failed.', error: error.message });
  }
};

module.exports = {
  createItem,
  getAllItems,
  getItemById,
  updateItem,
  deleteItem,
  searchItems
};
