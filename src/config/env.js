require("dotenv").config({ quiet: true });

const isVercel = Boolean(process.env.VERCEL);

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5000),
  isVercel,
  mongoUri: process.env.MONGO_URI || (isVercel ? "" : "mongodb://127.0.0.1:27017/coderank"),
  jwtSecret: process.env.JWT_SECRET || "change_me_in_env",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientOrigin: process.env.CLIENT_ORIGIN || "*",
  executionMode: process.env.EXECUTION_MODE || (isVercel ? "vercel" : "local"),
  vercelSandboxRegion: process.env.VERCEL_SANDBOX_REGION || "bom1",
  dockerNetworkDisabled: process.env.DOCKER_NETWORK_DISABLED !== "false",
  executionTimeoutMs: Number(process.env.EXECUTION_TIMEOUT_MS || 5000),
  dockerImagePullTimeoutMs: Number(process.env.DOCKER_IMAGE_PULL_TIMEOUT_MS || 180000),
  executionMemory: process.env.EXECUTION_MEMORY || "128m",
  executionCpus: process.env.EXECUTION_CPUS || "0.5",
};

module.exports = env;
