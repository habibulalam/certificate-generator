const express = require('express');
const Certificate = require('../models/Certificate');
const Settings = require('../models/Settings');
const { protect, authorize } = require('../middleware/auth');
const { calculateCertificateGrade } = require('../utils/gradeCalculator');

const router = express.Router();

function normalizeStudentId(rawId) {
  const cleaned = String(rawId || '').trim().toUpperCase();
  return cleaned.replace(/^CPR-YCS-BD-/, '');
}

function buildVerificationUrl(domain, certNo) {
  const base = String(domain || 'https://cpr-example.com')
    .trim()
    .replace(/\/+$/, '');
  return `${base}/verification/${certNo.toLowerCase()}`;
}

// PUBLIC: GET /api/certificates/verify/:code
router.get('/verify/:code', async (req, res, next) => {
  try {
    const rawCode = decodeURIComponent(req.params.code || '').trim().toUpperCase();
    if (!rawCode) {
      return res.status(400).json({ message: 'Certificate code is required.' });
    }

    const strippedId = normalizeStudentId(rawCode);
    const fullCertNo = `CPR-YCS-BD-${strippedId}`;

    const certificate = await Certificate.findOne({
      $or: [{ certificateNo: rawCode }, { certificateNo: fullCertNo }, { studentId: strippedId }],
    });

    if (!certificate) {
      return res.status(404).json({
        message: 'No matching certificate found. Please check the certificate code and try again.',
      });
    }

    res.json({ certificate });
  } catch (err) {
    next(err);
  }
});

// PROTECTED: GET /api/certificates (Admin & Enroller)
router.get('/', protect, async (req, res, next) => {
  try {
    const { q = '', hasGrade, verificationMode, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { certificateNo: regex },
        { studentId: regex },
        { studentName: regex },
        { courseName: regex },
      ];
    }

    if (hasGrade === 'true') filter.hasGrade = true;
    if (hasGrade === 'false') filter.hasGrade = false;
    if (verificationMode === 'qr' || verificationMode === 'contact') {
      filter.verificationMode = verificationMode;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [certificates, total] = await Promise.all([
      Certificate.find(filter)
        .populate('createdBy', 'name email role')
        .populate('updatedBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Certificate.countDocuments(filter),
    ]);

    res.json({
      certificates,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
});

// PROTECTED: GET /api/certificates/:id (Admin & Enroller)
router.get('/:id', protect, async (req, res, next) => {
  try {
    const certificate = await Certificate.findById(req.params.id)
      .populate('createdBy', 'name email role')
      .populate('updatedBy', 'name email role');
    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found.' });
    }
    res.json({ certificate });
  } catch (err) {
    next(err);
  }
});

// PROTECTED: POST /api/certificates (Admin & Enroller)
router.post('/', protect, async (req, res, next) => {
  try {
    const {
      studentId,
      studentName,
      gender,
      courseName,
      courseNameZh,
      courseDuration,
      trainingPeriod,
      issueDate,
      signatoryLabel,
      hasGrade,
      scores,
      verificationMode,
      verificationDomain,
      contactEmail,
    } = req.body;

    const normalizedId = normalizeStudentId(studentId);
    if (!normalizedId) {
      return res.status(400).json({ message: 'Student ID is required to generate a unique certificate number.' });
    }
    if (!studentName || !courseName || !courseDuration) {
      return res.status(400).json({
        message: 'Student name, course name, and course duration are required.',
      });
    }

    const certificateNo = `CPR-YCS-BD-${normalizedId}`;
    const duplicate = await Certificate.findOne({
      $or: [{ certificateNo }, { studentId: normalizedId }],
    });
    if (duplicate) {
      return res.status(409).json({
        message: `Certificate number ${certificateNo} already exists. Each student ID must be unique.`,
      });
    }

    const globalSettings = await Settings.findOne({ key: 'global' });
    const domain =
      verificationDomain ||
      globalSettings?.verificationDomain ||
      process.env.DEFAULT_VERIFICATION_DOMAIN ||
      'https://cpr-example.com';
    const email =
      contactEmail ||
      globalSettings?.contactEmail ||
      process.env.DEFAULT_CONTACT_EMAIL ||
      'verify@cpr-example.com';

    const mode = verificationMode === 'contact' ? 'contact' : 'qr';
    const verificationUrl = mode === 'qr' ? buildVerificationUrl(domain, certificateNo) : '';

    let gradePayload = {
      scores: [],
      totalObtained: 0,
      totalMax: 0,
      percentage: 0,
      finalGrade: '',
      finalGradeLabel: '',
    };

    if (Boolean(hasGrade)) {
      gradePayload = calculateCertificateGrade(scores || []);
    }

    const certificate = await Certificate.create({
      studentId: normalizedId,
      certificateNo,
      studentName: String(studentName).trim(),
      gender: gender === 'Female' ? 'Female' : 'Male',
      courseName: String(courseName).trim(),
      courseNameZh: String(courseNameZh || '').trim(),
      courseDuration: String(courseDuration).trim(),
      trainingPeriod: String(trainingPeriod || '').trim(),
      issueDate: issueDate ? new Date(issueDate) : new Date(),
      signatoryLabel: String(signatoryLabel || 'Authorized Signature').trim(),
      hasGrade: Boolean(hasGrade),
      ...gradePayload,
      verificationMode: mode,
      verificationDomain: domain,
      verificationUrl,
      contactEmail: mode === 'contact' ? String(email).trim() : '',
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    res.status(201).json({ certificate });
  } catch (err) {
    next(err);
  }
});

// PROTECTED: PUT /api/certificates/:id (Admin & Enroller)
router.put('/:id', protect, async (req, res, next) => {
  try {
    const existing = await Certificate.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Certificate not found.' });
    }

    const {
      studentId,
      studentName,
      gender,
      courseName,
      courseNameZh,
      courseDuration,
      trainingPeriod,
      issueDate,
      signatoryLabel,
      hasGrade,
      scores,
      verificationMode,
      verificationDomain,
      contactEmail,
    } = req.body;

    if (studentId !== undefined) {
      const normalizedId = normalizeStudentId(studentId);
      if (!normalizedId) {
        return res.status(400).json({ message: 'Student ID cannot be empty.' });
      }
      const nextCertNo = `CPR-YCS-BD-${normalizedId}`;
      if (nextCertNo !== existing.certificateNo) {
        const dup = await Certificate.findOne({
          _id: { $ne: existing._id },
          $or: [{ certificateNo: nextCertNo }, { studentId: normalizedId }],
        });
        if (dup) {
          return res.status(409).json({
            message: `Certificate number ${nextCertNo} is already assigned to another student.`,
          });
        }
        existing.studentId = normalizedId;
        existing.certificateNo = nextCertNo;
      }
    }

    if (studentName !== undefined) existing.studentName = String(studentName).trim();
    if (gender !== undefined) existing.gender = gender === 'Female' ? 'Female' : 'Male';
    if (courseName !== undefined) existing.courseName = String(courseName).trim();
    if (courseNameZh !== undefined) existing.courseNameZh = String(courseNameZh).trim();
    if (courseDuration !== undefined) existing.courseDuration = String(courseDuration).trim();
    if (trainingPeriod !== undefined) existing.trainingPeriod = String(trainingPeriod).trim();
    if (issueDate !== undefined) existing.issueDate = new Date(issueDate);
    if (signatoryLabel !== undefined) existing.signatoryLabel = String(signatoryLabel).trim();

    if (hasGrade !== undefined) {
      existing.hasGrade = Boolean(hasGrade);
    }

    if (existing.hasGrade) {
      const gradePayload = calculateCertificateGrade(
        scores !== undefined ? scores : existing.scores
      );
      existing.scores = gradePayload.scores;
      existing.totalObtained = gradePayload.totalObtained;
      existing.totalMax = gradePayload.totalMax;
      existing.percentage = gradePayload.percentage;
      existing.finalGrade = gradePayload.finalGrade;
      existing.finalGradeLabel = gradePayload.finalGradeLabel;
    } else {
      existing.scores = [];
      existing.totalObtained = 0;
      existing.totalMax = 0;
      existing.percentage = 0;
      existing.finalGrade = '';
      existing.finalGradeLabel = '';
    }

    if (verificationMode !== undefined) {
      existing.verificationMode = verificationMode === 'contact' ? 'contact' : 'qr';
    }
    if (verificationDomain !== undefined) {
      existing.verificationDomain = String(verificationDomain).trim().replace(/\/+$/, '');
    }
    if (existing.verificationMode === 'qr') {
      existing.verificationUrl = buildVerificationUrl(
        existing.verificationDomain,
        existing.certificateNo
      );
      existing.contactEmail = '';
    } else {
      existing.verificationUrl = '';
      if (contactEmail !== undefined) {
        existing.contactEmail = String(contactEmail).trim();
      }
    }

    existing.updatedBy = req.user._id;
    await existing.save();

    res.json({ certificate: existing });
  } catch (err) {
    next(err);
  }
});

// ADMIN ONLY: DELETE /api/certificates/:id
router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const deleted = await Certificate.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Certificate not found.' });
    }
    res.json({ message: 'Certificate deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
