const { ApiError } = require('@src/utils');

const handleGlobalError = (err, req, res, next) => {
  if (err instanceof ApiError) {
    const msg =
      err.message != null && String(err.message).trim() !== '' ? err.message : 'Request failed';
    return res.status(err.statusCode).json({ error: msg });
  }

  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
};

module.exports = { handleGlobalError };
