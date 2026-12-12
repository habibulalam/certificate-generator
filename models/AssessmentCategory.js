const mongoose = require('mongoose');

const assessmentCategorySchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Category code is required'],
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Category title is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    maxMarks: {
      type: Number,
      required: [true, 'Maximum marks is required'],
      min: [1, 'Maximum marks must be at least 1'],
    },
    order: {
      type: Number,
      default: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

assessmentCategorySchema.index({ order: 1, createdAt: 1 });

module.exports = mongoose.model('AssessmentCategory', assessmentCategorySchema);
