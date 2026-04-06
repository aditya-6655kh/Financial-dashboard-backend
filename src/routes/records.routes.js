const router = require("express").Router();
const {
  createRecord,
  getRecords,
  deleteRecord,
  getRecordById,
  updateRecord,
} = require("../controllers/records.controller");
const { authMiddleware, authorizeRole } = require("../middlewares/auth");
const {
  validate,
  recordSchema,
  updateRecordSchema,
} = require("../validators/validate");

router.use(authMiddleware); 

router.post("/", authorizeRole(["ADMIN"]), validate(recordSchema), createRecord);
router.get("/", authorizeRole(["ANALYST", "ADMIN"]), getRecords);
router.get("/:id", authorizeRole(["ANALYST", "ADMIN"]), getRecordById);
router.put("/:id", authorizeRole(["ADMIN"]), validate(updateRecordSchema), updateRecord);
router.delete("/:id", authorizeRole(["ADMIN"]), deleteRecord);

module.exports = router;
