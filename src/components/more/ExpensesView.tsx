import React, { useMemo, useRef, useState } from 'react';
import { Download, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Expense, ExpenseCategory, PaymentMethod } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { CHART_COLORS, CHART_COLORS_LIGHT } from '../../lib/palette';
import { csvEscape, downloadTextFile, formatDisplayDate, safeId, todayISO } from '../../lib/utils';
import { saveMediaData } from '../../lib/mediaStore';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Shopping',
  'Travel',
  'Education',
  'Bills',
  'Entertainment',
  'Health',
  'Other',
];

const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Cash', 'Card', 'Bank Transfer', 'Other'];

const formatINR = (val: number) =>
  `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function ExpensesView() {
  const { expenses, prefs, updatePrefs, createExpense, deleteExpense, showToast } = useNotebook();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState('');
  const [receiptKey, setReceiptKey] = useState<string | undefined>();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | ExpenseCategory>('All');
  const [showAdd, setShowAdd] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [budgetEdit, setBudgetEdit] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(prefs.monthlyBudget));
  const receiptInputRef = useRef<HTMLInputElement>(null);

  const today = todayISO();
  const monthPrefix = today.slice(0, 7);
  const weekAgo = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const summary = useMemo(() => {
    const todayTotal = expenses.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);
    const weekTotal = expenses.filter((e) => e.date >= weekAgo).reduce((s, e) => s + e.amount, 0);
    const monthTotal = expenses.filter((e) => e.date.startsWith(monthPrefix)).reduce((s, e) => s + e.amount, 0);
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const byCategory = CATEGORIES.map((cat) => ({
      name: cat,
      amount: expenses
        .filter((e) => e.category === cat && e.date.startsWith(monthPrefix))
        .reduce((s, e) => s + e.amount, 0),
    })).filter((c) => c.amount > 0);
    return { todayTotal, weekTotal, monthTotal, total, byCategory };
  }, [expenses, monthPrefix, today, weekAgo]);

  const budgetPct = Math.min(100, Math.round((summary.monthTotal / Math.max(1, prefs.monthlyBudget)) * 100));
  const overBudget = summary.monthTotal > prefs.monthlyBudget;
  const nearBudget = !overBudget && budgetPct >= 80;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (catFilter !== 'All' && e.category !== catFilter) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        (e.description || '').toLowerCase().includes(q)
      );
    });
  }, [catFilter, expenses, search]);

  const handleReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const key = safeId('rcp');
    await saveMediaData(key, file);
    setReceiptKey(key);
    showToast('Receipt attached');
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !Number.isFinite(num) || num <= 0) return;
    await createExpense({
      title: title.trim(),
      amount: num,
      category,
      paymentMethod,
      date,
      description: description.trim() || undefined,
      receiptMediaKey: receiptKey,
    });
    setTitle('');
    setAmount('');
    setDescription('');
    setReceiptKey(undefined);
    setShowAdd(false);
    showToast('Expense logged');
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Title', 'Category', 'Payment Method', 'Amount (INR)', 'Description'];
    const rows = expenses.map((e) =>
      [e.date, e.title, e.category, e.paymentMethod, e.amount.toFixed(2), e.description || '']
        .map(csvEscape)
        .join(',')
    );
    downloadTextFile(`notebook_expenses_${today}.csv`, [headers.join(','), ...rows].join('\n'), 'text/csv');
    showToast('Exported CSV report');
  };

  const barColors = prefs.theme === 'dark' ? CHART_COLORS : CHART_COLORS_LIGHT;

  return (
    <div className="space-y-6 nb-animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Expenses</h1>
          <p className="text-xs opacity-65 mt-1">Track spending in Indian Rupees (₹), budgets, and reports</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="nb-btn-secondary min-h-[42px] px-4 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="nb-btn-primary min-h-[42px] px-5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Spending KPIs in ₹ */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {[
          { label: 'Today', val: summary.todayTotal },
          { label: 'This Week', val: summary.weekTotal },
          { label: 'This Month', val: summary.monthTotal },
          { label: 'All Time', val: summary.total },
        ].map((k, i) => (
          <div
            key={k.label}
            className={`nb-surface nb-card-lift nb-animate-in rounded-3xl p-4 ${
              i === 1 ? 'nb-d1' : i === 2 ? 'nb-d2' : i === 3 ? 'nb-d3' : ''
            }`}
          >
            <div className="text-xs opacity-65">{k.label}</div>
            <div className="font-mono-num font-bold text-xl md:text-2xl mt-1 text-[#013237] dark:text-[#EAF9E7]">
              {formatINR(k.val)}
            </div>
          </div>
        ))}
      </div>

      {/* Budget Progress & Chart */}
      <div className="grid lg:grid-cols-2 gap-4 items-stretch">
        <div
          className="rounded-[2rem] p-6 bg-[#C0E6BA] text-[#013237] flex flex-col justify-between gap-5"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-[#FFFFFF]/80 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide mb-1.5">
                Monthly Budget
              </span>
              <div className="font-mono-num font-bold text-2xl md:text-3xl leading-tight">
                {formatINR(summary.monthTotal)}
              </div>
              <p className="text-xs font-mono-num opacity-75 mt-1">
                of {formatINR(prefs.monthlyBudget)} limit
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90" aria-hidden="true">
                  <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="6" />
                  <circle
                    cx="32"
                    cy="32"
                    r="26"
                    fill="none"
                    stroke={overBudget ? '#013237' : '#4CA771'}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 26}
                    strokeDashoffset={2 * Math.PI * 26 * (1 - budgetPct / 100)}
                    style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                </svg>
                <span className="absolute text-xs font-bold font-mono-num">{budgetPct}%</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBudgetInput(String(prefs.monthlyBudget));
                  setBudgetEdit((s) => !s);
                }}
                className="text-xs font-semibold underline underline-offset-4 cursor-pointer opacity-80 hover:opacity-100"
              >
                {budgetEdit ? 'Close' : 'Edit limit'}
              </button>
            </div>
          </div>

          {budgetEdit && (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="Monthly budget in ₹"
                className="bg-[#FFFFFF] text-[#013237] flex-1 min-h-[42px] px-3.5 rounded-2xl text-sm font-mono-num border border-[#4CA771]/40 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const n = Number(budgetInput);
                  if (Number.isFinite(n) && n > 0) updatePrefs({ monthlyBudget: n, currencySymbol: '₹' });
                  setBudgetEdit(false);
                }}
                className="nb-btn-primary min-h-[42px] px-5 rounded-full text-xs font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          )}

          <div className="space-y-2">
            <div className="h-3 rounded-full overflow-hidden bg-[#FFFFFF]/70">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${budgetPct}%`,
                  backgroundColor: overBudget ? '#013237' : '#4CA771',
                }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-mono-num">
              <span className="opacity-75">
                {overBudget
                  ? `Over by ${formatINR(summary.monthTotal - prefs.monthlyBudget)}`
                  : `${formatINR(Math.max(0, prefs.monthlyBudget - summary.monthTotal))} remaining`}
              </span>
              {nearBudget && !overBudget && <span className="font-semibold">Almost at limit</span>}
            </div>
          </div>
        </div>

        <div className="nb-surface rounded-3xl p-5 flex flex-col gap-3">
          <h2 className="font-display font-semibold text-base">Spending by Category</h2>
          {summary.byCategory.length === 0 ? (
            <p className="text-xs opacity-65 my-auto py-6 text-center">
              Log expenses this month to see category distribution.
            </p>
          ) : (
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.byCategory} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
                  <XAxis
                    dataKey="name"
                    tick={{ fill: prefs.theme === 'dark' ? '#C0E6BA' : '#013237', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: prefs.theme === 'dark' ? '#C0E6BA' : '#013237', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [formatINR(Number(value) || 0), 'Spent']}
                    contentStyle={{
                      backgroundColor: '#013237',
                      border: '1px solid #4CA771',
                      borderRadius: '14px',
                      color: '#EAF9E7',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="amount" radius={[10, 10, 0, 0]}>
                    {summary.byCategory.map((_, i) => (
                      <Cell key={i} fill={barColors[i % barColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Add Expense Form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="nb-surface rounded-3xl p-5 space-y-3 nb-animate-in">
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Expense title"
              required
              className="nb-input min-h-[44px] px-4 rounded-2xl text-sm"
            />
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount in ₹"
              required
              className="nb-input min-h-[44px] px-4 rounded-2xl text-sm font-mono-num"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="nb-input min-h-[44px] px-3.5 rounded-2xl text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="nb-input min-h-[44px] px-3.5 rounded-2xl text-sm"
            >
              {PAYMENT_METHODS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="nb-input min-h-[44px] px-3.5 rounded-2xl text-sm"
            />
          </div>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            className="nb-input w-full min-h-[44px] px-4 rounded-2xl text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              <button
                type="button"
                onClick={() => receiptInputRef.current?.click()}
                className="nb-btn-secondary min-h-[40px] px-4 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Receipt className="w-4 h-4" />
                <span>{receiptKey ? 'Receipt attached' : 'Attach receipt'}</span>
              </button>
              <input
                ref={receiptInputRef}
                type="file"
                accept="image/*,.pdf"
                onChange={handleReceipt}
                className="hidden"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="nb-btn-secondary min-h-[40px] px-4 rounded-full text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="nb-btn-primary min-h-[40px] px-5 rounded-full text-xs font-semibold cursor-pointer"
              >
                Save Expense
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#4CA771] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expenses..."
            className="nb-input w-full min-h-[44px] pl-11 pr-4 rounded-full text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'All' | ExpenseCategory)}
          className="nb-input min-h-[44px] px-4 rounded-full text-xs font-medium"
        >
          <option value="All">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Expense History */}
      {filtered.length === 0 ? (
        <div className="nb-surface rounded-3xl p-10 text-center space-y-2">
          <p className="font-display text-lg font-semibold">No expenses recorded</p>
          <p className="text-sm opacity-70">Tap Add Expense to start tracking your spending in ₹.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((exp) => (
            <div key={exp.id} className="nb-surface nb-card-lift rounded-3xl p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{exp.title}</div>
                <div className="text-xs opacity-65 font-mono-num mt-0.5">
                  {exp.category} · {exp.paymentMethod} · {formatDisplayDate(exp.date)}
                </div>
                {exp.description && <p className="text-xs opacity-60 mt-1">{exp.description}</p>}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono-num font-bold text-base text-[#4CA771] dark:text-[#C0E6BA]">
                  {formatINR(exp.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(exp)}
                  aria-label="Delete expense"
                  className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center opacity-55 hover:opacity-100 hover:bg-[#EAF9E7] dark:hover:bg-[#4CA771]/25 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete expense"
        description={`Remove "${deleteTarget?.title || ''}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) deleteExpense(deleteTarget.id);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
