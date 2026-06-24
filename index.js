require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const db = require('./models');

const app = express();
const PORT = process.env.PORT || 3000;

fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/users', require('./routes/user'));
app.use('/api/items', require('./routes/item'));
app.use('/api/orders', require('./routes/order'));
app.use('/api/dashboard', require('./routes/dashboard'));

// Health check / API root
app.get('/', (req, res) => {
  res.json({ message: 'Echelon Garage API is running.' });
});

// JSON error handler so API failures always return JSON (not an HTML page)
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: 'Server error.', error: err.message });
});

// Database sync and server start
db.sequelize.sync({ alter: true })
  .then(() => {
    console.log('Database synced successfully.');
    app.listen(PORT, () => {
      console.log(`Echelon Garage server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('Failed to sync database:', err.message);
  });

module.exports = app;
