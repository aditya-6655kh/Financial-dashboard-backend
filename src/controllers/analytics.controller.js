const prisma = require("../db/prisma");

const getDashboardSummary = async (req, res, next) => {
  try {
    const incomeAgg = await prisma.financialRecord.aggregate({
      _sum: { amount: true },
      where: { type: "INCOME", deletedAt: null },
    });
    const totalIncome = incomeAgg._sum.amount
      ? Number(incomeAgg._sum.amount)
      : 0;

    const expenseAgg = await prisma.financialRecord.aggregate({
      _sum: { amount: true },
      where: { type: "EXPENSE", deletedAt: null },
    });
    const totalExpenses = expenseAgg._sum.amount
      ? Number(expenseAgg._sum.amount)
      : 0;

    const netBalance = totalIncome - totalExpenses;

    const categoryBreakdown = await prisma.financialRecord.groupBy({
      by: ["category"],
      _sum: { amount: true },
      where: { type: "EXPENSE", deletedAt: null },
    });

    const formattedCategories = categoryBreakdown.map((item) => ({
      category: item.category,
      total: item._sum.amount ? Number(item._sum.amount) : 0,
    }));

    const recentActivity = await prisma.financialRecord.findMany({
      where: { deletedAt: null },
      take: 5,
      orderBy: { date: "desc" },
      select: {
        id: true,
        amount: true,
        type: true,
        category: true,
        date: true,
        notes: true,
        createdBy: { select: { email: true } },
      },
    });

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const trendRecords = await prisma.financialRecord.findMany({
      where: { date: { gte: sixMonthsAgo }, deletedAt: null },
      select: { amount: true, type: true, date: true },
    });

    const monthlyTrends = trendRecords.reduce((acc, record) => {
      const monthYear = record.date.toISOString().slice(0, 7);

      if (!acc[monthYear]) {
        acc[monthYear] = { income: 0, expense: 0 };
      }

      if (record.type === "INCOME") {
        acc[monthYear].income += Number(record.amount);
      } else {
        acc[monthYear].expense += Number(record.amount);
      }

      return acc;
    }, {});

    res.status(200).json({
      error: false,
      data: {
        totalIncome,
        totalExpenses,
        netBalance,
        expensesByCategory: formattedCategories,
        recentActivity,
        monthlyTrends,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardSummary };
