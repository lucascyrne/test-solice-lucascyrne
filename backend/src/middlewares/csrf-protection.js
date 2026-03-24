const { env } = require('@src/config');
const { ApiError, verifyToken, generateCsrfHmacHash } = require('@src/utils');

const BEARER_PREFIX_lower = 'bearer ';

const getAccessTokenStringForCsrf = (req) => {
  if (req.cookies?.accessToken) {
    return req.cookies.accessToken;
  }
  const raw = req.headers?.authorization;
  if (typeof raw !== 'string') {
    return null;
  }
  const authHeader = raw.trim();
  if (authHeader.toLowerCase().startsWith(BEARER_PREFIX_lower)) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const csrfProtection = (req, res, next) => {
  const csrfToken = req.headers['x-csrf-token'];
  const accessToken = getAccessTokenStringForCsrf(req);

  if (!csrfToken || typeof csrfToken !== 'string') {
    throw new ApiError(400, 'Invalid csrf token');
  }

  const decodedAccessToken = verifyToken(accessToken, env.JWT_ACCESS_TOKEN_SECRET);
  if (!decodedAccessToken || !decodedAccessToken.csrf_hmac) {
    throw new ApiError(400, 'Invalid csrf token');
  }

  const hmacHashedCsrf = generateCsrfHmacHash(csrfToken);
  if (decodedAccessToken.csrf_hmac !== hmacHashedCsrf) {
    throw new ApiError(403, 'Forbidden. CSRF token mismatch');
  }

  next();
};

module.exports = { csrfProtection };
