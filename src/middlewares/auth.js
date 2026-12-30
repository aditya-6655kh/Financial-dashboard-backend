const jwt = require("jsonwebtoken");
const prisma = require("../db/prisma");

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: true, message: "Unauthorized" });
  }

  const token = authHeader.split(" ")[1];  

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ error: true, message: "Invalid token" });
  }

  try {
    // A token outlives deactivation, so check the account on every request
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { status: true, deletedAt: true },
    });
    if (!user || user.status !== "ACTIVE" || user.deletedAt !== null) {
      return res
        .status(401)
        .json({ error: true, message: "Account is not active" });
    }
  } catch (error) {
    return next(error);
  }

  req.user = { id: decoded.id, role: decoded.role };
  next();
};

const authorizeRole = (roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: true, message: "Forbidden" });
    }
    next();
  };
}

module.exports = { authMiddleware, authorizeRole };