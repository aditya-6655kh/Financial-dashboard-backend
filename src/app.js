const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const prisma = require("./db/prisma");
const authRoutes = require("./routes/auth.routes");
const recordsRoutes = require("./routes/records.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const app = express();

app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/records", recordsRoutes);
app.use("/api/analytics", analyticsRoutes);

app.get("/api/hello", (req, res) => {
  res.json({ message: "Hello and Welcome!" });
});

// Global Error Handler
app.use((err, req, res, next) => {
  // Client errors raised by Express itself, e.g. malformed JSON
  if (err.status >= 400 && err.status < 500) {
    const message =
      err.type === "entity.parse.failed" ? "Invalid JSON body" : err.message;
    return res.status(err.status).json({ error: true, message });
  }

  console.error(err.stack);
  res.status(500).json({ error: true, message: "Internal Server Error" });
});

module.exports = app;
