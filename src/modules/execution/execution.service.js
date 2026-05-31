const Execution = require("./execution.model");
const { runCode } = require("./docker-runner");
const { getLanguage, listLanguages } = require("../language/language.config");
const ApiError = require("../../utils/ApiError");

async function executeCode({ language: languageId, code, stdin }, userId = null) {
  const language = getLanguage(languageId);
  if (!language) {
    throw new ApiError(400, "Unsupported language", {
      supportedLanguages: listLanguages(),
    });
  }

  const result = await runCode(language, code, stdin || "");

  const execution = await Execution.create({
    user: userId,
    language: language.id,
    code,
    stdin: stdin || "",
    ...result,
  });

  return {
    id: execution._id,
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
