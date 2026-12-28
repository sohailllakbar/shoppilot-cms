const place = "{number}";

/** What stays the same in a courier's links: the link with a place for the number. Empty when the number is not in it. */
export const learnLink = (url: string, number: string) => {
  const typed = encodeURIComponent(number.trim());
  // A short number is found in links by accident.
  if (typed.length < 5 || !/^https?:\/\//i.test(url)) return "";
  const at = url.toLowerCase().lastIndexOf(typed.toLowerCase());
  return at < 0 ? "" : `${url.slice(0, at)}${place}${url.slice(at + typed.length)}`;
};

export const makeLink = (pattern: string, number: string) => (pattern && number.trim() ? pattern.replace(place, () => encodeURIComponent(number.trim())) : "");
