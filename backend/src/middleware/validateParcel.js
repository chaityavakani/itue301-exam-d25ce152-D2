const SERVICES = new Set(['standard', 'express']);

function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  const weight = Number(weightKg);
  if (
    !req.body ||
    typeof originHubId !== 'string' ||
    !originHubId.trim() ||
    typeof destinationCity !== 'string' ||
    !destinationCity.trim() ||
    !Number.isFinite(weight) ||
    weight < 0.1 ||
    weight > 30 ||
    (serviceType !== undefined && !SERVICES.has(serviceType))
  ) {
    return res.status(400).json({
      success: false,
      message: 'Provide an origin hub, destination city, weight from 0.1 to 30 kg, and a valid service type.',
    });
  }
  req.body.weightKg = weight;
  return next();
}

module.exports = validateParcel;
