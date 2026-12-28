/** For each thing: when the last one in its line is done. */
const lines = new Map<string, Promise<void>>();

/**
 * Lets work that needs the same things go one after the other, in the order it came. Work that needs
 * other things does not wait.
 *
 * The database already makes sure that nothing is sold twice. But when many orders change the same product
 * at once, it lets one through and sends all others back to try again a little later, and the last of 300
 * shoppers waited 20 seconds. In a line each waits only for the ones before. With several copies of this
 * server each has its own line, and the database still decides between them.
 */
export const takeTurns = async <T>(things: string[], work: () => Promise<T>): Promise<T> => {
  const wanted = [...new Set(things)];
  const before = wanted.map((thing) => lines.get(thing));
  let leave: () => void = () => undefined;
  const mine = new Promise<void>((resolve) => (leave = resolve));
  // In all lines at the same moment, so two can never wait for each other.
  wanted.forEach((thing) => lines.set(thing, mine));

  try {
    await Promise.all(before);
    return await work();
  } finally {
    leave();
    wanted.forEach((thing) => {
      if (lines.get(thing) === mine) lines.delete(thing);
    });
  }
};

/** For tests: how many lines there are now. */
export const linesNow = () => lines.size;
