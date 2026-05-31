const jwt = require("jsonwebtoken");
const User = require("../modules/auth/user.model");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");
const { sanitizeUser } = require("../modules/auth/auth.service");

async function authMiddleware(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      throw new ApiError(401, "Authentication token is required");
    }

    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub);
    if (!user) {
      throw new ApiError(401, "User no longer exists");
    }

    req.user = sanitizeUser(user);
    next();
  } catch (error) {
    next(error.statusCode ? error : new ApiError(401, "Invalid or expired token"));
  }
}

async function optionalAuthMiddleware(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      next();
      return;
    }

    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub);
    if (user) {
      req.user = sanitizeUser(user);
    }

    next();
  } catch (_error) {
    next();
  }
}

module.exports = authMiddleware;
module.exports.optionalAuthMiddleware = optionalAuthMiddleware;
