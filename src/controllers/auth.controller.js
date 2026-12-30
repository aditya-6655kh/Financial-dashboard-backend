const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../db/prisma");

const register = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res
        .status(400)
        .json({ error: true, message: "Email already in use" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, passwordHash, role: "VIEWER" },
    });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "24h" },
    );

    res.status(201).json({
      error: false,
      message: "User created",
      token,
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
    try {
        const {email, password} = req.body;
        
        if (!email || !password) {
            return res.status(400).json({error: true, message: "Email and password are required"});
        }

        const user = await prisma.user.findUnique({where: {email}});
        if (!user) {
            return res.status(400).json({error: true, message: "Invalid email or password"});
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(400).json({error: true, message: "Invalid email or password"});
        }
        
        if (user.status !== "ACTIVE" || user.deletedAt !== null) {
            return res.status(403).json({error: true, message: "Account is not active"});
        }

        const token = jwt.sign(
            {id: user.id, role: user.role},
            process.env.JWT_SECRET,
            {expiresIn: "24h"}
        );

        res.json({
            error: false,
            message: "Login successful",
            token,
            user: {id: user.id, email: user.email, role: user.role}
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { register, login };