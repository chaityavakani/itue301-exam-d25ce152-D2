function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.name === 'ValidationError') {
    console.warn('[REQUEST_ERROR] Mongoose validation failed.');
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: Object.entries(error.errors).map(([field, item]) =>
        field === 'password' ? 'Password does not meet the requirements.' : item.message,
      ),
    });
  }
  if (error.code === 11000) {
    console.warn('[REQUEST_ERROR] Duplicate key.');
    const field = Object.keys(error.keyPattern || {})[0] || 'Value';
    return res.status(409).json({
      success: false,
      message: `${field} already exists.`,
    });
  }
  if (error.name === 'CastError') {
    console.warn('[REQUEST_ERROR] Invalid database identifier.');
    return res.status(400).json({
      success: false,
      message: `Invalid ${error.path || 'value'}.`,
    });
  }
  if (error.status === 400) {
    console.warn('[REQUEST_ERROR] Invalid request body.');
    return res.status(400).json({ success: false, message: 'Invalid request body.' });
  }
  console.error('[ERROR]', error.name || 'Unknown error');
  return res.status(500).json({ success: false, message: 'Internal server error.' });
}

module.exports = errorHandler;
