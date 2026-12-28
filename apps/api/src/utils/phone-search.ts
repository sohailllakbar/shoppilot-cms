/** The last ten digits, so 0300 1234567 and +92 300 1234567 are the same phone. */
export const comparablePhone = (phone: string) => phone.replace(/\D/g, "").slice(-10);

export const isSamePhone = (a: string, b: string) => comparablePhone(a).length >= 7 && comparablePhone(a) === comparablePhone(b);

/**
 * Finds a phone number however it was written: "0300-1234567" also finds "+92 300 1234567".
 * Null when somebody searches for a word.
 */
export const phonePattern = (search: string) => {
  if (!/^[\d\s+().-]+$/.test(search)) return null;
  // Nine digits are a whole number without the 0 or the code of the country, in every country we sell in.
  const digits = search.replace(/\D/g, "").replace(/^0+/, "").slice(-9);
  return digits.length >= 3 ? new RegExp(digits.split("").join("\\D*")) : null;
};
