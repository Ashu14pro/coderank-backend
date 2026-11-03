const mongoose = require("mongoose");

const executionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    language: {
      type: String,
      required: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
    },
    stdin: {
      type: String,
      default: "",
    },
    stdout: {
      type: String,
      default: "",
    },
    stderr: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["success", "runtime_error", "timeout", "system_error"],
      required: true,
    },
    exitCode: {
      type: Number,
      default: null,
    },
    durationMs: {
      type: Number,
      required: true,
    },
    error: {
      type: String,
      default: "",
    },
    runner: {
      type: String,
      enum: ["docker", "local", "vercel-sandbox"],
      default: "docker",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Execution", executionSchema);
