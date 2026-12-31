import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../lib/api';

const AuthPage = ({ onAuthenticated }) => {
  const location = useLocation();
  const isRegister = location.pathname === '/register';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const endpoint = isRegister ? '/user/register' : '/user/login';
      const { data } = await api.post(endpoint, form);
      onAuthenticated(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not connect to the server. Check your API URL and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass = 'mt-1 w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100';

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 to-teal-50 px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-8 shadow-xl">
        <p className="text-sm font-bold uppercase tracking-widest text-teal-600">Gullak</p>
        <h1 className="mt-2 text-3xl font-bold text-gray-800">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="mt-2 text-gray-600">{isRegister ? 'Start keeping track of your money.' : 'Sign in to manage your finances.'}</p>

        <form onSubmit={submit} className="mt-7 space-y-5">
          {isRegister && (
            <label className="block text-sm font-medium text-gray-700">
              Name
              <input
                required
                autoComplete="name"
                name="name"
                value={form.name}
                onChange={updateField}
                className={fieldClass}
              />
            </label>
          )}
          <label className="block text-sm font-medium text-gray-700">
            Email
            <input
              required
              type="email"
              autoComplete="email"
              name="email"
              value={form.email}
              onChange={updateField}
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Password
            <input
              required
              type="password"
              minLength={isRegister ? 8 : undefined}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              name="password"
              value={form.password}
              onChange={updateField}
              className={fieldClass}
            />
          </label>

          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <Link className="font-semibold text-teal-700 hover:underline" to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Sign in' : 'Create one'}
          </Link>
        </p>
      </section>
    </main>
  );
};

export default AuthPage;
