module.exports = (sequelize, Sequelize) => {
  const Inquiry = sequelize.define('Inquiry', {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    itemId: {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: 'items',
        key: 'id'
      }
    },
    message: {
      type: Sequelize.TEXT,
      allowNull: false
    },
    response: {
      type: Sequelize.TEXT,
      allowNull: true
    },
    status: {
      type: Sequelize.ENUM('pending', 'responded', 'closed'),
      defaultValue: 'pending'
    }
  }, {
    tableName: 'inquiries',
    timestamps: true
  });

  return Inquiry;
};
