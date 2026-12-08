const SERVICES = new Set(['standard', 'express']);

function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  const weight = Number(weightKg);
  if (
    typeof originHubId !== 'string' ||
    !originHubId.trim() ||
    typeof destinationCity !== 'string' ||
    !destinationCity.trim() ||
    !Number.isFinite(weight) ||
    (serviceType !== undefined && !SERVICES.has(serviceType))
  ) {
    return res.status(400).json({
      success: false,
      message: 'Provide an origin hub, destination city, valid weight, and service type.',
    });
  }
  req.body.weightKg = weight;
  return next();
}

module.exports = validateParcel;
