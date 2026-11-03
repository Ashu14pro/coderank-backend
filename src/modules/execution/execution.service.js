const Execution = require("./execution.model");
const { runCode } = require("./docker-runner");
const { getLanguage, listLanguages } = require("../language/language.config");
const ApiError = require("../../utils/ApiError");
const connectDB = require("../../config/db");
const env = require("../../config/env");
const logger = require("../../utils/logger");

async function executeCode({ language: languageId, code, stdin }, userId = null) {
  const language = getLanguage(languageId);
  if (!language) {
    throw new ApiError(400, "Unsupported language", {
      supportedLanguages: listLanguages(),
    });
  }

  const result = await runCode(language, code, stdin || "");

  let executionId = null;

  if (env.mongoUri) {
    try {
      await connectDB();
      const execution = await Execution.create({
        user: userId,
        language: language.id,
        code,
        stdin: stdin || "",
        ...result,
      });
      executionId = execution._id;
    } catch (error) {
      logger.warn("Execution completed but could not be persisted", {
        message: error.message,
      });
    }
  }

  return {
    ...(executionId ? { id: executionId } : {}),
    language: language.id,
    ...result,
  };
}

async function getExecutionHistory(userId, limit = 20) {
  return Execution.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 20, 100))
    .select("-code")
    .lean();
}

module.exports = {
  executeCode,
  getExecutionHistory,
};
