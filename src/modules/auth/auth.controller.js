const authService = require("./auth.service");
const ApiResponse = require("../../utils/ApiResponse");

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    res.status(201).json(new ApiResponse(201, result, "Registered successfully"));
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    res.status(200).json(new ApiResponse(200, result, "Logged in successfully"));
  } catch (error) {
    next(error);
  }
}

async function me(req, res) {
  res.status(200).json(new ApiResponse(200, { user: req.user }));
}

module.exports = {
  register,
  login,
  me,
};
