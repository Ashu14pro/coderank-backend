const path = require("path");
const env = require("./env");

const dockerConfig = {
  tempDir: path.resolve(__dirname, "../../temp"),
  timeoutMs: env.executionTimeoutMs,
  imagePullTimeoutMs: env.dockerImagePullTimeoutMs,
  memory: env.executionMemory,
  cpus: env.executionCpus,
  networkDisabled: env.dockerNetworkDisabled,
};

module.exports = dockerConfig;
