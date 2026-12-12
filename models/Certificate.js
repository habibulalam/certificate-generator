const mongoose = require('mongoose');

const scoreSnapshotSchema = new mongoose.Schema(
  {
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AssessmentCategory',
      default: null,
    },
    code: { type: String, trim: true, default: '' },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    maxMarks: { type: Number, required: true, min: 0 },
    marksObtained: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const certificateSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      required: [true, 'Student ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    certificateNo: {
      type: String,
      required: [true, 'Certificate number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    studentName: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
    },
    gender: {
      type: String,
      enum: ['Male', 'Female'],
      default: 'Male',
    },
    courseName: {
      type: String,
      required: [true, 'Course name is required'],
      trim: true,
    },
    courseNameZh: {
      type: String,
      trim: true,
      default: '',
    },
    courseDuration: {
      type: String,
      required: [true, 'Course duration is required'],
      trim: true,
    },
    trainingPeriod: {
      type: String,
      trim: true,
      default: '',
    },
    issueDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    signatoryLabel: {
      type: String,
      trim: true,
      default: 'Authorized Signature',
    },
    hasGrade: {
      type: Boolean,
      default: true,
    },
    scores: {
      type: [scoreSnapshotSchema],
      default: [],
    },
    totalObtained: {
      type: Number,
      default: 0,
    },
    totalMax: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    finalGrade: {
      type: String,
      trim: true,
      default: '',
    },
    finalGradeLabel: {
      type: String,
      trim: true,
      default: '',
    },
    verificationMode: {
      type: String,
      enum: ['qr', 'contact'],
      default: 'qr',
    },
    verificationDomain: {
      type: String,
      trim: true,
      default: 'https://cpr-example.com',
    },
    verificationUrl: {
      type: String,
      trim: true,
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      default: 'verify@cpr-example.com',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

certificateSchema.index({ studentName: 'text', courseName: 'text', certificateNo: 'text' });

module.exports = mongoose.model('Certificate', certificateSchema);
