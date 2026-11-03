const express = require("express");
const authController = require("./auth.controller");
const validate = require("../../middlewares/validate.middleware");
const authMiddleware = require("../../middlewares/auth.middleware");
const databaseMiddleware = require("../../middlewares/database.middleware");

const router = express.Router();

router.use(databaseMiddleware);

router.post(
  "/register",
  validate(["name", "email", "password"]),
  authController.register
);
router.post("/login", validate(["email", "password"]), authController.login);
router.get("/me", authMiddleware, authController.me);

module.exports = router;
