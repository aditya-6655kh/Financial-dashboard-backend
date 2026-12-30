const { z } = require("zod");

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: true,
      message: "Validation failed",
      details: result.error.issues.map((err) => ({
        field: err.path.join("."),
        message: err.message,
      })),
    });
  }

  req.body = result.data;
  next();
};

const MAX_ID = 2147483647; // Postgres INTEGER

const validateId = (req, res, next) => {
  const id = Number(req.params.id);
  if (!/^\d+$/.test(req.params.id) || id < 1 || id > MAX_ID) {
    return res.status(400).json({ error: true, message: "Invalid record id" });
  }
  next();
};

const recordSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  type: z.enum(["INCOME", "EXPENSE"], {
    required_error: "Type must be exactly 'INCOME' or 'EXPENSE'",
  }),
  category: z.string().min(1, "Category cannot be empty"),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid date format. Use YYYY-MM-DD",
  }),
  notes: z.string().optional(),
});

const updateRecordSchema = recordSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

const registerSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

module.exports = {
  validate,
  validateId,
  recordSchema,
  updateRecordSchema,
  registerSchema,
  loginSchema,
};
