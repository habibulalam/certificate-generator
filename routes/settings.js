const express = require('express');
const Settings = require('../models/Settings');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

async function getOrCreateSettings() {
  let settings = await Settings.findOne({ key: 'global' });
  if (!settings) {
    settings = await Settings.create({
      key: 'global',
      verificationDomain: process.env.DEFAULT_VERIFICATION_DOMAIN || 'https://cpr-example.com',
      contactEmail: process.env.DEFAULT_CONTACT_EMAIL || 'verify@cpr-example.com',
    });
  }
  return settings;
}

// GET /api/settings (public/auth - needed for defaults & verification domain)
router.get('/', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

// PUT /api/settings (admin only)
router.put('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const {
      verificationDomain,
      contactEmail,
      defaultCourseName,
      defaultCourseDuration,
      defaultSignatory,
    } = req.body;

    if (verificationDomain !== undefined) {
      settings.verificationDomain = String(verificationDomain).trim().replace(/\/+$/, '');
    }
    if (contactEmail !== undefined) settings.contactEmail = String(contactEmail).trim();
    if (defaultCourseName !== undefined) settings.defaultCourseName = String(defaultCourseName).trim();
    if (defaultCourseDuration !== undefined) settings.defaultCourseDuration = String(defaultCourseDuration).trim();
    if (defaultSignatory !== undefined) settings.defaultSignatory = String(defaultSignatory).trim();

    await settings.save();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
