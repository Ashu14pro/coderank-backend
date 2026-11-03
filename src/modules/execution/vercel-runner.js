const env = require("../../config/env");
const ApiError = require("../../utils/ApiError");

async function collectResult(command, startedAt) {
  const result = await command.wait();
  const [stdout, stderr] = await Promise.all([result.stdout(), result.stderr()]);
  const durationMs = Date.now() - startedAt;

  return {
    stdout,
    stderr,
    status: result.exitCode === 0 ? "success" : "runtime_error",
    exitCode: result.exitCode,
    durationMs,
    error: result.exitCode === 0 ? "" : "Process exited with an error",
    runner: "vercel-sandbox",
  };
}

async function runCommandWithInput(sandbox, command, cwd, stdin) {
  const [cmd, ...args] = command;
  const running = await sandbox.runCommand({
    cmd,
    args,
    cwd,
    stdin: true,
    detached: true,
    timeoutMs: env.executionTimeoutMs,
  });

  if (stdin) {
    await running.writeStdin(stdin);
  }
  await running.closeStdin();

  return running;
}

async function prepareCppCompiler(sandbox) {
  const check = await sandbox.runCommand("sh", ["-lc", "command -v g++"]);
  if (check.exitCode === 0) {
    return;
  }

  const install = await sandbox.runCommand({
    cmd: "sh",
    args: ["-lc", "apt-get update -qq && apt-get install -y -qq g++"],
    sudo: true,
    timeoutMs: 120000,
  });

  if (install.exitCode !== 0) {
    throw new ApiError(503, "C++ compiler could not be prepared in the sandbox");
  }
}

async function runInVercelSandbox(language, code, stdin = "") {
  const { Sandbox } = await import("@vercel/sandbox");
  const sandbox = await Sandbox.create({
    image: "vercel/sandbox/universal",
    persistent: false,
    timeout: Math.max(env.executionTimeoutMs + 30000, 60000),
    networkPolicy: "allow-all",
    region: env.vercelSandboxRegion,
  });

  const startedAt = Date.now();
  const sourcePath = `${sandbox.cwd}/${language.fileName}`;

  try {
    await sandbox.fs.writeFile(sourcePath, code, "utf8");

    if (language.id === "cpp") {
      await prepareCppCompiler(sandbox);
    }

    await sandbox.updateNetworkPolicy("deny-all");

    if (language.sandboxBuildCommand) {
      const [buildCmd, ...buildArgs] = language.sandboxBuildCommand;
      const build = await sandbox.runCommand({
        cmd: buildCmd,
        args: buildArgs,
        cwd: sandbox.cwd,
        timeoutMs: env.executionTimeoutMs,
      });

      if (build.exitCode !== 0) {
        const [stdout, stderr] = await Promise.all([build.stdout(), build.stderr()]);
        return {
          stdout,
          stderr,
          status: "runtime_error",
          exitCode: build.exitCode,
          durationMs: Date.now() - startedAt,
          error: "Compilation failed",
          runner: "vercel-sandbox",
        };
      }
    }

    const command = await runCommandWithInput(
      sandbox,
      language.sandboxCommand,
      sandbox.cwd,
      stdin
    );
    return await collectResult(command, startedAt);
  } catch (error) {
    if (/timeout|timed out/i.test(error.message || "")) {
      return {
        stdout: "",
        stderr: "",
        status: "timeout",
        exitCode: null,
        durationMs: Date.now() - startedAt,
        error: `Execution exceeded ${env.executionTimeoutMs}ms`,
        runner: "vercel-sandbox",
      };
    }

    throw new ApiError(503, "Vercel Sandbox execution failed", error.message);
  } finally {
    await sandbox.stop().catch(() => {});
  }
}

module.exports = {
  runInVercelSandbox,
};
