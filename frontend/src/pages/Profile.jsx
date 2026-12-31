import React, { useEffect, useState } from 'react';
import { Save, UserRound } from 'lucide-react';
import api from '../lib/api';

const Profile = ({ onUserUpdated }) => {
  const [form, setForm] = useState({ name: '', email: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/user/me')
      .then(({ data }) => {
        if (!active) return;
        setForm({ name: data.user.name, email: data.user.email });
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load your profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const { data } = await api.patch('/user/me', form);
      setForm({ name: data.user.name, email: data.user.email });
      localStorage.setItem('user', JSON.stringify(data.user));
      onUserUpdated(data.user);
      setMessage('Profile updated successfully.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save your profile.');
    } finally {
      setSaving(false);
    }
  };

  const fieldClass = 'mt-1 w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-teal-600">Account</p>
        <h1 className="text-3xl font-bold text-gray-800">Profile</h1>
        <p className="mt-2 text-gray-600">Manage the name and email associated with your account.</p>
      </header>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-4">
          <span className="rounded-2xl bg-teal-50 p-3 text-teal-700"><UserRound size={24} /></span>
          <div>
            <h2 className="text-lg font-semibold text-gray-800">Personal information</h2>
            <p className="text-sm text-gray-500">Your details are private to your account.</p>
          </div>
        </div>

        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
        {message && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-green-700">{message}</p>}

        <form onSubmit={saveProfile} className="space-y-5">
          <label className="block text-sm font-medium text-gray-700">
            Name
            <input
              required
              maxLength={100}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              disabled={loading}
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Email
            <input
              required
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              disabled={loading}
              className={fieldClass}
            />
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading || saving}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={18} /> {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default Profile;
