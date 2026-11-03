const express = require("express");
const executionController = require("./execution.controller");
const validate = require("../../middlewares/validate.middleware");
const authMiddleware = require("../../middlewares/auth.middleware");
const databaseMiddleware = require("../../middlewares/database.middleware");
const { optionalAuthMiddleware } = require("../../middlewares/auth.middleware");
const { executionLimiter } = require("../../middlewares/rateLimit.middleware");

const router = express.Router();

router.get("/languages", executionController.languages);
router.post(
  "/run",
  executionLimiter,
  optionalAuthMiddleware,
  validate(["language", "code"]),
  executionController.execute
);
router.get("/history", databaseMiddleware, authMiddleware, executionController.history);

module.exports = router;
