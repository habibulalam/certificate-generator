const express = require('express');
const AssessmentCategory = require('../models/AssessmentCategory');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/categories (authenticated admin or enroller)
router.get('/', protect, async (req, res, next) => {
  try {
    const includeInactive = req.query.all === 'true' && req.user.role === 'admin';
    const filter = includeInactive ? {} : { isActive: true };
    const categories = await AssessmentCategory.find(filter).sort({ order: 1, createdAt: 1 });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

// POST /api/categories (admin only)
router.post('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { code, title, description, maxMarks, order, isActive } = req.body;
    if (!title || maxMarks === undefined) {
      return res.status(400).json({ message: 'Category title and maximum marks are required.' });
    }

    const count = await AssessmentCategory.countDocuments();
    const nextOrder = order !== undefined ? Number(order) : count + 1;
    const categoryCode = code ? String(code).trim() : String(nextOrder).padStart(2, '0');

    const category = await AssessmentCategory.create({
      code: categoryCode,
      title: String(title).trim(),
      description: String(description || '').trim(),
      maxMarks: Number(maxMarks),
      order: nextOrder,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
});

// PUT /api/categories/:id (admin only)
router.put('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { code, title, description, maxMarks, order, isActive } = req.body;
    const category = await AssessmentCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Assessment category not found.' });
    }

    if (code !== undefined) category.code = String(code).trim();
    if (title !== undefined) category.title = String(title).trim();
    if (description !== undefined) category.description = String(description).trim();
    if (maxMarks !== undefined) category.maxMarks = Number(maxMarks);
    if (order !== undefined) category.order = Number(order);
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    await category.save();
    res.json({ category });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/categories/:id (admin only)
router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const deleted = await AssessmentCategory.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Assessment category not found.' });
    }
    res.json({ message: 'Assessment category deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
