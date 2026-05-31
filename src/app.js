const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const env = require("./config/env");
const authRoutes = require("./modules/auth/auth.routes");
const executionRoutes = require("./modules/execution/execution.routes");
const { apiLimiter } = require("./middlewares/rateLimit.middleware");
const { notFound, errorHandler } = require("./middlewares/error.middleware");

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);
app.use(cors({ origin: env.clientOrigin === "*" ? true : env.clientOrigin }));
app.use(express.json({ limit: "256kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(apiLimiter);
app.use(express.static(path.resolve(__dirname, "../public")));

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "CodeRank API is healthy",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/executions", executionRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
