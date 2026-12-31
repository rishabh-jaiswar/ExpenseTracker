import React, { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Home,
  PiggyBank,
  Plus,
  Search,
  ShoppingBag,
  TrendingUp,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link, useOutletContext } from 'react-router-dom';
import DashboardFeatures from '../components/DashboardFeatures';
import api from '../lib/api';

const CHART_COLORS = ['#0f766e', '#14b8a6', '#2dd4bf', '#99f6e4', '#f59e0b', '#fb923c', '#fca5a5'];
const TREND_PERIODS = [
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
];
const PERIODS = [
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
];

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const currency = (amount = 0) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
}).format(amount);

const percentageChange = (current, previous) => {
  if (!previous) return current ? 'New' : '0%';
  const change = ((current - previous) / previous) * 100;
  return `${change > 0 ? '+' : ''}${change.toFixed(1)}%`;
};

const categoryIcon = (category) => {
  const name = category.toLowerCase();
  if (name.includes('food') || name.includes('dining')) return Utensils;
  if (name.includes('shop')) return ShoppingBag;
  if (name.includes('rent') || name.includes('home') || name.includes('housing')) return Home;
  if (name.includes('electric') || name.includes('utilit')) return Zap;
  if (name.includes('salary') || name.includes('work')) return BriefcaseBusiness;
  return CircleDollarSign;
};

const Dashboard = ({ focusSection }) => {
  const outletContext = useOutletContext();
  const reportFinancialHealth = outletContext?.reportFinancialHealth;
  const [timeframe, setTimeframe] = useState('monthly');
  const [trendPeriod, setTrendPeriod] = useState('weekly');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [transactionSearch, setTransactionSearch] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [form, setForm] = useState({
    type: 'expense',
    description: '',
    category: '',
    amount: '',
    date: today(),
  });

  useEffect(() => {
    let active = true;
    api.get('/dashboard/overview', { params: { timeframe } })
      .then(({ data }) => {
        if (active) setOverview(data.overview);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Unable to load your dashboard.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [timeframe, refreshKey]);

  useEffect(() => {
    if (!focusSection) return undefined;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(focusSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusSection]);

  useEffect(() => {
    if (!reportFinancialHealth || !overview) return;
    const monthlyIncome = Number(overview.monthComparison?.current?.income || 0);
    const monthlyExpense = Number(overview.monthComparison?.current?.expense || 0);
    reportFinancialHealth(monthlyIncome > 0 ? ((monthlyIncome - monthlyExpense) / monthlyIncome) * 100 : null);
  }, [overview, reportFinancialHealth]);

  const summary = overview?.summary || {};
  const recentTransactions = overview?.recentTransactions || [];
  const expensesByCategory = overview?.expensesByCategory || [];
  const chartData = overview?.trends?.[trendPeriod] || [];
  const currentMonth = overview?.monthComparison?.current || {};
  const previousMonth = overview?.monthComparison?.previous || {};
  const filteredTransactions = recentTransactions.filter((transaction) => (
    `${transaction.description} ${transaction.category}`.toLowerCase().includes(transactionSearch.trim().toLowerCase())
  ));
  const visibleTransactions = showAllTransactions ? filteredTransactions : filteredTransactions.slice(0, 5);
  const periodSavings = Number(summary.periodIncome || 0) - Number(summary.periodExpense || 0);
  const expenseTotal = expensesByCategory.reduce((total, category) => total + category.amount, 0);

  const summaryCards = [
    {
      label: 'Total balance',
      value: summary.totalBalance,
      icon: CircleDollarSign,
      iconColor: 'bg-teal-100 text-teal-700',
      note: 'All-time balance',
    },
    {
      label: 'Income',
      value: summary.periodIncome,
      icon: ArrowUpRight,
      iconColor: 'bg-green-100 text-green-700',
      change: percentageChange(currentMonth.income || 0, previousMonth.income || 0),
      changePositive: true,
      note: `${timeframe[0].toUpperCase()}${timeframe.slice(1)} total`,
    },
    {
      label: 'Expense',
      value: summary.periodExpense,
      icon: ArrowDownRight,
      iconColor: 'bg-orange-100 text-orange-700',
      change: percentageChange(currentMonth.expense || 0, previousMonth.expense || 0),
      changePositive: (currentMonth.expense || 0) <= (previousMonth.expense || 0),
      note: `${timeframe[0].toUpperCase()}${timeframe.slice(1)} total`,
    },
    {
      label: 'Savings',
      value: periodSavings,
      icon: PiggyBank,
      iconColor: 'bg-amber-100 text-amber-700',
      change: percentageChange(
        (currentMonth.income || 0) - (currentMonth.expense || 0),
        (previousMonth.income || 0) - (previousMonth.expense || 0),
      ),
      changePositive: (currentMonth.income || 0) - (currentMonth.expense || 0)
        >= (previousMonth.income || 0) - (previousMonth.expense || 0),
      note: `This ${timeframe === 'daily' ? 'day' : timeframe === 'weekly' ? 'week' : 'month'}`,
    },
  ];

  const openAddForm = () => {
    setForm({
      type: 'expense',
      description: '',
      category: '',
      amount: '',
      date: today(),
    });
    setFormError('');
    setShowAddForm(true);
  };

  const addTransaction = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await api.post('/transactions', form);
      setShowAddForm(false);
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setFormError(requestError.response?.data?.message || 'Unable to add this transaction.');
    } finally {
      setSaving(false);
    }
  };

  const fieldClass = 'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100';
  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-teal-100 bg-gradient-to-r from-teal-50 via-white to-cyan-50 p-6 shadow-sm md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-teal-700">Your money, at a glance</p>
            <h1 className="text-3xl font-bold text-gray-800 md:text-4xl">Finance Dashboard</h1>
            <p className="mt-2 text-gray-600">Track your balance, income, and spending in one place.</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <div
              role="group"
              aria-label="Filter dashboard timeframe"
              className="flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm"
            >
              {PERIODS.map((period) => (
                <button
                  key={period.value}
                  type="button"
                  aria-pressed={timeframe === period.value}
                  onClick={() => {
                    setLoading(true);
                    setError('');
                    setTimeframe(period.value);
                  }}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition sm:flex-none ${
                    timeframe === period.value
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {period.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              <Plus size={19} /> Add Transaction
            </button>
          </div>
        </div>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Financial summary">
        {summaryCards.map(({ label, value, icon: Icon, iconColor, note, change, changePositive }) => (
          <article key={label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
            <div className="flex items-center gap-3">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${iconColor}`}><Icon size={22} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-gray-500">{label}</p>
                  {change && timeframe === 'monthly' && (
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${changePositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                      <TrendingUp size={13} /> {change}
                    </span>
                  )}
                </div>
                <p className="mt-1 break-words text-xl font-bold text-gray-800 md:text-2xl">
                  {loading ? 'Loading...' : currency(value)}
                </p>
                <p className="mt-0.5 text-xs text-gray-500">{note}</p>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="grid items-stretch gap-6 xl:grid-cols-12">
        <article id="spending-overview" className="scroll-mt-24 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6 xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp size={19} className="text-teal-700" />
                <h2 className="text-lg font-bold text-gray-800">Spending Overview</h2>
              </div>
              <p className="mt-1 text-sm text-gray-500">Compare income and expenses over time.</p>
            </div>
            <div className="flex rounded-lg bg-gray-100 p-1" role="group" aria-label="Spending overview timeframe">
              {TREND_PERIODS.map((period) => (
                <button
                  key={period.value}
                  type="button"
                  aria-pressed={trendPeriod === period.value}
                  onClick={() => setTrendPeriod(period.value)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold ${trendPeriod === period.value ? 'bg-white text-teal-800 shadow-sm' : 'text-gray-500'}`}
                >
                  {period.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeOverviewFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="expenseOverviewFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#eef2f2" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={58}
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  tickFormatter={(value) => `${Math.round(value / 1000)}k`}
                />
                <Tooltip formatter={(value) => currency(value)} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2.5} fill="url(#incomeOverviewFill)" />
                <Area type="monotone" dataKey="expense" name="Expenses" stroke="#3b82f6" strokeWidth={2.5} fill="url(#expenseOverviewFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6 xl:col-span-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-gray-800">Top Spending Categories</h2>
              <p className="mt-1 text-sm text-gray-500">Expense share for this {timeframe === 'daily' ? 'day' : timeframe === 'weekly' ? 'week' : 'month'}.</p>
            </div>
            <CalendarDays size={18} className="text-gray-400" />
          </div>
          {expensesByCategory.length ? (
            <div className="relative h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expensesByCategory}
                    dataKey="amount"
                    nameKey="name"
                    innerRadius="55%"
                    outerRadius="82%"
                    paddingAngle={3}
                    stroke="none"
                  >
                    {expensesByCategory.map((category, index) => (
                      <Cell key={category.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => currency(value)} />
                  <Legend
                    layout="vertical"
                    align="right"
                    verticalAlign="middle"
                    width={150}
                    iconType="circle"
                    formatter={(value) => {
                      const category = expensesByCategory.find((item) => item.name === value);
                      const share = expenseTotal && category ? Math.round((category.amount / expenseTotal) * 100) : 0;
                      return (
                        <span className="inline-flex min-w-24 items-center justify-between gap-3 text-xs text-gray-700">
                          <span>{value}</span><strong>{share}%</strong>
                        </span>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div
                className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-center"
                style={{ left: 'calc((100% - 150px) / 2)' }}
              >
                <p className="text-xs text-gray-500">Total</p>
                <p className="mt-1 text-sm font-bold text-gray-800">{currency(expenseTotal)}</p>
              </div>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-gray-500">
              {loading ? 'Loading categories...' : 'No expenses for this period.'}
            </p>
          )}
        </article>
      </section>

      <section id="recent-transactions" className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Recent Transactions</h2>
            <p className="mt-1 text-sm text-gray-500">Latest activity in this {timeframe === 'daily' ? 'day' : timeframe === 'weekly' ? 'week' : 'month'}.</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <label className="relative block sm:w-64">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                aria-label="Search recent transactions and categories"
                placeholder="Search transactions, categories..."
                value={transactionSearch}
                onChange={(event) => setTransactionSearch(event.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500 focus:bg-white"
              />
            </label>
            <div className="flex gap-3 text-sm font-semibold">
              <Link to="/income" className="whitespace-nowrap text-teal-700 hover:underline">View income</Link>
              <Link to="/expense" className="whitespace-nowrap text-orange-700 hover:underline">View expenses</Link>
            </div>
          </div>
        </div>
        {visibleTransactions.length ? (
          <ul className="divide-y divide-gray-100">
            {visibleTransactions.map((transaction) => {
              const Icon = categoryIcon(transaction.category);
              const isIncome = transaction.type === 'income';
              return (
                <li key={transaction._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-teal-50 text-teal-700'}`}>
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-800">{transaction.description}</p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {transaction.category} · {new Date(transaction.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <span className={`whitespace-nowrap font-semibold ${isIncome ? 'text-emerald-600' : 'text-orange-600'}`}>
                    {isIncome ? '+' : '-'}{currency(transaction.amount)}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-8 text-center text-sm text-gray-500">
            {loading ? 'Loading transactions...' : transactionSearch ? 'No transactions match your search.' : 'No transactions for this period.'}
          </p>
        )}
        {filteredTransactions.length > 5 && (
          <button
            type="button"
            onClick={() => setShowAllTransactions((current) => !current)}
            className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            {showAllTransactions ? 'Show less' : 'Show more'}
            {showAllTransactions ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        )}
      </section>

      <DashboardFeatures overview={overview} timeframe={timeframe} currency={currency} />

      <div className="flex flex-wrap justify-end gap-4 text-sm font-semibold">
        <Link to="/income" className="text-teal-700 hover:underline">View all income</Link>
        <Link to="/expense" className="text-orange-700 hover:underline">View all expenses</Link>
      </div>

      {showAddForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-transaction-title"
            className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 id="add-transaction-title" className="text-xl font-bold text-gray-800">Add Transaction</h2>
                <p className="mt-1 text-sm text-gray-500">Enter the details below to record it.</p>
              </div>
              <button
                type="button"
                aria-label="Close add transaction form"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={addTransaction} className="space-y-4">
              <label className="block text-sm font-medium text-gray-700">
                Transaction type
                <select
                  value={form.type}
                  onChange={(event) => setForm({ ...form, type: event.target.value })}
                  className={fieldClass}
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Description
                <input
                  required
                  maxLength={120}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  className={fieldClass}
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-gray-700">
                  Category
                  <input
                    required
                    maxLength={80}
                    value={form.category}
                    onChange={(event) => setForm({ ...form, category: event.target.value })}
                    className={fieldClass}
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Amount (INR)
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(event) => setForm({ ...form, amount: event.target.value })}
                    className={fieldClass}
                  />
                </label>
              </div>
              <label className="block text-sm font-medium text-gray-700">
                Date
                <input
                  required
                  type="date"
                  max={form.type === 'income' ? today() : undefined}
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                  className={fieldClass}
                />
              </label>

              {formError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-xl border border-gray-300 px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-teal-600 px-5 py-2.5 font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save transaction'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
