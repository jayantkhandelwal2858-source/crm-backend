const express = require('express');
const { body, validationResult } = require('express-validator');
const { Op } = require('sequelize');
const Lead = require('../models/Lead');
const Note = require('../models/Note');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/leads
// @desc    Get all leads
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { status, source, search } = req.query;
    const where = {};

    if (status) {
      where.status = status;
    }
    if (source) {
      where.source = source;
    }
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { company: { [Op.like]: `%${search}%` } }
      ];
    }

    const leads = await Lead.findAll({
      where,
      include: [{ model: require('../models/User'), as: 'assignedTo', attributes: ['id', 'username', 'email'] }],
      order: [['createdAt', 'DESC']]
    });
    res.json(leads);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/leads/:id
// @desc    Get single lead
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const lead = await Lead.findByPk(req.params.id, {
      include: [
        { model: require('../models/User'), as: 'assignedTo', attributes: ['id', 'username', 'email'] },
        { 
          model: Note, 
          as: 'notes',
          include: [{ model: require('../models/User'), as: 'createdBy', attributes: ['id', 'username'] }]
        }
      ]
    });

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    res.json(lead);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/leads
// @desc    Create a new lead
// @access  Private
router.post('/', protect, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Please include a valid email')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { name, email, phone, company, source, value } = req.body;

    const lead = await Lead.create({
      name,
      email,
      phone,
      company,
      source: source || 'website',
      value: value || 0,
      assignedToId: req.user.id
    });

    const leadWithUser = await Lead.findByPk(lead.id, {
      include: [{ model: require('../models/User'), as: 'assignedTo', attributes: ['id', 'username', 'email'] }]
    });

    res.status(201).json(leadWithUser);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/leads/:id
// @desc    Update a lead
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const lead = await Lead.findByPk(req.params.id);

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    const { name, email, phone, company, source, status, value, followUpDate } = req.body;

    await lead.update({
      name,
      email,
      phone,
      company,
      source,
      status,
      value,
      followUpDate
    });

    const updatedLead = await Lead.findByPk(lead.id, {
      include: [{ model: require('../models/User'), as: 'assignedTo', attributes: ['id', 'username', 'email'] }]
    });

    res.json(updatedLead);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/leads/:id/status
// @desc    Update lead status
// @access  Private
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['new', 'contacted', 'qualified', 'proposal', 'converted', 'lost'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const lead = await Lead.findByPk(req.params.id);

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    await lead.update({ status });

    const updatedLead = await Lead.findByPk(lead.id, {
      include: [{ model: require('../models/User'), as: 'assignedTo', attributes: ['id', 'username', 'email'] }]
    });

    res.json(updatedLead);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/leads/:id
// @desc    Delete a lead
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const lead = await Lead.findByPk(req.params.id);

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    // Delete associated notes first
    await Note.destroy({ where: { leadId: lead.id } });
    
    await lead.destroy();
    res.json({ message: 'Lead removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/leads/stats/dashboard
// @desc    Get lead statistics
// @access  Private
router.get('/stats/dashboard', protect, async (req, res) => {
  try {
    const totalLeads = await Lead.count();
    const newLeads = await Lead.count({ where: { status: 'new' } });
    const contactedLeads = await Lead.count({ where: { status: 'contacted' } });
    const convertedLeads = await Lead.count({ where: { status: 'converted' } });
    const lostLeads = await Lead.count({ where: { status: 'lost' } });
    
    const leads = await Lead.findAll({ attributes: ['value'] });
    const totalValue = leads.reduce((sum, lead) => sum + parseFloat(lead.value || 0), 0);

    res.json({
      totalLeads,
      newLeads,
      contactedLeads,
      convertedLeads,
      lostLeads,
      totalValue
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
