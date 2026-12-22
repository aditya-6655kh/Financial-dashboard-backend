const {
  validate,
  registerSchema,
  loginSchema,
} = require("../validators/validate");
const router = require("express").Router();
const { register, login } = require("../controllers/auth.controller");

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);

module.exports = router;
