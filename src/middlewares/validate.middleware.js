const ApiError = require("../utils/ApiError");

function validate(requiredFields) {
  return (req, _res, next) => {
    const missing = requiredFields.filter((field) => {
      const value = req.body[field];
      return value === undefined || value === null || value === "";
    });

    if (missing.length) {
      next(new ApiError(400, "Missing required fields", { missing }));
      return;
    }

    next();
  };
}

module.exports = validate;
