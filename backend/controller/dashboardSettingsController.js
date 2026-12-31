import DashboardSettings from '../models/dashboardSettingsModel.js';

const createValidationError = (message) => {
  const error = new Error(message);
  error.status = 400;
  return error;
};

const parseSettings = (body = {}) => {
  body = body ?? {};
  if (typeof body !== 'object' || Array.isArray(body)) {
    throw createValidationError('Dashboard settings must be an object.');
  }
  const monthlyBudget = Number(body.monthlyBudget ?? 0);
  if (!Number.isFinite(monthlyBudget) || monthlyBudget < 0) {
    throw createValidationError('Monthly budget must be zero or greater.');
  }

  const categoryBudgets = body.categoryBudgets ?? [];
  const savingsGoals = body.savingsGoals ?? [];
  const recurringPayments = body.recurringPayments ?? [];
  if (!Array.isArray(categoryBudgets) || !Array.isArray(savingsGoals) || !Array.isArray(recurringPayments)) {
    throw createValidationError('Dashboard settings contain an invalid list.');
  }
  if (categoryBudgets.length > 100 || savingsGoals.length > 100 || recurringPayments.length > 100) {
    throw createValidationError('Dashboard settings support up to 100 items in each list.');
  }

  const seenCategories = new Set();
  const parsedCategoryBudgets = categoryBudgets.map((item) => {
    if (!item || typeof item !== 'object') {
      throw createValidationError('Each category budget must be an object.');
    }
    const { category, amount } = item;
    const name = String(category ?? '').trim();
    const limit = Number(amount);
    const key = name.toLocaleLowerCase();
    if (!name || name.length > 80 || !Number.isFinite(limit) || limit <= 0 || seenCategories.has(key)) {
      throw createValidationError('Each category budget needs a unique category and a positive amount.');
    }
    seenCategories.add(key);
    return { category: name, amount: limit };
  });

  const parsedSavingsGoals = savingsGoals.map((item) => {
    if (!item || typeof item !== 'object') {
      throw createValidationError('Each savings goal must be an object.');
    }
    const { name, targetAmount, savedAmount } = item;
    const title = String(name ?? '').trim();
    const target = Number(targetAmount);
    const saved = Number(savedAmount);
    const contributions = item.contributions ?? [];
    if (!title || title.length > 80 || !Number.isFinite(target) || target <= 0
      || !Number.isFinite(saved) || saved < 0 || !Array.isArray(contributions)) {
      throw createValidationError('Each savings goal needs a name, a positive target, and a non-negative saved amount.');
    }
    const parsedContributions = contributions.map((contribution) => {
      if (!contribution || typeof contribution !== 'object') {
        throw createValidationError('Each savings contribution must be an object.');
      }
      const amount = Number(contribution.amount);
      const savedAt = new Date(contribution.savedAt);
      if (!Number.isFinite(amount) || amount <= 0 || Number.isNaN(savedAt.getTime())) {
        throw createValidationError('Each savings contribution needs a positive amount and valid date.');
      }
      return { amount, savedAt };
    });
    return {
      name: title,
      targetAmount: target,
      savedAmount: saved,
      contributions: parsedContributions,
    };
  });

  const parsedRecurringPayments = recurringPayments.map((payment) => {
    if (!payment || typeof payment !== 'object') {
      throw createValidationError('Each recurring payment must be an object.');
    }
    const description = String(payment.description ?? '').trim();
    const category = String(payment.category ?? '').trim();
    const amount = Number(payment.amount);
    const dateValue = String(payment.nextDueDate ?? '');
    const nextDueDate = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
      ? new Date(`${dateValue}T00:00:00`)
      : new Date(dateValue);
    const { frequency } = payment;
    const billingDay = Number(payment.billingDay || nextDueDate.getDate());
    const paymentHistory = payment.paymentHistory ?? [];
    if (!description || description.length > 120 || !category || category.length > 80
      || !Number.isFinite(amount) || amount <= 0 || Number.isNaN(nextDueDate.getTime())
      || !['weekly', 'monthly', 'yearly'].includes(frequency)
      || !Number.isInteger(billingDay) || billingDay < 1 || billingDay > 31
      || !Array.isArray(paymentHistory)) {
      throw createValidationError('Each recurring payment needs valid details, a due date, and a supported frequency.');
    }
    const parsedPaymentHistory = paymentHistory.map((record) => {
      if (!record || typeof record !== 'object') {
        throw createValidationError('Each payment history record must be an object.');
      }
      const dueDate = new Date(record.dueDate);
      const paidAt = new Date(record.paidAt);
      const paidAmount = Number(record.amount);
      if (Number.isNaN(dueDate.getTime()) || Number.isNaN(paidAt.getTime())
        || !Number.isFinite(paidAmount) || paidAmount <= 0) {
        throw createValidationError('Each payment history record needs valid dates and a positive amount.');
      }
      return { dueDate, paidAt, amount: paidAmount };
    });
    return {
      description,
      category,
      amount,
      nextDueDate,
      frequency,
      billingDay,
      paymentHistory: parsedPaymentHistory,
    };
  });

  return {
    monthlyBudget,
    categoryBudgets: parsedCategoryBudgets,
    savingsGoals: parsedSavingsGoals,
    recurringPayments: parsedRecurringPayments,
  };
};

const sendError = (res, error) => {
  console.error(error);
  const status = error.status || (error.name === 'ValidationError' ? 400 : error.code === 11000 ? 409 : 500);
  return res.status(status).json({
    success: false,
    message: status < 500 ? error.message : 'Unable to process dashboard settings.',
  });
};

export async function getDashboardSettings(req, res) {
  try {
    const settings = await DashboardSettings.findOne({ userId: req.user.id }).lean();
    return res.json({
      success: true,
      settings: settings || {
        monthlyBudget: 0,
        categoryBudgets: [],
        savingsGoals: [],
        recurringPayments: [],
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function updateDashboardSettings(req, res) {
  try {
    const fields = parseSettings(req.body);
    const settings = await DashboardSettings.findOneAndUpdate(
      { userId: req.user.id },
      { $set: fields, $setOnInsert: { userId: req.user.id } },
      { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean();
    return res.json({ success: true, settings });
  } catch (error) {
    return sendError(res, error);
  }
}
