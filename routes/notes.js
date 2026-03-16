const express = require('express');
const { body, validationResult } = require('express-validator');
const Note = require('../models/Note');
const Lead = require('../models/Lead');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/notes/lead/:leadId
// @desc    Get all notes for a lead
// @access  Private
router.get('/lead/:leadId', protect, async (req, res) => {
  try {
    const notes = await Note.findAll({
      where: { leadId: req.params.leadId },
      include: [{ model: require('../models/User'), as: 'createdBy', attributes: ['id', 'username'] }],
      order: [['createdAt', 'DESC']]
    });
    res.json(notes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/notes
// @desc    Create a new note
// @access  Private
router.post('/', protect, [
  body('content').trim().notEmpty().withMessage('Note content is required'),
  body('leadId').notEmpty().withMessage('Lead ID is required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { content, leadId, isFollowUp, followUpDate } = req.body;

    const lead = await Lead.findByPk(leadId);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    const note = await Note.create({
      content,
      leadId,
      createdById: req.user.id,
      isFollowUp: isFollowUp || false,
      followUpDate
    });

    // If follow-up date is set, update lead's followUpDate
    if (followUpDate) {
      await lead.update({ followUpDate });
    }

    const populatedNote = await Note.findByPk(note.id, {
      include: [{ model: require('../models/User'), as: 'createdBy', attributes: ['id', 'username'] }]
    });

    res.status(201).json(populatedNote);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/notes/:id
// @desc    Delete a note
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const note = await Note.findByPk(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    await note.destroy();
    res.json({ message: 'Note removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
