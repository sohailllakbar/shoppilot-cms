/** Countries that couriers often price together. The names are those of apps/api/src/utils/world.ts. */
export const countryGroups: Array<[name: string, countries: string[]]> = [
  ["Gulf countries", ["Bahrain", "Kuwait", "Oman", "Qatar", "Saudi Arabia", "United Arab Emirates"]],
  ["European Union", ["Austria", "Belgium", "Bulgaria", "Croatia", "Cyprus", "Czechia", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece", "Hungary", "Ireland", "Italy", "Latvia", "Lithuania", "Luxembourg", "Malta", "Netherlands", "Poland", "Portugal", "Romania", "Slovakia", "Slovenia", "Spain", "Sweden"]],
  ["USA and Canada", ["Canada", "United States"]]
];

/** A short list for a card: the first names, and how many follow. */
export const countryNames = (countries: string[], most = 8) =>
  countries.length > most + 1 ? `${countries.slice(0, most).join(", ")} and ${countries.length - most} more` : countries.join(", ");
