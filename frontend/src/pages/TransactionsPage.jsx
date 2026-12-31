import React, { useEffect, useState } from 'react';
import { Download, Pencil, Plus, Trash2, X } from 'lucide-react';
import api from '../lib/api';

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const inputDate = (value) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const currency = (amount = 0) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
}).format(amount);

const TransactionsPage = ({ type }) => {
  const isIncome = type === 'income';
  const endpoint = `/${type}`;
  const title = isIncome ? 'Income' : 'Expenses';
  const [transactions, setTransactions] = useState([]);
  const [overview, setOverview] = useState(null);
  const [timeframe, setTimeframe] = useState('');
  const [category, setCategory] = useState('');
  const [form, setForm] = useState({ description: '', category: '', amount: '', date: today() });
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const params = {};
    if (timeframe) params.timeframe = timeframe;
    if (category.trim()) params.category = category.trim();

    Promise.all([
      api.get(endpoint, { params }),
      api.get(`${endpoint}/overview`, { params }),
    ])
      .then(([listResponse, overviewResponse]) => {
        if (!active) return;
        setTransactions(listResponse.data.transactions);
        setOverview(overviewResponse.data.overview);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || `Unable to load ${title.toLowerCase()}.`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [endpoint, timeframe, category, title]);

  const resetForm = () => {
    setForm({ description: '', category: '', amount: '', date: today() });
    setEditingId(null);
    setFormOpen(false);
  };

  const startEdit = (transaction) => {
    setForm({
      description: transaction.description,
      category: transaction.category,
      amount: String(transaction.amount),
      date: inputDate(transaction.date),
    });
    setEditingId(transaction._id);
    setFormOpen(true);
  };

  const saveTransaction = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await api.put(`${endpoint}/${editingId}`, form);
      } else {
        await api.post(endpoint, form);
      }
      resetForm();
      const params = {};
      if (timeframe) params.timeframe = timeframe;
      if (category.trim()) params.category = category.trim();
      const [listResponse, overviewResponse] = await Promise.all([
        api.get(endpoint, { params }),
        api.get(`${endpoint}/overview`, { params }),
      ]);
      setTransactions(listResponse.data.transactions);
      setOverview(overviewResponse.data.overview);
    } catch (requestError) {
      setError(requestError.response?.data?.message || `Unable to save ${type}.`);
    } finally {
      setSaving(false);
    }
  };

  const deleteTransaction = async (id) => {
    if (!window.confirm(`Delete this ${type} transaction?`)) return;
    setError('');
    try {
      await api.delete(`${endpoint}/${id}`);
      setTransactions((current) => current.filter((transaction) => transaction._id !== id));
      const { data } = await api.get(`${endpoint}/overview`, {
        params: {
          ...(timeframe ? { timeframe } : {}),
          ...(category.trim() ? { category: category.trim() } : {}),
        },
      });
      setOverview(data.overview);
    } catch (requestError) {
      setError(requestError.response?.data?.message || `Unable to delete ${type}.`);
    }
  };

  const exportTransactions = async () => {
    setError('');
    try {
      const { data } = await api.get(`${endpoint}/export`, {
        params: {
          ...(timeframe ? { timeframe } : {}),
          ...(category.trim() ? { category: category.trim() } : {}),
        },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${type}-report-${today()}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.response?.data?.message || `Unable to export ${type}.`);
    }
  };

  const fieldClass = 'w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100';

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-teal-600">Manage finances</p>
          <h1 className="text-3xl font-bold text-gray-800">{title}</h1>
          <p className="mt-2 text-gray-600">Add, update, filter, and export your {title.toLowerCase()}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportTransactions}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
          >
            <Download size={18} /> Export
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({ description: '', category: '', amount: '', date: today() });
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 font-semibold text-white hover:bg-teal-700"
          >
            <Plus size={18} /> Add {isIncome ? 'income' : 'expense'}
          </button>
        </div>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ['Total', overview?.total],
          ['Transactions', overview?.transactionCount ?? 0],
          ['Average', overview?.average],
        ].map(([label, value]) => (
          <article key={label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-2 text-2xl font-bold text-gray-800">
              {loading ? 'Loading...' : label === 'Transactions' ? value : currency(value)}
            </p>
          </article>
        ))}
      </section>

      {formOpen && (
        <form onSubmit={saveTransaction} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-800">{editingId ? 'Edit' : 'Add'} {type}</h2>
            <button type="button" onClick={resetForm} aria-label="Close form" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
              <X size={18} />
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="text-sm font-medium text-gray-700">
              Description
              <input required maxLength={120} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={fieldClass} />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Category
              <input required maxLength={80} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className={fieldClass} />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Amount (INR)
              <input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} className={fieldClass} />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Date
              <input required type="date" max={isIncome ? today() : undefined} value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} className={fieldClass} />
            </label>
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={resetForm} className="rounded-xl border border-gray-300 px-4 py-2.5 font-medium text-gray-700">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-teal-600 px-5 py-2.5 font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5">
          <h2 className="text-lg font-semibold text-gray-800">Transaction history</h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={timeframe}
              onChange={(event) => {
                setLoading(true);
                setError('');
                setTimeframe(event.target.value);
              }}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">All time</option>
              <option value="daily">Today</option>
              <option value="weekly">Last 7 days</option>
              <option value="monthly">This month</option>
              <option value="yearly">This year</option>
            </select>
            <input
              aria-label="Filter by category"
              placeholder="Filter category"
              value={category}
              onChange={(event) => {
                setLoading(true);
                setError('');
                setCategory(event.target.value);
              }}
              className="w-40 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {loading ? (
          <p className="p-8 text-center text-gray-500">Loading transactions...</p>
        ) : transactions.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Description</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 text-right font-medium">Amount</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((transaction) => (
                  <tr key={transaction._id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-5 py-4 text-gray-600">{new Date(transaction.date).toLocaleDateString()}</td>
                    <td className="px-5 py-4 font-medium text-gray-800">{transaction.description}</td>
                    <td className="px-5 py-4 text-gray-600">{transaction.category}</td>
                    <td className={`whitespace-nowrap px-5 py-4 text-right font-semibold ${isIncome ? 'text-teal-600' : 'text-orange-600'}`}>
                      {currency(transaction.amount)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button type="button" aria-label={`Edit ${transaction.description}`} onClick={() => startEdit(transaction)} className="rounded-lg p-2 text-gray-500 hover:bg-teal-50 hover:text-teal-700">
                          <Pencil size={16} />
                        </button>
                        <button type="button" aria-label={`Delete ${transaction.description}`} onClick={() => deleteTransaction(transaction._id)} className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-8 text-center text-gray-500">{error ? 'Transactions could not be loaded.' : `No ${type} transactions match these filters.`}</p>
        )}
      </section>
    </div>
  );
};

export default TransactionsPage;
