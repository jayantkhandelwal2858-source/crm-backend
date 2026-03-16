const { Sequelize } = require('sequelize');
require('dotenv').config();

// First connect without database to create it if needed
const initDatabase = async () => {
  const sequelizeNoDB = new Sequelize(
    process.env.DB_USER || 'root',
    process.env.DB_PASS || '',
    '',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      dialect: 'mysql',
      logging: false
    }
  );

  try {
    await sequelizeNoDB.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'crm'}`);
    console.log('✅ Database created or already exists');
    await sequelizeNoDB.close();
  } catch (err) {
    console.error('❌ Error creating database:', err);
  }
};

// Using MySQL with XAMPP
const sequelize = new Sequelize(
  process.env.DB_NAME || 'crm',
  process.env.DB_USER || 'root',
  process.env.DB_PASS || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false,
    define: {
      timestamps: true,
      underscored: true
    }
  }
);

// Test connection and initialize database
initDatabase().then(() => {
  sequelize.authenticate()
    .then(() => console.log('✅ Database connected successfully'))
    .catch(err => console.error('❌ Database connection error:', err));
});

module.exports = sequelize;
