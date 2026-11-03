const connectDB = require("../config/db");
const ApiError = require("../utils/ApiError");

async function databaseMiddleware(_req, _res, next) {
  try {
    await connectDB();
    next();
  } catch (_error) {
    next(new ApiError(503, "Database is not configured or unavailable"));
  }
}

module.exports = databaseMiddleware;
