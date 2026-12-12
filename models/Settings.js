const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    verificationDomain: {
      type: String,
      default: 'https://cpr-example.com',
      trim: true,
    },
    contactEmail: {
      type: String,
      default: 'verify@cpr-example.com',
      trim: true,
    },
    defaultCourseName: {
      type: String,
      default: 'Android Basic to Advance Course',
      trim: true,
    },
    defaultCourseDuration: {
      type: String,
      default: '3 Months',
      trim: true,
    },
    defaultSignatory: {
      type: String,
      default: 'Authorized Signature',
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
