export type AdminTheme = "dark" | "light" | "device";

const key = "shoppilot_admin_theme";

/** Runs before the first picture of the page, so nobody sees a dark flash in the light version. */
export const themeScript = `(() => {
  let theme = "dark";
  try { theme = localStorage.getItem("${key}") || "dark"; } catch {}
  const isLight = theme === "light" || (theme === "device" && matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
})();`;

export const readTheme = (): AdminTheme => {
  try {
    const saved = window.localStorage.getItem(key);
    return saved === "light" || saved === "device" ? saved : "dark";
  } catch {
    return "dark";
  }
};

export const wearTheme = (theme: AdminTheme) => {
  const isLight = theme === "light" || (theme === "device" && window.matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  // The bar of a phone's browser takes the same colour.
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isLight ? "#ffffff" : "#0D031B");
};

export const saveTheme = (theme: AdminTheme) => {
  try {
    window.localStorage.setItem(key, theme);
  } catch {
    // Private browsing: it stays until the page is closed.
  }
  wearTheme(theme);
};
