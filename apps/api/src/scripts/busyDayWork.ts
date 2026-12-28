import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

type Node = { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] };
type Profile = { nodes: Node[]; samples: number[]; timeDeltas: number[] };

/** Short enough to read: the package or our own file, without the long folders in front. */
const nameOf = ({ callFrame: { functionName, url, lineNumber } }: Node) => {
  const file = url.replace(/^.*node_modules\/(\.pnpm\/[^/]+\/node_modules\/)?/, "").replace(/^.*\/dist\//, "OURS ");
  return `${functionName || "(no name)"} ${file}:${lineNumber + 1}`;
};

/** Reads the record that `node --cpu-prof` writes: which functions took the time. */
export const readWork = (folder: string, count = 40) => {
  const file = readdirSync(folder).find((name) => name.endsWith(".cpuprofile"));
  if (!file) throw new Error("Node wrote no record of the work");
  const { nodes, samples, timeDeltas } = JSON.parse(readFileSync(join(folder, file), "utf8")) as Profile;

  const timeOf = new Map<number, number>();
  samples.forEach((id, index) => timeOf.set(id, (timeOf.get(id) ?? 0) + (timeDeltas[index] ?? 0)));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const alone = new Map<string, number>();
  const together = new Map<string, number>();
  const walk = (id: number, above: Set<string>): number => {
    const node = byId.get(id)!;
    const name = nameOf(node);
    // A function that calls itself counts once.
    const isFirst = !above.has(name);
    if (isFirst) above.add(name);
    const own = timeOf.get(id) ?? 0;
    const total = (node.children ?? []).reduce((sum, child) => sum + walk(child, above), own);
    alone.set(name, (alone.get(name) ?? 0) + own);
    if (isFirst) {
      above.delete(name);
      together.set(name, (together.get(name) ?? 0) + total);
    }
    return total;
  };
  walk(nodes[0]!.id, new Set());

  const isWork = ([name]: [string, number]) => !/^\((idle|root)\)/.test(name);
  const all = [...alone].filter(isWork).reduce((sum, [, time]) => sum + time, 0);
  const top = (times: Map<string, number>) => [...times].filter(isWork).sort((one, other) => other[1] - one[1]).slice(0, count).map(([name, time]) => `${((time / all) * 100).toFixed(1)}% ${name}`);
  return { seconds: Math.round(all / 1e6), alone: top(alone), together: top(together) };
};
