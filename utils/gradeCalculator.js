const GRADE_SCALE = [
  { min: 90, grade: 'A+', label: 'Distinction · 优秀' },
  { min: 80, grade: 'A', label: 'Merit · 良好' },
  { min: 70, grade: 'A-', label: 'Credit · 合格' },
  { min: 60, grade: 'B+', label: 'Pass · 通过' },
  { min: 50, grade: 'B', label: 'Satisfactory · 尚可' },
  { min: 40, grade: 'C', label: 'Pass · 及格' },
  { min: 0, grade: 'F', label: 'Fail · 不及格' },
];

function getGradeFromPercentage(percentage) {
  const pct = Number(percentage) || 0;
  for (const tier of GRADE_SCALE) {
    if (pct >= tier.min) {
      return { grade: tier.grade, label: tier.label };
    }
  }
  return { grade: 'F', label: 'Fail · 不及格' };
}

function calculateCertificateGrade(scores = []) {
  let totalObtained = 0;
  let totalMax = 0;

  const normalizedScores = scores.map((item) => {
    const maxMarks = Math.max(0, Number(item.maxMarks) || 0);
    const rawObtained = Math.max(0, Number(item.marksObtained) || 0);
    const marksObtained = Math.min(rawObtained, maxMarks);
    totalObtained += marksObtained;
    totalMax += maxMarks;

    return {
      categoryId: item.categoryId || null,
      code: String(item.code || '').trim(),
      title: String(item.title || '').trim(),
      description: String(item.description || '').trim(),
      maxMarks,
      marksObtained,
    };
  });

  const percentage =
    totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
  const { grade, label } = getGradeFromPercentage(percentage);

  return {
    scores: normalizedScores,
    totalObtained: Number(totalObtained.toFixed(2)),
    totalMax: Number(totalMax.toFixed(2)),
    percentage,
    finalGrade: grade,
    finalGradeLabel: label,
  };
}

module.exports = {
  GRADE_SCALE,
  getGradeFromPercentage,
  calculateCertificateGrade,
};
