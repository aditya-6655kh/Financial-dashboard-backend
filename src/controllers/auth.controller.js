const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../db/prisma");

const register = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!role || !email || !password) {
      return res
        .status(400)
        .json({ error: true, message: "All fields are required" });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res
        .status(400)
        .json({ error: true, message: "Email already in use" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        role: ["VIEWER", "ANALYST", "ADMIN"].includes(role) ? role : "VIEWER",
      },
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

const login = async (req, res) => {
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