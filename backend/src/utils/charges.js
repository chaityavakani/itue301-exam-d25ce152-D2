function calculateParcelCharge(weightKg, serviceType) {
  const serviceMultiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round((50 + 20 * weightKg) * serviceMultiplier);
}

module.exports = calculateParcelCharge;
