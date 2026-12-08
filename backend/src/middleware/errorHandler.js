function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  console.error('[ERROR]', error.message);
  return res.status(500).json({ success: false, message: 'Internal server error.' });
}

module.exports = errorHandler;
