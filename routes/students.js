const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const Education = require('../models/Education');
const Certificate = require('../models/Certificate');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'certchain_secret_2024';

// Middleware to verify token
const authMiddleware = (req, res, next) => {
  const token = req.headers['authorization'];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token.split(' ')[1], JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Register new student
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;
    
    // Check if student already exists
    const existingStudent = await Student.findOne({ where: { email } });
    if (existingStudent) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    
    // Create student (password will be hashed by beforeCreate hook)
    const student = await Student.create({
      name,
      email,
      password,
      phone,
      address
    });
    
    // Generate token
    const token = jwt.sign({ id: student.id, email: student.email }, JWT_SECRET, {
      expiresIn: '7d'
    });
    
    res.status(201).json({
      message: 'Registration successful',
      student: {
        id: student.id,
        name: student.name,
        email: student.email
      },
      token
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Student login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const student = await Student.findOne({ where: { email } });
    if (!student) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const isValidPassword = await student.matchPassword(password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign({ id: student.id, email: student.email }, JWT_SECRET, {
      expiresIn: '7d'
    });
    
    res.json({
      message: 'Login successful',
      student: {
        id: student.id,
        name: student.name,
        email: student.email
      },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get student profile
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const student = await Student.findByPk(req.userId, {
      attributes: { exclude: ['password'] }
    });
    
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    
    // Get related data
    const education = await Education.findAll({ 
      where: { studentId: student.id } 
    });
    
    const certificates = await Certificate.findAll({ 
      where: { studentId: student.id } 
    });
    
    res.json({
      student,
      education,
      certificates
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// Update student profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, phone, address, photo } = req.body;
    
    const student = await Student.findByPk(req.userId);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    
    await student.update({ name, phone, address, photo });
    
    res.json({ message: 'Profile updated', student });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Add education
router.post('/education', authMiddleware, async (req, res) => {
  try {
    const education = await Education.create({
      ...req.body,
      studentId: req.userId
    });
    
    res.status(201).json({ message: 'Education added', education });
  } catch (error) {
    console.error('Add education error:', error);
    res.status(500).json({ error: 'Failed to add education' });
  }
});

// Delete education
router.delete('/education/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    await Education.destroy({ where: { id, studentId: req.userId } });
    res.json({ message: 'Education deleted' });
  } catch (error) {
    console.error('Delete education error:', error);
    res.status(500).json({ error: 'Failed to delete education' });
  }
});

// Add certificate
router.post('/certificates', authMiddleware, async (req, res) => {
  try {
    const { name, issuer, issueDate, type, description, certificateFile } = req.body;
    
    // Generate verification ID
    const verificationId = 'CERT-' + Date.now().toString(36).toUpperCase();
    const blockchainHash = '0x' + Math.random().toString(16).slice(2) + Date.now().toString(16);
    
    // Call Blockchain API to store certificate
    let blockchainTxHash = null;
    try {
      const blockchainResponse = await fetch('https://api.dhxvFpz3ibgTY8SsE0Uus6.com/api/certificates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer dhvFpz3ibgTY8SsE0Uus6`
        },
        body: JSON.stringify({
          certificateId: verificationId,
          name,
          issuer,
          issueDate,
          studentId: req.userId,
          hash: blockchainHash
        })
      });
      
      if (blockchainResponse.ok) {
        const blockchainData = await blockchainResponse.json();
        blockchainTxHash = blockchainData.transactionHash || blockchainData.txHash;
      }
    } catch (blockchainError) {
      console.log('Blockchain API not available, using local hash');
    }
    
    // Save to database
    const certificate = await Certificate.create({
      studentId: req.userId,
      name,
      issuer,
      issueDate,
      type,
      description,
      certificateFile,
      verificationId,
      blockchainHash,
      blockchainTxHash,
      verifiedAt: new Date()
    });
    
    res.status(201).json({
      message: 'Certificate added',
      certificate
    });
  } catch (error) {
    console.error('Add certificate error:', error);
    res.status(500).json({ error: 'Failed to add certificate' });
  }
});

// Get all certificates for a student
router.get('/certificates', authMiddleware, async (req, res) => {
  try {
    const certificates = await Certificate.findAll({
      where: { studentId: req.userId }
    });
    
    res.json({ certificates });
  } catch (error) {
    console.error('Get certificates error:', error);
    res.status(500).json({ error: 'Failed to get certificates' });
  }
});

// Delete certificate
router.delete('/certificates/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    await Certificate.destroy({ where: { id, studentId: req.userId } });
    res.json({ message: 'Certificate deleted' });
  } catch (error) {
    console.error('Delete certificate error:', error);
    res.status(500).json({ error: 'Failed to delete certificate' });
  }
});

// Verify certificate (public endpoint)
router.get('/verify/:verificationId', async (req, res) => {
  try {
    const { verificationId } = req.params;
    
    // Try to find with association first
    let certificate = await Certificate.findOne({
      where: { verificationId },
      include: [{ model: Student, as: 'student', attributes: ['name'] }]
    });
    
    // If not found with association, try without
    if (!certificate) {
      certificate = await Certificate.findOne({
        where: { verificationId }
      });
    }
    
    if (!certificate) {
      return res.status(404).json({ 
        valid: false, 
        error: 'Certificate not found' 
      });
    }
    
    res.json({
      valid: true,
      certificate: {
        name: certificate.name,
        issuer: certificate.issuer,
        issueDate: certificate.issueDate,
        type: certificate.type,
        studentName: certificate.student ? certificate.student.name : 'Unknown',
        verificationId: certificate.verificationId,
        blockchainHash: certificate.blockchainHash,
        blockchainTxHash: certificate.blockchainTxHash,
        certificateFile: certificate.certificateFile,
        verifiedAt: certificate.verifiedAt
      }
    });
  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// Get all students
router.get('/all', async (req, res) => {
  try {
    const students = await Student.findAll({
      attributes: { exclude: ['password'] }
    });
    
    res.json({ students });
  } catch (error) {
    console.error('Get all students error:', error);
    res.status(500).json({ error: 'Failed to get students' });
  }
});

module.exports = router;
