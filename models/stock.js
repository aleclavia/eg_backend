module.exports = (sequelize, Sequelize) => {
  const Stock = sequelize.define('Stock', {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    itemId: {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: 'items',
        key: 'id'
      }
    },
    quantity: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    location: {
      type: Sequelize.STRING,
      allowNull: true
    },
    condition: {
      type: Sequelize.ENUM('Excellent', 'Good', 'Fair', 'Needs Restoration'),
      defaultValue: 'Good'
    }
  }, {
    tableName: 'stocks',
    timestamps: true
  });

  return Stock;
};
