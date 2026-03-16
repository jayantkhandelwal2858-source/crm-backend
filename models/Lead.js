const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Lead = sequelize.define('Lead', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      isEmail: true
    }
  },
  phone: {
    type: DataTypes.STRING
  },
  company: {
    type: DataTypes.STRING
  },
  source: {
    type: DataTypes.ENUM('website', 'referral', 'social_media', 'advertisement', 'other'),
    defaultValue: 'website'
  },
  status: {
    type: DataTypes.ENUM('new', 'contacted', 'qualified', 'proposal', 'converted', 'lost'),
    defaultValue: 'new'
  },
  value: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  followUpDate: {
    type: DataTypes.DATE
  },
  assignedToId: {
    type: DataTypes.INTEGER
  }
}, {
  tableName: 'leads',
  timestamps: true
});

module.exports = Lead;
