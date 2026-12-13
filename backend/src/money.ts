// Money values are PostgreSQL DECIMAL(12,2) columns, read and written as
// decimal text. These helpers keep the arithmetic exact.
export const centsOf = (value: string): bigint => {
  const negative = value.startsWith('-');
  const digits = negative ? value.slice(1) : value;
  const [whole, fraction = ''] = digits.split('.');
  if (!/^\d+$/.test(whole) || !/^\d{0,2}$/.test(fraction)) throw new Error(`Unsupported decimal value: ${value}`);
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0') || '0');
  return negative ? -cents : cents;
};

export const moneyOf = (cents: bigint): string => {
  const sign = cents < 0n ? '-' : '';
  const abs = cents < 0n ? -cents : cents;
  return `${sign}${abs / 100n}.${(abs % 100n).toString().padStart(2, '0')}`;
};

export const lineTotal = (price: string, quantity: number): bigint => centsOf(price) * BigInt(quantity);
