import { describe, expect, it } from "vitest";
import { places } from "../shopKits/places.js";
import { addressFormOf, addressText, countryName, phoneMistakes, readAddress, type TypedAddress } from "./address.js";
import { worldCountries } from "./world.js";

const write = (country: string, typed: TypedAddress) => {
  const { address, mistakes } = readAddress(country, typed);
  return mistakes.length ? mistakes : addressText(address);
};

describe("an address", () => {
  it.each<[string, TypedAddress, string]>([
    ["Pakistan", { shippingAddress: "House 5, Street 2, Gulberg", city: "Lahore" }, "House 5, Street 2, Gulberg, Lahore"],
    ["India", { shippingAddress: "12 Marine Drive", city: "Mumbai", region: "maharashtra", postcode: "400 001" }, "12 Marine Drive, Mumbai, Maharashtra 400001"],
    ["Bangladesh", { shippingAddress: "House 7, Road 4, Dhanmondi", city: "Dhaka", postcode: "১২০৫" }, "House 7, Road 4, Dhanmondi, Dhaka 1205"],
    ["Bangladesh", { shippingAddress: "House 7", city: "Dhaka" }, "House 7, Dhaka"],
    ["United Arab Emirates", { shippingAddress: "Flat 1204, Marina Tower", city: "Dubai Marina", region: "Dubai" }, "Flat 1204, Marina Tower, Dubai Marina, Dubai"],
    ["Saudi Arabia", { shippingAddress: "King Fahd Road", city: "Riyadh", postcode: "١٢٢١٤", addressCode: "rrrd 2929" }, "King Fahd Road, RRRD2929, Riyadh 12214"],
    ["Qatar", { shippingAddress: "Building 12, Street 840, Zone 61", city: "Doha" }, "Building 12, Street 840, Zone 61, Doha"],
    ["Turkey", { shippingAddress: "Bağdat Cad. 10", city: "Kadıköy", region: "İstanbul", postcode: "34710" }, "Bağdat Cad. 10, 34710 Kadıköy, İstanbul"],
    ["Malaysia", { shippingAddress: "1 Jalan Ampang", city: "Kuala Lumpur", region: "Kuala Lumpur", postcode: "50450" }, "1 Jalan Ampang, 50450 Kuala Lumpur, Kuala Lumpur"],
    ["Singapore", { shippingAddress: "10 Bayfront Avenue", postcode: "018956" }, "10 Bayfront Avenue, Singapore 018956"],
    ["United Kingdom", { shippingAddress: "10 Downing Street", city: "London", postcode: "sw1a2aa" }, "10 Downing Street, London, SW1A 2AA"],
    ["United Kingdom", { shippingAddress: "1 Station Road", city: "Leeds", postcode: "LS1 4DY" }, "1 Station Road, Leeds, LS1 4DY"],
    ["Ireland", { shippingAddress: "1 Merrion Square", city: "Dublin", region: "Dublin", postcode: "d02af30" }, "1 Merrion Square, Dublin, Co. Dublin, D02 AF30"],
    ["Germany", { shippingAddress: "Invalidenstraße 1", city: "Berlin", postcode: "10115" }, "Invalidenstraße 1, 10115 Berlin"],
    ["France", { shippingAddress: "1 rue de Rivoli", city: "Paris", postcode: "75001" }, "1 rue de Rivoli, 75001 Paris"],
    ["Spain", { shippingAddress: "Calle Mayor 1", city: "Madrid", region: "Madrid", postcode: "28013" }, "Calle Mayor 1, 28013 Madrid, Madrid"],
    ["Italy", { shippingAddress: "Via Dante 1", city: "Milano", region: "MI", postcode: "20121" }, "Via Dante 1, 20121 Milano MI"],
    ["Netherlands", { shippingAddress: "Damrak 1", city: "Amsterdam", postcode: "1012ab" }, "Damrak 1, 1012 AB Amsterdam"],
    ["United States", { shippingAddress: "500 Congress Ave, Apt 4", city: "Austin", region: "texas", postcode: "78701" }, "500 Congress Ave, Apt 4, Austin, TX 78701"],
    ["United States", { shippingAddress: "1 Main St", city: "Boston", region: "MA", postcode: "021081234" }, "1 Main St, Boston, MA 02108-1234"],
    ["Canada", { shippingAddress: "290 Bremner Blvd", city: "Toronto", region: "ON", postcode: "m5v3l9" }, "290 Bremner Blvd, Toronto, ON M5V 3L9"],
    ["Australia", { shippingAddress: "1 Swanston St", city: "Melbourne", region: "Victoria", postcode: "3000" }, "1 Swanston St, Melbourne VIC 3000"],
    ["South Africa", { shippingAddress: "1 Long Street", city: "Cape Town", region: "Western Cape", postcode: "8001" }, "1 Long Street, Cape Town, Western Cape, 8001"],
    ["Nigeria", { shippingAddress: "5 Allen Avenue", city: "Ikeja", region: "Lagos" }, "5 Allen Avenue, Ikeja, Lagos"]
  ])("in %s reads as people write it there", (country, typed, text) => {
    expect(write(country, typed)).toBe(text);
  });

  it("asks for nothing new in Pakistan, or in a country that we do not know", () => {
    for (const country of ["Pakistan", "", "Atlantis"]) expect(addressFormOf(country)).toMatchObject({ city: "City", region: null, postcode: null, code: null });
    expect(write("Atlantis", { shippingAddress: "Sea street 1, 0154", city: "Poseidon", postcode: "0154" })).toBe("Sea street 1, 0154, Poseidon");
    // An old page of the store may not send the city.
    expect(write("Pakistan", { shippingAddress: "House 5, Lahore" })).toBe("House 5, Lahore");
  });

  it("takes a postcode, if there is one, in every country without rules of its own", () => {
    expect(addressFormOf("norway")).toMatchObject({ country: "Norway", region: null, postcode: { label: "Postcode", isRequired: false }, isPostcodeFirst: false });
    expect(write("Norway", { shippingAddress: "Karl Johans gate 1", city: "Oslo", postcode: " 0154 " })).toBe("Karl Johans gate 1, Oslo 0154");
    expect(write("Portugal", { shippingAddress: "Rua Augusta 1", city: "Lisboa", postcode: "1100-048" })).toBe("Rua Augusta 1, Lisboa 1100-048");
    expect(write("Oman", { shippingAddress: "Way 3012, House 5", city: "Muscat" })).toBe("Way 3012, House 5, Muscat");
    for (const country of worldCountries) expect([countryName(country.toLowerCase()), addressFormOf(country).country], country).toEqual([country, country]);
    expect(new Set(worldCountries).size).toBe(worldCountries.length);
    for (const { country } of places) expect(worldCountries).toContain(country);
  });

  it("names the country on a parcel that leaves it", () => {
    const { address } = readAddress("United Kingdom", { shippingAddress: "10 Downing Street", city: "London", postcode: "sw1a2aa" });
    expect(addressText(address, "Pakistan")).toBe("10 Downing Street, London, SW1A 2AA, United Kingdom");
    expect(addressText(address, "UK")).toBe("10 Downing Street, London, SW1A 2AA");
  });

  it("wants the country code in a phone number in another country", () => {
    for (const phone of ["+44 7700 900123", "0044 7700 900123", "(+44) 7700 900123", "٠٠٤٤٧٧٠٠٩٠٠١٢٣"]) expect(phoneMistakes(phone), phone).toEqual([]);
    for (const phone of ["07700 900123", "0300 1234567", "7700900123", ""]) expect(phoneMistakes(phone), phone).toEqual([{ field: "customerPhone", message: expect.stringContaining("country code") }]);
  });

  it("names every field that is missing", () => {
    expect(write("United States", { shippingAddress: "1 Main St" })).toEqual([
      { field: "city", message: "Please enter your city." },
      { field: "region", message: "Please enter your state." },
      { field: "postcode", message: "Please enter your ZIP code." }
    ]);
    expect(write("India", { shippingAddress: "1 Road", city: "Pune", region: "Atlantis", postcode: "411001" })).toEqual([{ field: "region", message: "Please enter your state." }]);
  });

  it.each([["United Kingdom", "12345"], ["United Kingdom", "SW1"], ["Germany", "1011"], ["India", "012345"], ["Canada", "D1A 1A1"], ["Netherlands", "0123 AB"], ["Singapore", "1234"], ["Nigeria", "12"]])("in %s knows that %s is no postcode", (country, postcode) => {
    const { mistakes } = readAddress(country, { shippingAddress: "1", city: "A", region: country === "India" ? "Goa" : country === "Canada" ? "ON" : "Lagos", postcode });
    expect(mistakes).toEqual([{ field: "postcode", message: expect.stringMatching(/^Please check your .+\. It looks like this: .+/) }]);
  });

  it("has rules for every country where a shop can stand, and its own examples pass them", () => {
    for (const { country } of places) {
      expect(countryName(country.toUpperCase()), country).toBe(country);
      const { region, postcode, code } = addressFormOf(country);
      const typed = { shippingAddress: "1", city: "A", region: region?.choices?.at(-1)?.[1] ?? region?.example, postcode: postcode?.example, addressCode: code?.example };
      expect(readAddress(country, typed).mistakes, country).toEqual([]);
      for (const [kept] of region?.choices ?? []) expect(readAddress(country, { ...typed, region: kept }).address.region, country).toBe(kept);
    }
    expect(["USA", "U.K.", "UAE", "Türkiye"].map(countryName)).toEqual(["United States", "United Kingdom", "United Arab Emirates", "Turkey"]);
  });
});
