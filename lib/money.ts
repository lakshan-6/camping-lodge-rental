const prices = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 2 });
export const money = (n: unknown) => 'Rs. ' + prices.format(Number(n || 0));
