module.exports = (sequelize, Sequelize) => {
  const Item = sequelize.define('Item', {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: Sequelize.STRING,
      allowNull: false
    },
    brand: {
      type: Sequelize.STRING,
      allowNull: false
    },
    model: {
      type: Sequelize.STRING,
      allowNull: false
    },
    year: {
      type: Sequelize.INTEGER,
      allowNull: false
    },
    price: {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false
    },
    category: {
      type: Sequelize.ENUM('Retro', 'Cafe Racer', 'Chopper', 'Vintage', 'Custom', 'Scrambler'),
      allowNull: false
    },
    description: {
      type: Sequelize.TEXT,
      allowNull: true
    },
    images: {
      type: Sequelize.JSON,
      allowNull: true,
      defaultValue: []
    },
    status: {
      type: Sequelize.ENUM('available', 'sold', 'reserved'),
      defaultValue: 'available'
    }
  }, {
    tableName: 'items',
    timestamps: true
  });

  return Item;
};
