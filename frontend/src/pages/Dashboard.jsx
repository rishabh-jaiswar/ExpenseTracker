import React from 'react'

const Dashboard = () => {
  return (
    <div className="min-h-[calc(100vh-6rem)]">
      <header className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-teal-600">
          Expense Tracker
        </p>
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <p className="mt-2 text-gray-600">
          Your income, expenses, and balance will appear here.
        </p>
      </header>
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-800">Welcome</h2>
        <p className="mt-2 text-gray-600">
          Start tracking your finances by adding income and expenses.
        </p>
      </section>
    </div>
  )
}

export default Dashboard
