const { Sequelize } = require('sequelize');
const dbConfig = require('../config/database');

const sequelize = new Sequelize(dbConfig.DB, dbConfig.USER, dbConfig.PASSWORD, {
  host: dbConfig.HOST,
  dialect: dbConfig.dialect,
  pool: dbConfig.pool,
  logging: false
});

const db = {};

db.Sequelize = Sequelize;
db.sequelize = sequelize;

db.User = require('./user')(sequelize, Sequelize);
db.Item = require('./item')(sequelize, Sequelize);
db.Stock = require('./stock')(sequelize, Sequelize);
db.Order = require('./order')(sequelize, Sequelize);
db.Inquiry = require('./inquiry')(sequelize, Sequelize);

// Associations
db.User.hasMany(db.Order, { foreignKey: 'userId' });
db.Order.belongsTo(db.User, { foreignKey: 'userId' });

db.Item.hasOne(db.Stock, { foreignKey: 'itemId' });
db.Stock.belongsTo(db.Item, { foreignKey: 'itemId' });

db.Item.hasMany(db.Order, { foreignKey: 'itemId' });
db.Order.belongsTo(db.Item, { foreignKey: 'itemId' });

db.User.hasMany(db.Inquiry, { foreignKey: 'userId' });
db.Inquiry.belongsTo(db.User, { foreignKey: 'userId' });

db.Item.hasMany(db.Inquiry, { foreignKey: 'itemId' });
db.Inquiry.belongsTo(db.Item, { foreignKey: 'itemId' });

module.exports = db;
