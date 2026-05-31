const executionService = require("./execution.service");
const { listLanguages } = require("../language/language.config");
const ApiResponse = require("../../utils/ApiResponse");

async function execute(req, res, next) {
  try {
    const userId = req.user ? req.user.id : null;
    const result = await executionService.executeCode(req.body, userId);
    res.status(200).json(new ApiResponse(200, result, "Code executed"));
  } catch (error) {
    next(error);
  }
}

async function history(req, res, next) {
  try {
    const result = await executionService.getExecutionHistory(req.user.id, req.query.limit);
    res.status(200).json(new ApiResponse(200, { executions: result }));
  } catch (error) {
    next(error);
  }
}

function languages(_req, res) {
  res.status(200).json(new ApiResponse(200, { languages: listLanguages() }));
}

module.exports = {
  execute,
  history,
  languages,
};
