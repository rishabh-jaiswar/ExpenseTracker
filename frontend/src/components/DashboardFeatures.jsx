import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import api from '../lib/api';

const EMPTY_SETTINGS = {
  monthlyBudget: 0,
  categoryBudgets: [],
  savingsGoals: [],
  recurringPayments: [],
};

const inputClass = 'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100';

const settingsRequestError = (requestError) => {
  const message = requestError.response?.data?.message;
  if (message) return message;
  if (requestError.response?.status === 404) {
    return 'Dashboard settings endpoint not found (HTTP 404). Restart the backend server, then retry.';
  }
  if (requestError.response?.status === 401) {
    return 'Your session has expired. Sign in again to load dashboard settings.';
  }
  if (requestError.response?.status) {
    return `Unable to load dashboard settings (HTTP ${requestError.response.status}).`;
  }
  return 'Unable to reach dashboard settings. Check that the backend server is running.';
};

const localDateInput = (value) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const dateLabel = (value) => new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}).format(new Date(value));

const getNextDueDate = (payment) => {
  const dueDate = new Date(payment.nextDueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const billingDay = payment.billingDay || dueDate.getDate();

  do {
    if (payment.frequency === 'weekly') {
      dueDate.setDate(dueDate.getDate() + 7);
    } else if (payment.frequency === 'yearly') {
      dueDate.setFullYear(dueDate.getFullYear() + 1);
    } else {
      dueDate.setDate(1);
      dueDate.setMonth(dueDate.getMonth() + 1);
      const lastDayOfMonth = new Date(dueDate.getFullYear(), dueDate.getMonth() + 1, 0).getDate();
      dueDate.setDate(Math.min(billingDay, lastDayOfMonth));
    }
  } while (dueDate <= today);

  return dueDate;
};

const changeLabel = (current, previous) => {
  if (previous === 0) return current === 0 ? '0%' : 'New';
  const change = ((current - previous) / previous) * 100;
  return `${change > 0 ? '+' : ''}${change.toFixed(1)}%`;
};

const SectionHeader = ({ icon: Icon, title, subtitle, action }) => (
  <div className="mb-5 flex items-start justify-between gap-3">
    <div>
      <div className="flex items-center gap-2">
        <Icon size={18} className="text-teal-700" />
        <h2 className="text-lg font-bold text-gray-800">{title}</h2>
      </div>
      <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
    </div>
    {action}
  </div>
);

const ProgressBar = ({ value, color = 'teal' }) => {
  const width = Math.min(Math.max(value, 0), 100);
  const colorClass = color === 'orange' ? 'bg-orange-500' : color === 'red' ? 'bg-red-500' : 'bg-teal-600';
  return (
    <div
      className="h-2.5 overflow-hidden rounded-full bg-gray-100"
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div className={`h-full rounded-full transition-all ${colorClass}`} style={{ width: `${width}%` }} />
    </div>
  );
};

const DashboardFeatures = ({ overview, timeframe, currency }) => {
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settingsLoadError, setSettingsLoadError] = useState('');
  const [error, setError] = useState('');
  const [modal, setModal] = useState('');
  const [editingGoalIndex, setEditingGoalIndex] = useState(null);
  const [showAllRecurring, setShowAllRecurring] = useState(false);
  const [budgetForm, setBudgetForm] = useState({ monthlyBudget: '', categoryBudgets: [] });
  const [goalForm, setGoalForm] = useState({ name: '', targetAmount: '', contributionAmount: '' });
  const [paymentForm, setPaymentForm] = useState({
    description: '',
    category: '',
    amount: '',
    nextDueDate: '',
    frequency: 'monthly',
  });

  useEffect(() => {
    let active = true;
    api.get('/dashboard/settings')
      .then(({ data }) => {
        if (active) {
          setSettings({ ...EMPTY_SETTINGS, ...data.settings });
          setSettingsLoaded(true);
        }
      })
      .catch((requestError) => {
        if (active) setSettingsLoadError(settingsRequestError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const retrySettings = async () => {
    setLoading(true);
    setSettingsLoadError('');
    try {
      const { data } = await api.get('/dashboard/settings');
      setSettings({ ...EMPTY_SETTINGS, ...data.settings });
      setSettingsLoaded(true);
      setError('');
    } catch (requestError) {
      setSettingsLoadError(settingsRequestError(requestError));
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (nextSettings) => {
    if (!settingsLoaded) return false;
    setSaving(true);
    setError('');
    try {
      const { data } = await api.patch('/dashboard/settings', nextSettings);
      setSettings({ ...EMPTY_SETTINGS, ...data.settings });
      return true;
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save dashboard settings.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const currentMonth = overview?.monthComparison?.current || {};
  const previousMonth = overview?.monthComparison?.previous || {};
  const monthlyExpensesByCategory = overview?.monthlyExpensesByCategory || [];
  const monthlySpendByCategory = new Map(
    monthlyExpensesByCategory.map(({ name, amount }) => [name.toLocaleLowerCase(), amount]),
  );
  const monthlySpend = currentMonth.expense || 0;
  const monthlyBudget = Number(settings.monthlyBudget) || 0;
  const budgetProgress = monthlyBudget ? (monthlySpend / monthlyBudget) * 100 : 0;
  const budgetColor = budgetProgress >= 100 ? 'red' : budgetProgress >= 80 ? 'orange' : 'teal';
  const periodIncome = overview?.summary?.periodIncome || 0;
  const periodExpense = overview?.summary?.periodExpense || 0;
  const periodSavings = periodIncome - periodExpense;
  const savingRate = periodIncome > 0 ? (periodSavings / periodIncome) * 100 : 0;
  const topCategory = overview?.expensesByCategory?.[0];
  const sortedPayments = [...settings.recurringPayments].sort(
    (first, second) => new Date(first.nextDueDate) - new Date(second.nextDueDate),
  );
  const visiblePayments = showAllRecurring ? sortedPayments : sortedPayments.slice(0, 4);

  const openBudgetModal = () => {
    setBudgetForm({
      monthlyBudget: String(settings.monthlyBudget || ''),
      categoryBudgets: settings.categoryBudgets.map(({ category, amount }) => ({ category, amount: String(amount) })),
    });
    setError('');
    setModal('budget');
  };

  const openGoalModal = (goal, index) => {
    setEditingGoalIndex(index ?? null);
    setGoalForm(goal
      ? { name: goal.name, targetAmount: String(goal.targetAmount), contributionAmount: '' }
      : { name: '', targetAmount: '', contributionAmount: '' });
    setError('');
    setModal('goal');
  };

  const openPaymentModal = () => {
    setPaymentForm({
      description: '',
      category: '',
      amount: '',
      nextDueDate: localDateInput(new Date()),
      frequency: 'monthly',
    });
    setError('');
    setModal('payment');
  };

  const submitBudget = async (event) => {
    event.preventDefault();
    const categoryBudgets = budgetForm.categoryBudgets
      .map(({ category, amount }) => ({ category: category.trim(), amount: Number(amount) }))
      .filter(({ category, amount }) => category && amount > 0);
    const saved = await saveSettings({ ...settings, monthlyBudget: Number(budgetForm.monthlyBudget || 0), categoryBudgets });
    if (saved) setModal('');
  };

  const submitGoal = async (event) => {
    event.preventDefault();
    const existingGoal = editingGoalIndex === null ? null : settings.savingsGoals[editingGoalIndex];
    const contributionAmount = Number(goalForm.contributionAmount || 0);
    const contributions = [...(existingGoal?.contributions || [])];
    if (contributionAmount > 0) {
      contributions.push({ amount: contributionAmount, savedAt: new Date().toISOString() });
    }
    const goal = {
      name: goalForm.name.trim(),
      targetAmount: Number(goalForm.targetAmount),
      savedAmount: Number(existingGoal?.savedAmount || 0) + contributionAmount,
      contributions,
    };
    const savingsGoals = [...settings.savingsGoals];
    if (editingGoalIndex === null) savingsGoals.push(goal);
    else savingsGoals[editingGoalIndex] = { ...savingsGoals[editingGoalIndex], ...goal };
    const saved = await saveSettings({ ...settings, savingsGoals });
    if (saved) {
      setModal('');
      setEditingGoalIndex(null);
    }
  };

  const deleteGoal = async (index) => {
    const savingsGoals = settings.savingsGoals.filter((_, goalIndex) => goalIndex !== index);
    await saveSettings({ ...settings, savingsGoals });
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    const recurringPayments = [...settings.recurringPayments, {
      ...paymentForm,
      amount: Number(paymentForm.amount),
      nextDueDate: paymentForm.nextDueDate,
    }];
    const saved = await saveSettings({ ...settings, recurringPayments });
    if (saved) setModal('');
  };

  const markPaymentPaid = async (paymentIndex) => {
    const recurringPayments = [...settings.recurringPayments];
    const payment = recurringPayments[paymentIndex];
    const paymentHistory = [...(payment.paymentHistory || []), {
      dueDate: payment.nextDueDate,
      paidAt: new Date().toISOString(),
      amount: Number(payment.amount),
    }];
    recurringPayments[paymentIndex] = {
      ...payment,
      nextDueDate: getNextDueDate(payment),
      paymentHistory,
    };
    await saveSettings({ ...settings, recurringPayments });
  };

  const deletePayment = async (paymentIndex) => {
    const recurringPayments = settings.recurringPayments.filter((_, index) => index !== paymentIndex);
    await saveSettings({ ...settings, recurringPayments });
  };

  const titleCase = (value) => `${value[0].toUpperCase()}${value.slice(1)}`;

  return (
    <div className="space-y-6">
      {settingsLoadError && !modal && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          <p>{settingsLoadError}</p>
          <button type="button" onClick={retrySettings} disabled={loading} className="rounded-lg border border-red-200 px-3 py-1.5 font-semibold hover:bg-red-100 disabled:opacity-60">
            {loading ? 'Retrying...' : 'Retry'}
          </button>
        </div>
      )}
      {error && !modal && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <section className="grid gap-6 xl:grid-cols-1">
        <article id="monthly-budget" className="scroll-mt-24 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
          <SectionHeader
            icon={Wallet}
            title="Monthly Budget"
            subtitle="Track this month's spending against your limits."
            action={(
              <button type="button" onClick={openBudgetModal} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" aria-label="Edit monthly budget">
                <Pencil size={17} />
              </button>
            )}
          />
          {loading ? (
            <p className="py-5 text-sm text-gray-500">Loading budget settings...</p>
          ) : settingsLoadError ? (
            <p className="py-5 text-sm text-gray-500">Budget information is unavailable until settings load successfully.</p>
          ) : (
            <>
              {monthlyBudget > 0 ? (
                <>
                  <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
                    <p className="text-2xl font-bold text-gray-800">{currency(monthlySpend)} <span className="text-sm font-normal text-gray-500">spent</span></p>
                    <p className={`text-sm font-semibold ${budgetProgress >= 100 ? 'text-red-600' : 'text-gray-600'}`}>
                      {budgetProgress >= 100
                        ? `${currency(monthlySpend - monthlyBudget)} over budget`
                        : `${currency(monthlyBudget - monthlySpend)} remaining`}
                    </p>
                  </div>
                  <ProgressBar value={budgetProgress} color={budgetColor} />
                  <p className="mt-2 text-xs text-gray-500">
                    {Math.round(budgetProgress)}% of {currency(monthlyBudget)} monthly budget
                  </p>
                </>
              ) : (
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-sm text-gray-600">No overall budget set. Add one to track total monthly spending.</p>
                  {!settings.categoryBudgets.length && (
                    <button type="button" onClick={openBudgetModal} className="mt-3 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">
                      Set a budget
                    </button>
                  )}
                </div>
              )}
              {settings.categoryBudgets.length > 0 && (
                <ul className="mt-5 space-y-4 border-t border-gray-100 pt-4">
                  {settings.categoryBudgets.map(({ category, amount }) => {
                    const spent = monthlySpendByCategory.get(category.toLocaleLowerCase()) || 0;
                    const progress = (spent / amount) * 100;
                    return (
                      <li key={category}>
                        <div className="mb-1.5 flex justify-between gap-3 text-sm">
                          <span className="font-medium text-gray-700">{category}</span>
                          <span className="text-gray-500">{currency(spent)} / {currency(amount)}</span>
                        </div>
                        <ProgressBar value={progress} color={progress >= 100 ? 'red' : progress >= 80 ? 'orange' : 'teal'} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </article>

      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6 xl:col-span-2">
          <SectionHeader
            icon={CalendarClock}
            title="Month-over-Month"
            subtitle="Month to date compared with the same point last month."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { label: 'Income', icon: ArrowUpRight, current: currentMonth.income || 0, previous: previousMonth.income || 0, color: 'text-green-700' },
              { label: 'Expenses', icon: ArrowDownRight, current: currentMonth.expense || 0, previous: previousMonth.expense || 0, color: 'text-orange-700' },
            ].map(({ label, icon: Icon, current, previous, color }) => (
              <div key={label} className="rounded-xl bg-gray-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-gray-700"><Icon size={17} className={color} />{label}</span>
                  <span className={`text-sm font-bold ${label === 'Expenses' && current > previous ? 'text-red-600' : 'text-teal-700'}`}>
                    {changeLabel(current, previous)}
                  </span>
                </div>
                <p className="mt-3 text-xl font-bold text-gray-800">{currency(current)}</p>
                <p className="mt-1 text-xs text-gray-500">Previous month to date: {currency(previous)}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
          <SectionHeader icon={Sparkles} title="Top Spending Category" subtitle={`${titleCase(timeframe)} spending`} />
          {topCategory ? (
            <div className="rounded-xl bg-orange-50 p-4">
              <p className="text-sm font-medium text-orange-800">{topCategory.name}</p>
              <p className="mt-2 text-2xl font-bold text-gray-800">{currency(topCategory.amount)}</p>
              <p className="mt-1 text-xs text-gray-600">Your highest expense category this period.</p>
            </div>
          ) : (
            <p className="rounded-xl bg-gray-50 p-5 text-center text-sm text-gray-500">Add expenses to see your top category.</p>
          )}
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
          <SectionHeader icon={CircleDollarSign} title="Financial Health" subtitle="A quick read on this period's performance." />
          <div className="space-y-3">
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-gray-500">Income</span><span className="font-semibold text-green-700">{currency(periodIncome)}</span>
            </div>
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-gray-500">Expenses</span><span className="font-semibold text-orange-700">{currency(periodExpense)}</span>
            </div>
            <div className="flex justify-between gap-3 border-t border-gray-100 pt-3 text-sm">
              <span className="font-semibold text-gray-700">Net savings</span>
              <span className={`font-bold ${periodSavings >= 0 ? 'text-teal-700' : 'text-red-600'}`}>{currency(periodSavings)}</span>
            </div>
            <div className={`flex items-start gap-2 rounded-xl p-3 text-sm ${periodSavings >= 0 ? 'bg-teal-50 text-teal-800' : 'bg-orange-50 text-orange-800'}`}>
              {periodSavings >= 0 ? <Check size={17} className="mt-0.5 shrink-0" /> : <AlertTriangle size={17} className="mt-0.5 shrink-0" />}
              <span>
                {periodIncome > 0
                  ? `Savings rate: ${savingRate.toFixed(1)}%. ${periodSavings >= 0 ? 'You are spending within your income.' : 'Expenses are higher than income this period.'}`
                  : 'Add income to see your savings performance.'}
              </span>
            </div>
          </div>
        </article>

        <article id="savings-goals" className="scroll-mt-24 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
          <SectionHeader
            icon={Target}
            title="Savings Goals"
            subtitle="Track progress with manually updated amounts."
            action={(
              <button type="button" onClick={() => openGoalModal()} className="rounded-lg p-2 text-teal-700 hover:bg-teal-50" aria-label="Add savings goal">
                <Plus size={19} />
              </button>
            )}
          />
          {loading ? (
            <p className="py-5 text-sm text-gray-500">Loading savings goals...</p>
          ) : settingsLoadError ? (
            <p className="py-5 text-sm text-gray-500">Savings goals are unavailable until settings load successfully.</p>
          ) : settings.savingsGoals.length ? (
            <ul className="space-y-4">
              {settings.savingsGoals.map((goal, index) => {
                const progress = (goal.savedAmount / goal.targetAmount) * 100;
                const contributions = [...(goal.contributions || [])]
                  .sort((first, second) => new Date(second.savedAt) - new Date(first.savedAt));
                return (
                  <li key={goal._id || goal.name} className="rounded-xl bg-gray-50 p-4">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-800">{goal.name}</p>
                        <p className="mt-1 text-xs text-gray-500">{currency(goal.savedAmount)} of {currency(goal.targetAmount)}</p>
                      </div>
                      <span className="whitespace-nowrap text-sm font-bold text-teal-700">{Math.round(progress)}%</span>
                    </div>
                    <ProgressBar value={progress} />
                    <div className="mt-3 flex justify-between gap-2">
                      <span className="text-xs text-gray-500">{currency(Math.max(goal.targetAmount - goal.savedAmount, 0))} to go</span>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => openGoalModal(goal, index)} aria-label={`Update ${goal.name}`} className="rounded-md p-1.5 text-gray-500 hover:bg-white hover:text-teal-700"><Pencil size={15} /></button>
                        <button type="button" onClick={() => deleteGoal(index)} aria-label={`Delete ${goal.name}`} disabled={saving} className="rounded-md p-1.5 text-gray-500 hover:bg-white hover:text-red-600 disabled:opacity-50"><Trash2 size={15} /></button>
                      </div>
                    </div>
                    {contributions.length > 0 && (
                      <details className="mt-3 border-t border-gray-200 pt-3">
                        <summary className="cursor-pointer text-xs font-semibold text-teal-700">
                          Contribution history ({contributions.length})
                        </summary>
                        <ul className="mt-2 space-y-1.5">
                          {contributions.map((contribution, contributionIndex) => (
                            <li key={`${contribution.savedAt}-${contributionIndex}`} className="flex justify-between gap-3 text-xs text-gray-600">
                              <span>Added {currency(contribution.amount)}</span>
                              <time dateTime={contribution.savedAt}>
                                {new Date(contribution.savedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </time>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-xl bg-gray-50 p-5 text-center">
              <p className="text-sm text-gray-600">Create a goal and update its saved amount as you make progress.</p>
              <button type="button" onClick={() => openGoalModal()} className="mt-3 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">
                Create a goal
              </button>
            </div>
          )}
        </article>

        <article id="upcoming-payments" className="scroll-mt-24 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
          <SectionHeader
            icon={CalendarClock}
            title="Upcoming Payments"
            subtitle="Reminders only; due payments are not added automatically."
            action={(
              <button type="button" onClick={openPaymentModal} className="rounded-lg p-2 text-teal-700 hover:bg-teal-50" aria-label="Add recurring payment">
                <Plus size={19} />
              </button>
            )}
          />
          {loading ? (
            <p className="py-5 text-sm text-gray-500">Loading recurring payments...</p>
          ) : settingsLoadError ? (
            <p className="py-5 text-sm text-gray-500">Recurring payments are unavailable until settings load successfully.</p>
          ) : visiblePayments.length ? (
            <>
              <ul className="divide-y divide-gray-100">
                {visiblePayments.map((payment) => {
                  const paymentIndex = settings.recurringPayments.indexOf(payment);
                  const isOverdue = new Date(payment.nextDueDate) < new Date(new Date().setHours(0, 0, 0, 0));
                  const paymentHistory = payment.paymentHistory || [];
                  const lastPaid = paymentHistory[paymentHistory.length - 1];
                  return (
                    <li key={payment._id || `${payment.description}-${paymentIndex}`} className="py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-800">{payment.description}</p>
                          <p className="mt-0.5 text-xs text-gray-500">{payment.category} · {titleCase(payment.frequency)}</p>
                          <p className={`mt-1 text-xs font-medium ${isOverdue ? 'text-red-600' : 'text-gray-500'}`}>
                            {isOverdue ? 'Overdue · ' : ''}{dateLabel(payment.nextDueDate)}
                          </p>
                          {lastPaid && (
                            <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                              <Check size={14} aria-hidden="true" /> Paid {dateLabel(lastPaid.paidAt)}
                            </p>
                          )}
                        </div>
                        <span className="whitespace-nowrap text-sm font-semibold text-gray-800">{currency(payment.amount)}</span>
                      </div>
                      <div className="mt-2 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => markPaymentPaid(paymentIndex)}
                          disabled={saving}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-50"
                        >
                          <Check size={14} /> Mark paid
                        </button>
                        <button type="button" onClick={() => deletePayment(paymentIndex)} disabled={saving} className="rounded-md p-1 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50" aria-label={`Delete ${payment.description}`}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                      {paymentHistory.length > 0 && (
                        <details className="mt-2 border-t border-gray-100 pt-2">
                          <summary className="cursor-pointer text-xs font-semibold text-teal-700">
                            Payment history ({paymentHistory.length})
                          </summary>
                          <ul className="mt-2 space-y-1.5">
                            {[...paymentHistory].reverse().map((record, recordIndex) => (
                              <li key={`${record.paidAt}-${recordIndex}`} className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-gray-600">
                                <span className="inline-flex items-center gap-1">
                                  <Check size={13} className="text-emerald-700" aria-hidden="true" />
                                  {currency(record.amount)} · due {dateLabel(record.dueDate)}
                                </span>
                                <time dateTime={record.paidAt}>Paid {dateLabel(record.paidAt)}</time>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
              {sortedPayments.length > 4 && (
                <button type="button" onClick={() => setShowAllRecurring((current) => !current)} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-700">
                  {showAllRecurring ? 'Show less' : 'Show more'}
                  {showAllRecurring ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
              )}
            </>
          ) : (
            <div className="rounded-xl bg-gray-50 p-5 text-center">
              <p className="text-sm text-gray-600">Add rent, bills, or subscriptions to see upcoming reminders.</p>
              <button type="button" onClick={openPaymentModal} className="mt-3 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">
                Add a payment
              </button>
            </div>
          )}
        </article>
      </section>

      {modal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-gray-900/50 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="dashboard-settings-title" className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="dashboard-settings-title" className="text-xl font-bold text-gray-800">
                  {modal === 'budget' ? 'Manage monthly budget' : modal === 'goal' ? `${editingGoalIndex === null ? 'Create' : 'Update'} savings goal` : 'Add recurring payment'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {modal === 'payment' ? 'We will remind you here; no transaction is created automatically.' : 'Your settings are saved to your account.'}
                </p>
              </div>
              <button type="button" onClick={() => setModal('')} aria-label="Close settings" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><X size={19} /></button>
            </div>
            {settingsLoadError && (
              <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <p>{settingsLoadError}</p>
                <button type="button" onClick={retrySettings} disabled={loading} className="font-semibold underline disabled:opacity-60">
                  {loading ? 'Retrying...' : 'Retry'}
                </button>
              </div>
            )}
            {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            {modal === 'budget' && (
              <form onSubmit={submitBudget} className="space-y-4">
                <label className="block text-sm font-medium text-gray-700">
                  Overall monthly budget (INR)
                  <input required type="number" min="0" step="0.01" value={budgetForm.monthlyBudget} onChange={(event) => setBudgetForm({ ...budgetForm, monthlyBudget: event.target.value })} className={inputClass} />
                </label>
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-gray-700">Optional category budgets</p>
                    <button type="button" onClick={() => setBudgetForm({ ...budgetForm, categoryBudgets: [...budgetForm.categoryBudgets, { category: '', amount: '' }] })} className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700"><Plus size={16} /> Add category</button>
                  </div>
                  <div className="max-h-52 space-y-2 overflow-y-auto">
                    {budgetForm.categoryBudgets.map((budget, index) => (
                      <div key={`category-budget-${index}`} className="flex items-center gap-2">
                        <input aria-label="Budget category" placeholder="Category" maxLength={80} value={budget.category} onChange={(event) => setBudgetForm({
                          ...budgetForm,
                          categoryBudgets: budgetForm.categoryBudgets.map((item, itemIndex) => itemIndex === index ? { ...item, category: event.target.value } : item),
                        })} className={`${inputClass} mt-0`} />
                        <input aria-label="Category budget amount" type="number" min="0.01" step="0.01" placeholder="Amount" value={budget.amount} onChange={(event) => setBudgetForm({
                          ...budgetForm,
                          categoryBudgets: budgetForm.categoryBudgets.map((item, itemIndex) => itemIndex === index ? { ...item, amount: event.target.value } : item),
                        })} className={`${inputClass} mt-0 max-w-36`} />
                        <button type="button" onClick={() => setBudgetForm({ ...budgetForm, categoryBudgets: budgetForm.categoryBudgets.filter((_, itemIndex) => itemIndex !== index) })} aria-label="Remove category budget" className="rounded-lg p-2 text-gray-400 hover:text-red-600"><X size={17} /></button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setModal('')} className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700">Cancel</button>
                  <button type="submit" disabled={saving || !settingsLoaded} className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving...' : 'Save budget'}</button>
                </div>
              </form>
            )}

            {modal === 'goal' && (
              <form onSubmit={submitGoal} className="space-y-4">
                <label className="block text-sm font-medium text-gray-700">
                  Goal name
                  <input required maxLength={80} value={goalForm.name} onChange={(event) => setGoalForm({ ...goalForm, name: event.target.value })} className={inputClass} />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Target amount (INR)
                    <input required type="number" min="0.01" step="0.01" value={goalForm.targetAmount} onChange={(event) => setGoalForm({ ...goalForm, targetAmount: event.target.value })} className={inputClass} />
                  </label>
                  <label className="block text-sm font-medium text-gray-700">
                    {editingGoalIndex === null ? 'Starting contribution (INR, optional)' : 'Add contribution (INR, optional)'}
                    <input type="number" min="0" step="0.01" value={goalForm.contributionAmount} onChange={(event) => setGoalForm({ ...goalForm, contributionAmount: event.target.value })} className={inputClass} />
                  </label>
                </div>
                {editingGoalIndex !== null && (
                  <p className="text-sm text-gray-500">
                    Previously saved: {currency(settings.savingsGoals[editingGoalIndex]?.savedAmount || 0)}. New contributions are added to this total.
                  </p>
                )}
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setModal('')} className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700">Cancel</button>
                  <button type="submit" disabled={saving || !settingsLoaded} className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving...' : 'Save goal'}</button>
                </div>
              </form>
            )}

            {modal === 'payment' && (
              <form onSubmit={submitPayment} className="space-y-4">
                <label className="block text-sm font-medium text-gray-700">
                  Payment name
                  <input required maxLength={120} placeholder="Rent, electricity, subscription..." value={paymentForm.description} onChange={(event) => setPaymentForm({ ...paymentForm, description: event.target.value })} className={inputClass} />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Category
                    <input required maxLength={80} value={paymentForm.category} onChange={(event) => setPaymentForm({ ...paymentForm, category: event.target.value })} className={inputClass} />
                  </label>
                  <label className="block text-sm font-medium text-gray-700">
                    Amount (INR)
                    <input required type="number" min="0.01" step="0.01" value={paymentForm.amount} onChange={(event) => setPaymentForm({ ...paymentForm, amount: event.target.value })} className={inputClass} />
                  </label>
                  <label className="block text-sm font-medium text-gray-700">
                    Next due date
                    <input required type="date" value={paymentForm.nextDueDate} onChange={(event) => setPaymentForm({ ...paymentForm, nextDueDate: event.target.value })} className={inputClass} />
                  </label>
                  <label className="block text-sm font-medium text-gray-700">
                    Repeats
                    <select value={paymentForm.frequency} onChange={(event) => setPaymentForm({ ...paymentForm, frequency: event.target.value })} className={inputClass}>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </label>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setModal('')} className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700">Cancel</button>
                  <button type="submit" disabled={saving || !settingsLoaded} className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving...' : 'Add reminder'}</button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default DashboardFeatures;
