'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { CurrencyCode, PricingRule, PropertySettings } from '@/lib/types';

export default function PricingTab({
  settings,
  rules,
  onRefresh,
}: {
  settings: PropertySettings;
  rules: PricingRule[];
  onRefresh: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    default_currency: settings.default_currency,
    lkr_per_usd: settings.lkr_per_usd,
    inquiry_only_pricing: settings.inquiry_only_pricing,
    base_nightly_usd: settings.base_nightly_usd ?? '',
    base_nightly_lkr: settings.base_nightly_lkr ?? '',
    weekend_nightly_usd: settings.weekend_nightly_usd ?? '',
    weekend_nightly_lkr: settings.weekend_nightly_lkr ?? '',
    min_stay_nights: settings.min_stay_nights,
    advance_payment_percent: settings.advance_payment_percent,
    cleaning_fee_usd: settings.cleaning_fee_usd,
    service_charge_percent: settings.service_charge_percent,
  });

  const [ruleName, setRuleName] = useState('');
  const [ruleType, setRuleType] = useState<'seasonal' | 'special_date' | 'discount'>('seasonal');
  const [ruleStart, setRuleStart] = useState('');
  const [ruleEnd, setRuleEnd] = useState('');
  const [ruleUsd, setRuleUsd] = useState('');
  const [ruleLkr, setRuleLkr] = useState('');
  const [ruleDiscount, setRuleDiscount] = useState('0');
  const [ruleMinStay, setRuleMinStay] = useState('1');

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function saveBasePricing(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/admin/pricing', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setMsg('Pricing settings saved.');
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function addRule(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/admin/pricing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: ruleName,
          rule_type: ruleType,
          start_date: ruleStart,
          end_date: ruleEnd,
          nightly_usd: ruleUsd ? Number(ruleUsd) : null,
          nightly_lkr: ruleLkr ? Number(ruleLkr) : null,
          discount_percent: Number(ruleDiscount) || 0,
          min_stay_nights: Number(ruleMinStay) || 1,
        }),
      });
      if (res.ok) {
        setRuleName('');
        setRuleUsd('');
        setRuleLkr('');
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function deleteRule(id: string) {
    setBusy(true);
    try {
      await fetch(`/api/admin/pricing?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={saveBasePricing} className="bg-white border border-stone-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4">
          <div>
            <h3 className="text-sm font-semibold text-espresso">Villa Pricing &amp; Currency Configuration</h3>
            <p className="text-xs text-stone-500">
              Until rates are published, the public booking engine operates in inquiry-based mode.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-espresso cursor-pointer">
            <input
              type="checkbox"
              checked={form.inquiry_only_pricing}
              onChange={(e) => setForm({ ...form, inquiry_only_pricing: e.target.checked })}
              className="h-4 w-4 accent-olive"
            />
            Inquiry-Only Mode (Hide Public Prices)
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <label className="space-y-1">
            <span>Default Currency</span>
            <select
              value={form.default_currency}
              onChange={(e) => setForm({ ...form, default_currency: e.target.value as CurrencyCode })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="USD">USD ($)</option>
              <option value="LKR">LKR (Rs.)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span>LKR per USD Rate</span>
            <input
              type="number"
              value={form.lkr_per_usd}
              onChange={(e) => setForm({ ...form, lkr_per_usd: Number(e.target.value) })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Minimum Stay (Nights)</span>
            <input
              type="number"
              min={1}
              value={form.min_stay_nights}
              onChange={(e) => setForm({ ...form, min_stay_nights: Number(e.target.value) })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Advance Deposit (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={form.advance_payment_percent}
              onChange={(e) => setForm({ ...form, advance_payment_percent: Number(e.target.value) })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Base Nightly (USD)</span>
            <input
              type="number"
              value={form.base_nightly_usd}
              onChange={(e) => setForm({ ...form, base_nightly_usd: e.target.value })}
              placeholder="Not set"
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Base Nightly (LKR)</span>
            <input
              type="number"
              value={form.base_nightly_lkr}
              onChange={(e) => setForm({ ...form, base_nightly_lkr: e.target.value })}
              placeholder="Not set"
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Weekend Nightly (USD)</span>
            <input
              type="number"
              value={form.weekend_nightly_usd}
              onChange={(e) => setForm({ ...form, weekend_nightly_usd: e.target.value })}
              placeholder="Optional"
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Weekend Nightly (LKR)</span>
            <input
              type="number"
              value={form.weekend_nightly_lkr}
              onChange={(e) => setForm({ ...form, weekend_nightly_lkr: e.target.value })}
              placeholder="Optional"
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Cleaning Fee (USD)</span>
            <input
              type="number"
              min={0}
              value={form.cleaning_fee_usd}
              onChange={(e) => setForm({ ...form, cleaning_fee_usd: Number(e.target.value) })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Service Charge (%)</span>
            <input
              type="number"
              min={0}
              max={50}
              value={form.service_charge_percent}
              onChange={(e) => setForm({ ...form, service_charge_percent: Number(e.target.value) })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={busy}
            className="bg-olive text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-espresso transition"
          >
            {busy ? 'Saving...' : 'Save Pricing Configuration'}
          </button>
          {msg && <span className="text-xs text-emerald-700 font-medium">{msg}</span>}
        </div>
      </form>

      {/* Seasonal & Special Date Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={addRule} className="lg:col-span-5 bg-white border border-stone-200 p-6 space-y-4">
          <h3 className="text-sm font-semibold text-espresso flex items-center gap-2">
            <Plus className="h-4 w-4 text-champagne" /> Add Seasonal / Special Date Rule
          </h3>
          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <span>Rule Name *</span>
              <input
                type="text"
                required
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="e.g. Peak Season Dec–Jan"
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span>Rule Type</span>
              <select
                value={ruleType}
                onChange={(e) => setRuleType(e.target.value as typeof ruleType)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              >
                <option value="seasonal">Seasonal Rate</option>
                <option value="special_date">Special Date Override</option>
                <option value="discount">Percentage Discount</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span>Start Date *</span>
                <input
                  type="date"
                  required
                  value={ruleStart}
                  onChange={(e) => setRuleStart(e.target.value)}
                  className="w-full border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span>End Date *</span>
                <input
                  type="date"
                  required
                  value={ruleEnd}
                  onChange={(e) => setRuleEnd(e.target.value)}
                  className="w-full border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span>Nightly USD</span>
                <input
                  type="number"
                  value={ruleUsd}
                  onChange={(e) => setRuleUsd(e.target.value)}
                  className="w-full border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span>Nightly LKR</span>
                <input
                  type="number"
                  value={ruleLkr}
                  onChange={(e) => setRuleLkr(e.target.value)}
                  className="w-full border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span>Discount (%)</span>
                <input
                  type="number"
                  value={ruleDiscount}
                  onChange={(e) => setRuleDiscount(e.target.value)}
                  className="w-full border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span>Min Stay</span>
                <input
                  type="number"
                  min={1}
                  value={ruleMinStay}
                  onChange={(e) => setRuleMinStay(e.target.value)}
                  className="w-full border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-espresso text-white py-2.5 text-xs font-semibold uppercase tracking-wider"
          >
            Add Pricing Rule
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-stone-200 p-6 space-y-4">
          <h3 className="text-sm font-semibold text-espresso">Active Pricing Rules</h3>
          <div className="divide-y divide-stone-100 text-xs">
            {rules.map((r) => (
              <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-espresso">
                    {r.name} <span className="text-champagne uppercase">({r.rule_type})</span>
                  </p>
                  <p className="text-stone-500">
                    {r.start_date} to {r.end_date} · Min {r.min_stay_nights}n ·{' '}
                    {r.nightly_usd ? `$${r.nightly_usd}` : ''} {r.nightly_lkr ? `LKR ${r.nightly_lkr}` : ''}{' '}
                    {r.discount_percent ? `-${r.discount_percent}%` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteRule(r.id)}
                  className="p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {rules.length === 0 && (
              <p className="text-stone-400 py-6 text-center">No seasonal or special rules configured.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
