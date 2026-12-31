import mongoose from 'mongoose';
import XLSX from 'xlsx';
import Transaction from '../models/transactionModel.js';

const TIMEFRAMES = ['daily', 'weekly', 'monthly', 'yearly'];

const getRangeStart = (timeframe, now = new Date()) => {
  const start = new Date(now);
  if (timeframe === 'daily') start.setHours(0, 0, 0, 0);
  else if (timeframe === 'weekly') {
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else if (timeframe === 'yearly') {
    start.setMonth(0, 1);
    start.setHours(0, 0, 0, 0);
  } else {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  }
  return start;
};

const getType = (type) => {
  if (type !== 'income' && type !== 'expense') {
    const error = new Error('Transaction type must be income or expense.');
    error.status = 400;
    throw error;
  }
  return type;
};

const parseTransaction = (body, existing = {}, fixedType) => {
  body = body ?? {};
  const type = fixedType ?? body.type ?? existing.type;
  const description = String(body.description ?? existing.description ?? '').trim();
  const category = String(body.category ?? existing.category ?? '').trim();
  const amount = Number(body.amount ?? existing.amount);
  const dateValue = body.date ?? existing.date;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(dateValue))
    ? new Date(`${dateValue}T00:00:00`)
    : new Date(dateValue);

  if (!['income', 'expense'].includes(type) || (fixedType && body.type && body.type !== fixedType)) {
    const error = new Error('Transaction type must be income or expense.');
    error.status = 400;
    throw error;
  }
  if (!description || description.length > 120) {
    const error = new Error('Description is required and must be 120 characters or fewer.');
    error.status = 400;
    throw error;
  }
  if (!category || category.length > 80) {
    const error = new Error('Category is required and must be 80 characters or fewer.');
    error.status = 400;
    throw error;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    const error = new Error('Amount must be greater than zero.');
    error.status = 400;
    throw error;
  }
  if (Number.isNaN(date.getTime())) {
    const error = new Error('A valid transaction date is required.');
    error.status = 400;
    throw error;
  }
  if (type === 'income' && date > new Date()) {
    const error = new Error('Income date cannot be in the future.');
    error.status = 400;
    throw error;
  }
  return { type, description, category, amount, date };
};

const getTransactionQuery = (userId, { type, timeframe, category } = {}) => {
  const query = { userId };
  if (type) query.type = getType(type);
  if (category) query.category = category;
  if (timeframe) {
    if (!TIMEFRAMES.includes(timeframe)) {
      const error = new Error('Timeframe must be daily, weekly, monthly, or yearly.');
      error.status = 400;
      throw error;
    }
    query.date = { $gte: getRangeStart(timeframe), $lte: new Date() };
  }
  return query;
};

const sendError = (res, error) => {
  console.error(error);
  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : 'Unable to process the transaction request.',
  });
};

export async function listTransactions(req, res, fixedType) {
  try {
    const query = getTransactionQuery(req.user.id, { ...req.query, ...(fixedType ? { type: fixedType } : {}) });
    const transactions = await Transaction.find(query).sort({ date: -1, createdAt: -1 }).lean();
    return res.json({ success: true, transactions });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function createTransaction(req, res, fixedType) {
  try {
    const fields = parseTransaction(req.body, {}, fixedType);
    const transaction = await Transaction.create({ ...fields, userId: req.user.id });
    return res.status(201).json({ success: true, transaction });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function updateTransaction(req, res, fixedType) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid transaction id.' });
    }
    const query = { _id: req.params.id, userId: req.user.id, ...(fixedType ? { type: fixedType } : {}) };
    const transaction = await Transaction.findOne(query);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }
    Object.assign(transaction, parseTransaction(req.body, transaction, fixedType));
    await transaction.save();
    return res.json({ success: true, transaction });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function deleteTransaction(req, res, fixedType) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid transaction id.' });
    }
    const query = { _id: req.params.id, userId: req.user.id, ...(fixedType ? { type: fixedType } : {}) };
    const transaction = await Transaction.findOneAndDelete(query);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }
    return res.json({ success: true, id: transaction._id });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getDashboardOverview(req, res) {
  try {
    const timeframe = req.query.timeframe || 'monthly';
    if (!TIMEFRAMES.includes(timeframe)) {
      return res.status(400).json({ success: false, message: 'Timeframe must be daily, weekly, monthly, or yearly.' });
    }
    const now = new Date();
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const timeframeStart = getRangeStart(timeframe, now);
    const chartStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonthDay = Math.min(
      now.getDate(),
      new Date(now.getFullYear(), now.getMonth(), 0).getDate(),
    );
    const previousMonthEnd = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      previousMonthDay,
      now.getHours(),
      now.getMinutes(),
      now.getSeconds(),
      now.getMilliseconds(),
    );
    const [lifetimeTotals, periodGroups, currentMonthGroups, previousMonthGroups, chartTransactions, recentTransactions] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId, date: { $lte: now } } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: { $gte: timeframeStart, $lte: now } } },
        { $group: { _id: { type: '$type', category: '$category' }, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: { $gte: monthStart, $lte: now } } },
        { $group: { _id: { type: '$type', category: '$category' }, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: { $gte: previousMonthStart, $lte: previousMonthEnd } } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.find({ userId, date: { $gte: chartStart, $lte: now } })
        .select('date type amount')
        .sort({ date: 1 })
        .lean(),
      Transaction.find({ userId, date: { $gte: timeframeStart, $lte: now } })
        .sort({ date: -1, createdAt: -1 })
        .limit(10)
        .lean(),
    ]);
    const totalByType = new Map(lifetimeTotals.map((item) => [item._id, item.total]));
    let periodIncome = 0;
    let periodExpense = 0;
    const categoryTotals = new Map();
    let currentMonthIncome = 0;
    let currentMonthExpense = 0;
    const currentMonthCategoryTotals = new Map();
    periodGroups.forEach(({ _id, total }) => {
      if (_id.type === 'income') periodIncome += total;
      if (_id.type === 'expense') {
        periodExpense += total;
        categoryTotals.set(_id.category, total);
      }
    });
    currentMonthGroups.forEach(({ _id, total }) => {
      if (_id.type === 'income') currentMonthIncome += total;
      if (_id.type === 'expense') {
        currentMonthExpense += total;
        currentMonthCategoryTotals.set(_id.category, total);
      }
    });

    const previousMonthTotals = new Map(previousMonthGroups.map((item) => [item._id, item.total]));

    const chartData = buildChartData(chartTransactions, timeframe, now);
    const trends = {
      weekly: buildChartData(chartTransactions, 'weekly', now),
      monthly: buildChartData(chartTransactions, 'monthly', now),
    };

    return res.json({
      success: true,
      overview: {
        currency: 'INR',
        summary: {
          totalBalance: (totalByType.get('income') || 0) - (totalByType.get('expense') || 0),
          periodIncome,
          periodExpense,
        },
        chartData,
        trends,
        expensesByCategory: Array.from(categoryTotals, ([name, amount]) => ({ name, amount }))
          .sort((a, b) => b.amount - a.amount),
        monthlyExpensesByCategory: Array.from(currentMonthCategoryTotals, ([name, amount]) => ({ name, amount }))
          .sort((a, b) => b.amount - a.amount),
        monthComparison: {
          current: { income: currentMonthIncome, expense: currentMonthExpense },
          previous: {
            income: previousMonthTotals.get('income') || 0,
            expense: previousMonthTotals.get('expense') || 0,
          },
        },
        recentTransactions,
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getTransactionOverview(req, res, type) {
  try {
    const query = getTransactionQuery(req.user.id, { ...req.query, type });
    const transactions = await Transaction.find(query).sort({ date: -1, createdAt: -1 }).lean();
    const total = transactions.reduce((sum, item) => sum + item.amount, 0);
    const overview = {
      total,
      average: transactions.length ? total / transactions.length : 0,
      transactionCount: transactions.length,
    };

    if (type === 'income') {
      overview.totalIncome = total;
      overview.averageIncome = overview.average;
    } else {
      overview.totalExpense = total;
      overview.averageExpense = overview.average;
      const byCategory = new Map();
      transactions.forEach((item) => {
        byCategory.set(item.category, (byCategory.get(item.category) || 0) + item.amount);
      });
      overview.expensesByCategory = Array.from(byCategory, ([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount);
    }

    return res.json({ success: true, overview });
  } catch (error) {
    return sendError(res, error);
  }
}

const buildChartData = (transactions, timeframe, now) => {
  let buckets;
  if (timeframe === 'daily') {
    buckets = Array.from({ length: 8 }, (_, index) => ({
      key: index * 3,
      label: `${String(index * 3).padStart(2, '0')}:00`,
      income: 0,
      expense: 0,
    }));
    transactions.forEach((item) => {
      const date = new Date(item.date);
      if (date.toDateString() !== now.toDateString()) return;
      const bucket = buckets[Math.min(Math.floor(date.getHours() / 3), 7)];
      bucket[item.type] += item.amount;
    });
  } else if (timeframe === 'weekly') {
    buckets = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(now);
      date.setDate(now.getDate() - 6 + index);
      return {
        key: date.toDateString(),
        label: new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date),
        income: 0,
        expense: 0,
      };
    });
    transactions.forEach((item) => {
      const bucket = buckets.find((entry) => entry.key === new Date(item.date).toDateString());
      if (bucket) bucket[item.type] += item.amount;
    });
  } else {
    const count = timeframe === 'yearly' ? 12 : 6;
    buckets = Array.from({ length: count }, (_, index) => {
      const date = timeframe === 'yearly'
        ? new Date(now.getFullYear(), index, 1)
        : new Date(now.getFullYear(), now.getMonth() - count + index + 1, 1);
      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: new Intl.DateTimeFormat('en', { month: 'short' }).format(date),
        income: 0,
        expense: 0,
      };
    });
    transactions.forEach((item) => {
      const date = new Date(item.date);
      const bucket = buckets.find((entry) => entry.key === `${date.getFullYear()}-${date.getMonth()}`);
      if (bucket) bucket[item.type] += item.amount;
    });
  }
  return buckets;
};

export async function exportTransactions(req, res, fixedType) {
  try {
    const type = getType(fixedType ?? req.query.type);
    const query = getTransactionQuery(req.user.id, { ...req.query, type });
    const transactions = await Transaction.find(query).sort({ date: -1 }).lean();
    const rows = transactions.map(({ date, description, category, amount }) => ({
      Date: new Date(date).toISOString().slice(0, 10),
      Description: description,
      Category: category,
      Amount: amount,
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), type === 'income' ? 'income_detail' : 'expense_detail');
    const file = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const filename = `${type}-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(file);
  } catch (error) {
    return sendError(res, error);
  }
}
