const fs = require("fs/promises");
const path = require("path");
const { spawn } = require("child_process");
const { randomUUID } = require("crypto");
const dockerConfig = require("../../config/docker");
const env = require("../../config/env");
const ApiError = require("../../utils/ApiError");

function killProcessTree(child) {
  if (process.platform === "win32" && child.pid) {
    spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], { windowsHide: true });
    return;
  }

  child.kill("SIGKILL");
}

function runDockerCommand(args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn("docker", args, { windowsHide: true });
    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = options.timeoutMs
      ? setTimeout(() => {
          timedOut = true;
          killProcessTree(child);
        }, options.timeoutMs)
      : null;

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      if (timer) clearTimeout(timer);
      reject(error);
    });

    child.on("close", (exitCode) => {
      if (timer) clearTimeout(timer);
      resolve({ stdout, stderr, exitCode, timedOut });
    });

    if (options.stdin) {
      child.stdin.write(options.stdin);
    }
    child.stdin.end();
  });
}

async function ensureDockerImage(image) {
  const inspect = await runDockerCommand(["image", "inspect", image]).catch((error) => {
    throw new ApiError(500, "Docker is not running or not available", error.message);
  });

  if (inspect.exitCode === 0) {
    return;
  }

  const pull = await runDockerCommand(["pull", image], {
    timeoutMs: dockerConfig.imagePullTimeoutMs,
  }).catch((error) => {
    throw new ApiError(500, "Docker image pull failed to start", error.message);
  });

  if (pull.timedOut) {
    throw new ApiError(
      503,
      `Docker image ${image} is still downloading. Run again after it finishes or pull it manually.`,
      { command: `docker pull ${image}` }
    );
  }

  if (pull.exitCode !== 0) {
    throw new ApiError(503, `Docker image ${image} is not available`, {
      command: `docker pull ${image}`,
      stderr: pull.stderr.trim(),
    });
  }
}

async function runInDocker(language, code, stdin = "") {
  await ensureDockerImage(language.image);

  const runId = randomUUID();
  const runDir = path.join(dockerConfig.tempDir, runId);
  const sourcePath = path.join(runDir, language.fileName);

  await fs.mkdir(runDir, { recursive: true });
  await fs.writeFile(sourcePath, code, "utf8");

  const args = [
    "run",
    "--rm",
    "-i",
    "--memory",
    dockerConfig.memory,
    "--cpus",
    dockerConfig.cpus,
    "--workdir",
    "/workspace",
    "-v",
    `${runDir}:/workspace`,
  ];

  if (dockerConfig.networkDisabled) {
    args.push("--network", "none");
  }

  args.push(language.image, ...language.command);

  const startedAt = Date.now();

  try {
    const result = await runDockerCommand(args, {
      stdin,
      timeoutMs: dockerConfig.timeoutMs,
    });

    const durationMs = Date.now() - startedAt;

    if (result.timedOut) {
      return {
        stdout: result.stdout,
        stderr: result.stderr,
        status: "timeout",
        exitCode: null,
        durationMs,
        error: `Execution exceeded ${dockerConfig.timeoutMs}ms`,
        runner: "docker",
      };
    }

    return {
      stdout: result.stdout,
      stderr: result.stderr,
      status: result.exitCode === 0 ? "success" : "runtime_error",
      exitCode: result.exitCode,
      durationMs,
      error: result.exitCode === 0 ? "" : "Process exited with an error",
      runner: "docker",
    };
  } finally {
    await fs.rm(runDir, { recursive: true, force: true });
  }
}

async function runLocally(language, code, stdin = "") {
  if (!language.localCommand) {
    throw new ApiError(500, `Local runner is not configured for ${language.id}`);
  }

  const runId = randomUUID();
  const runDir = path.join(dockerConfig.tempDir, runId);
  const sourcePath = path.join(runDir, language.fileName);
  const [command, ...args] = language.localCommand;
  const startedAt = Date.now();

  await fs.mkdir(runDir, { recursive: true });
  await fs.writeFile(sourcePath, code, "utf8");

  try {
    if (language.localBuildCommand) {
      const [buildCommand, ...buildArgs] = language.localBuildCommand;
      const buildResult = await runLocalProcess(buildCommand, buildArgs, runDir, "");

      if (buildResult.timedOut || buildResult.exitCode !== 0) {
        return formatLocalResult(buildResult, startedAt);
      }
    }

    const result = await runLocalProcess(command, args, runDir, stdin);
    return formatLocalResult(result, startedAt);
  } finally {
    await fs.rm(runDir, { recursive: true, force: true });
  }
}

function runLocalProcess(command, args, cwd, stdin = "") {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, windowsHide: true });
      let stdout = "";
      let stderr = "";
      let timedOut = false;

      const timer = setTimeout(() => {
        timedOut = true;
        killProcessTree(child);
      }, dockerConfig.timeoutMs);

      child.stdout.on("data", (chunk) => {
        stdout += chunk.toString();
      });

      child.stderr.on("data", (chunk) => {
        stderr += chunk.toString();
      });

      child.on("error", (error) => {
        clearTimeout(timer);
        reject(new ApiError(500, `${command} failed to start`, error.message));
      });

      child.on("close", (exitCode) => {
        clearTimeout(timer);
        resolve({ stdout, stderr, exitCode, timedOut });
      });

      if (stdin) {
        child.stdin.write(stdin);
      }
      child.stdin.end();
    });
}

function formatLocalResult(result, startedAt) {
  const durationMs = Date.now() - startedAt;

  if (result.timedOut) {
    return {
      stdout: result.stdout,
      stderr: result.stderr,
      status: "timeout",
      exitCode: null,
      durationMs,
      error: `Execution exceeded ${dockerConfig.timeoutMs}ms`,
      runner: "local",
    };
  }

  return {
    stdout: result.stdout,
    stderr: result.stderr,
    status: result.exitCode === 0 ? "success" : "runtime_error",
    exitCode: result.exitCode,
    durationMs,
    error: result.exitCode === 0 ? "" : "Process exited with an error",
    runner: "local",
  };
}

async function runCode(language, code, stdin = "") {
  if (env.executionMode === "vercel") {
    const { runInVercelSandbox } = require("./vercel-runner");
    return runInVercelSandbox(language, code, stdin);
  }

  if (env.executionMode === "docker") {
    return runInDocker(language, code, stdin);
  }

  if (env.executionMode === "auto") {
    try {
      const result = await runInDocker(language, code, stdin);
      if (result.status !== "timeout") {
        return result;
      }
    } catch (_error) {
      return runLocally(language, code, stdin);
    }
  }

  return runLocally(language, code, stdin);
}

module.exports = {
  runInDocker,
  runLocally,
  runCode,
};
