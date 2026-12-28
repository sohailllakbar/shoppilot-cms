import { describe, expect, it } from "vitest";
import { linesNow, takeTurns } from "./take-turns.js";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Writes down when work begins and ends. */
const diary = () => {
  const seen: string[] = [];
  const work = (name: string, ms = 5) => async () => {
    seen.push(`${name} in`);
    await wait(ms);
    seen.push(`${name} out`);
    return name;
  };
  return { seen, work };
};

describe("takeTurns", () => {
  it("lets those who want the same thing go one after the other, in the order they came", async () => {
    const { seen, work } = diary();
    const answers = await Promise.all([takeTurns(["dress"], work("a", 12)), takeTurns(["dress"], work("b", 1)), takeTurns(["dress"], work("c", 1))]);
    expect(seen).toEqual(["a in", "a out", "b in", "b out", "c in", "c out"]);
    expect(answers).toEqual(["a", "b", "c"]);
    expect(linesNow()).toBe(0);
  });

  it("does not hold up anybody who wants something else", async () => {
    const { seen, work } = diary();
    await Promise.all([takeTurns(["dress"], work("a", 20)), takeTurns(["lamp"], work("b", 1))]);
    expect(seen).toEqual(["a in", "b in", "b out", "a out"]);
  });

  it("waits in every line, and two who want the same two things never block each other", async () => {
    const { seen, work } = diary();
    await Promise.all([takeTurns(["dress", "lamp"], work("a")), takeTurns(["lamp", "dress"], work("b")), takeTurns(["dress"], work("c")), takeTurns(["lamp", "lamp"], work("d"))]);
    expect(seen.slice(0, 4)).toEqual(["a in", "a out", "b in", "b out"]);
    expect(seen).toHaveLength(8);
    expect(linesNow()).toBe(0);
  });

  it("goes on after somebody whose order was refused", async () => {
    const { seen, work } = diary();
    const refused = takeTurns(["dress"], async () => Promise.reject(new Error("sold out")));
    const next = takeTurns(["dress"], work("b"));
    await expect(refused).rejects.toThrow("sold out");
    expect(await next).toBe("b");
    expect(seen).toEqual(["b in", "b out"]);
    expect(linesNow()).toBe(0);
  });
});
