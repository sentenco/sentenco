// Pass lengths and prices for Pro and Pro+. Keep in step with _pass_price() and
// _pass_length() in sql/qr_payments.sql (the database never trusts the browser's amount).
// Each plan + length has its own Maya QR with the amount built in: public/pay/qr-<plan>-<length>.png

export const PASS_LENGTHS = [
  { key: "month", label: "1 month", short: "1 mo", months: 1 },
  { key: "m3", label: "3 months", short: "3 mo", months: 3 },
  { key: "m6", label: "6 months", short: "6 mo", months: 6 },
  { key: "m9", label: "9 months", short: "9 mo", months: 9 },
  { key: "year", label: "1 year", short: "1 yr", months: 12 },
];

export const PASS_PRICES = {
  pro: { month: 299, m3: 849, m6: 1599, m9: 2299, year: 2990 },
  pro_plus: { month: 350, m3: 999, m6: 1899, m9: 2699, year: 3500 },
};

export const lengthOf = (key) => PASS_LENGTHS.find((l) => l.key === key) || PASS_LENGTHS[0];
export const lengthLabel = (key) => lengthOf(key).label;

// Percent saved against paying the 1-month price every month.
export function savePercent(plan, key) {
  const p = PASS_PRICES[plan];
  if (!p) return 0;
  const full = p.month * lengthOf(key).months;
  return Math.round(((full - p[key]) / full) * 100);
}

export const qrImageFor = (plan, key) => `/pay/qr-${plan === "pro_plus" ? "proplus" : "pro"}-${key}.png`;
