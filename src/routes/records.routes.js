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
  validateId,
  recordSchema,
  updateRecordSchema,
} = require("../validators/validate");

router.use(authMiddleware); 

router.post("/", authorizeRole(["ADMIN"]), validate(recordSchema), createRecord);
router.get("/", authorizeRole(["ANALYST", "ADMIN"]), getRecords);
router.get("/:id", authorizeRole(["ANALYST", "ADMIN"]), validateId, getRecordById);
router.put("/:id", authorizeRole(["ADMIN"]), validateId, validate(updateRecordSchema), updateRecord);
router.delete("/:id", authorizeRole(["ADMIN"]), validateId, deleteRecord);

module.exports = router;
