const jwt = require('jsonwebtoken');
const { ApiError } = require('@src/utils');
const { env } = require('@src/config');

const BEARER_PREFIX = 'Bearer ';

const getAccessTokenFromRequest = (req) => {
  const fromCookie = req.cookies?.accessToken;
  if (fromCookie) {
    return { token: fromCookie, fromCookie: true };
  }
  const authHeader = req.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith(BEARER_PREFIX)) {
    const token = authHeader.slice(BEARER_PREFIX.length).trim();
    if (token) {
      return { token, fromCookie: false };
    }
  }
  return { token: null, fromCookie: false };
};

const authenticateToken = (req, res, next) => {
  const { token: accessToken, fromCookie } = getAccessTokenFromRequest(req);
  const refreshTokenCookie = req.cookies?.refreshToken;

  if (!accessToken) {
    throw new ApiError(401, 'Unauthorized. Please provide valid tokens.');
  }

  if (fromCookie && !refreshTokenCookie) {
    throw new ApiError(401, 'Unauthorized. Please provide valid refresh token.');
  }

  jwt.verify(accessToken, env.JWT_ACCESS_TOKEN_SECRET, (err, user) => {
    if (err) {
      throw new ApiError(401, 'Unauthorized. Please provide valid access token.');
    }

    if (!fromCookie) {
      req.user = user;
      return next();
    }

    jwt.verify(refreshTokenCookie, env.JWT_REFRESH_TOKEN_SECRET, (errRefresh, refreshPayload) => {
      if (errRefresh) {
        throw new ApiError(401, 'Unauthorized. Please provide valid refresh token.');
      }

      req.user = user;
      req.refreshToken = refreshPayload;
      next();
    });
  });
};

module.exports = { authenticateToken };
