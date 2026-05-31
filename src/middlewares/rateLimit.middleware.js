const rateLimit = require("express-rate-limit");

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const executionLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  message: {
    success: false,
    message: "Too many code runs. Please wait a minute and try again.",
  },
});

module.exports = {
  apiLimiter,
  executionLimiter,
};
