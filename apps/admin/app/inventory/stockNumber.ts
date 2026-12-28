/** "12" is a new number, "+10" are ten more, "-1" is one less. Null when it is no number. */
export const readStock = (text: string, now: number) => {
  const wanted = text.replace(/\s/g, "");
  if (!/^[+-]?\d{1,7}$/.test(wanted)) return null;
  return Math.min(Math.max(/^[+-]/.test(wanted) ? now + Number(wanted) : Number(wanted), 0), 1_000_000);
};

/** Said when something is back that customers asked for. */
export const waitingText = (waiting: number) => `${waiting === 1 ? "1 customer waits" : `${waiting} customers wait`} for this. Tell them under Customers, Waiting for stock.`;
