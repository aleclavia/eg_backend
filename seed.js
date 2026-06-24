require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./models');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@echelon.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const ADMIN_FIRST_NAME = process.env.ADMIN_FIRST_NAME || 'Admin';
const ADMIN_LAST_NAME = process.env.ADMIN_LAST_NAME || 'User';

const sampleItems = [
  {
    name: '1972 Honda CB750',
    brand: 'Honda',
    model: 'CB750',
    year: 1972,
    price: 8500,
    category: 'Vintage',
    description: 'A timeless classic. The original superbike that defined a generation.',
    status: 'available'
  }
];

const seed = async () => {
  try {
    await db.sequelize.sync();

    const [admin, created] = await db.User.findOrCreate({
      where: { email: ADMIN_EMAIL },
      defaults: {
        firstName: ADMIN_FIRST_NAME,
        lastName: ADMIN_LAST_NAME,
        email: ADMIN_EMAIL,
        password: await bcrypt.hash(ADMIN_PASSWORD, 10),
        role: 'admin'
      }
    });

    if (created) {
      console.log(`Admin created: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
    } else {
      if (admin.role !== 'admin') {
        await admin.update({ role: 'admin' });
        console.log(`Existing user ${ADMIN_EMAIL} promoted to admin.`);
      } else {
        console.log(`Admin already exists: ${ADMIN_EMAIL} (skipped).`);
      }
    }

    for (const item of sampleItems) {
      const [, itemCreated] = await db.Item.findOrCreate({
        where: { name: item.name },
        defaults: item
      });
      console.log(`Item ${item.name}: ${itemCreated ? 'created' : 'already exists (skipped)'}.`);
    }

    console.log('Seeding complete.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exit(1);
  }
};

seed();
