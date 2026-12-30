const prisma = require("../db/prisma");

const MAX_PAGE_LIMIT = 100;

const createRecord = async (req, res, next) => {
  try {
    const { amount, type, category, date, notes } = req.body;

    if (!amount || !type || !category || !date) {
      return res
        .status(400)
        .json({ error: true, message: "Missing required fields" });
    }

    const record = await prisma.financialRecord.create({
      data: {
        amount: parseFloat(amount),
        type,
        category,
        date: new Date(date),
        notes,
        createdById: req.user.id,
      },
    });

    res
      .status(201)
      .json({ error: false, message: "Record created", data: record });
  } catch (error) {
    next(error);
  }
};

const getRecords = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, MAX_PAGE_LIMIT);
    const skip = (page - 1) * limit;

    if (page < 1 || limit < 1 || !Number.isSafeInteger(skip)) {
      return res.status(400).json({
        error: true,
        message: "page and limit must be valid positive numbers",
      });
    }

    const { type, category } = req.query;

    const whereClause = {
      deletedAt: null,
    };
    if (type) whereClause.type = type;
    if (category) whereClause.category = category;

    const records = await prisma.financialRecord.findMany({
      where: whereClause,
      skip,
      take: limit,
      orderBy: { date: "desc" },
      include: {
        createdBy: { select: { email: true, role: true } },
      },
    });

    const total = await prisma.financialRecord.count({ where: whereClause });

    res.status(200).json({
      error: false,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
      data: records,
    });
  } catch (error) {
    next(error);
  }
};

const deleteRecord = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);

    const existing = await prisma.financialRecord.findUnique({ where: { id } });
    if (!existing || existing.deletedAt !== null) {
      return res.status(404).json({ error: true, message: "Record not found" });
    }

    await prisma.financialRecord.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    res
      .status(200)
      .json({ error: false, message: "Record deleted successfully" });
  } catch (error) {
    next(error);
  }
};

const getRecordById = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);

    const record = await prisma.financialRecord.findUnique({
      where: { id, deletedAt: null },
      include: {
        createdBy: { select: { email: true, role: true } },
      },
    });

    if (!record) {
      return res.status(404).json({ error: true, message: "Record not found" });
    }

    res.status(200).json({ error: false, data: record });
  } catch (error) {
    next(error);
  }
};

const updateRecord = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const { amount, type, category, date, notes } = req.body;
    const existingRecord = await prisma.financialRecord.findUnique({
      where: { id, deletedAt: null },
    });
    if (!existingRecord) {
      return res.status(404).json({ error: true, message: "Record not found" });
    }

    const updatedRecord = await prisma.financialRecord.update({
      where: { id, deletedAt: null },
      data: {
        ...(amount && { amount: parseFloat(amount) }),
        ...(type && { type }),
        ...(category && { category }),
        ...(date && { date: new Date(date) }),
        ...(notes !== undefined && { notes }),
      },
    });

    res.status(200).json({
      error: false,
      message: "Record updated successfully",
      data: updatedRecord,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRecord,
  getRecords,
  deleteRecord,
  getRecordById,
  updateRecord,
};
