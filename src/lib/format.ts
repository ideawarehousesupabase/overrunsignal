export const gbp = (n: number) =>
  Math.abs(n) >= 1_000_000 ? `£${(n / 1_000_000).toFixed(2)}m` : `£${Math.round(n).toLocaleString('en-GB')}`

export const pct = (n: number, digits = 1) => `${n > 0 ? '+' : ''}${n.toFixed(digits)}%`
