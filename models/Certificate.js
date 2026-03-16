const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Certificate = sequelize.define('Certificate', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  issuer: {
    type: DataTypes.STRING,
    allowNull: false
  },
  issueDate: {
    type: DataTypes.DATE,
    allowNull: false
  },
  type: {
    type: DataTypes.STRING
  },
  verificationId: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false
  },
  blockchainHash: {
    type: DataTypes.STRING
  },
  blockchainTxHash: {
    type: DataTypes.STRING
  },
  certificateFile: {
    type: DataTypes.TEXT // Store base64 or URL
  },
  verifiedAt: {
    type: DataTypes.DATE
  }
}, {
  tableName: 'certificates',
  timestamps: true
});

module.exports = Certificate;
