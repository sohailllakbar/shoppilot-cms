/** One set for all charts. They read the colours of the page, so they follow the dark and the light version. */
export const chartColours = {
  mark: "rgb(var(--emerald-400))",
  words: "rgb(var(--zinc-400))",
  line: "rgb(var(--zinc-800))",
  pointer: "rgb(var(--zinc-700))",
  window: { background: "rgb(var(--zinc-950))", border: "1px solid rgb(var(--zinc-700))", borderRadius: 12 },
  windowTitle: { color: "rgb(var(--zinc-400))", fontSize: 12, fontWeight: 600 },
  windowText: { color: "rgb(var(--strong))" }
} as const;
