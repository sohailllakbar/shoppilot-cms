/** A spreadsheet would run "=..." as a formula. */
const startsLikeFormula = /^[=+\-@\t]/;

const writeCell = (value: string | number) => {
  const text = String(value);
  // The quote mark in front stops that. Reading a file takes it off again.
  const safe = typeof value === "string" && startsLikeFormula.test(text) ? `'${text}` : text;
  return /[",;\t\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** Excel makes a number of "00123" and loses the zeros, and the end of a very long one. The same quote mark stops that. */
export const keepDigits = (text: string) => (/^(0\d+|\d{16,})$/.test(text) ? `'${text}` : text);
/** "0300 1234567". With a space it stays a text, and is easier to read. */
export const spacedPhone = (phone: string) => phone.trim().replace(/^(\d{3,})(\d{7})$/, "$1 $2");

export const toCsv = (rows: (string | number)[][]) => `\uFEFF${rows.map((row) => row.map(writeCell).join(",")).join("\r\n")}\r\n`;

/** Gives the owner a file for Excel or Google Sheets. */
export const downloadCsv = (name: string, text: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
