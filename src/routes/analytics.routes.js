const express = require("express");
const { getDashboardSummary } = require("../controllers/analytics.controller");
const { authMiddleware, authorizeRole } = require("../middlewares/auth");

const router = express.Router();

router.use(authMiddleware);

router.get(
  "/summary",
  authorizeRole(["VIEWER", "ANALYST", "ADMIN"]),
  getDashboardSummary,
);

module.exports = router;
