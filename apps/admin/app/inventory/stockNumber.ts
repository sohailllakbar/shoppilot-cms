/** "12" is a new number, "+10" are ten more, "-1" is one less. Null when it is no number. */
export const readStock = (text: string, now: number) => {
  const wanted = text.replace(/\s/g, "");
  if (!/^[+-]?\d{1,7}$/.test(wanted)) return null;
  return Math.min(Math.max(/^[+-]/.test(wanted) ? now + Number(wanted) : Number(wanted), 0), 1_000_000);
};
