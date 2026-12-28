/**
 * Draws a text as a QR code, after ISO/IEC 18004: bytes, a medium safety (15 of 100 squares may be dirty), and up
 * to 213 letters. It is made on this device, so a secret in it never goes to a website that makes pictures.
 */

const largest = 10;
/** For each size: how many safety bytes a block has, and how many blocks there are. */
const safetyBytes = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const blockCount = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];

const allBytes = (version: number) => {
  let squares = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const marks = Math.floor(version / 7) + 2;
    squares -= (25 * marks - 10) * marks - 55;
    if (version >= 7) squares -= 36;
  }
  return Math.floor(squares / 8);
};
const dataBytes = (version: number) => allBytes(version) - safetyBytes[version]! * blockCount[version]!;

/** Multiplies in the field of 256 numbers that QR codes use. */
const times = (a: number, b: number) => {
  let product = 0;
  for (let bit = 7; bit >= 0; bit -= 1) {
    product = (product << 1) ^ ((product >>> 7) * 0x11d);
    product ^= ((b >>> bit) & 1) * a;
  }
  return product;
};

const safetyOf = (data: number[], count: number) => {
  const divisor = [...Array<number>(count - 1).fill(0), 1];
  let root = 1;
  for (let step = 0; step < count; step += 1) {
    for (let index = 0; index < count; index += 1) divisor[index] = times(divisor[index]!, root) ^ (divisor[index + 1] ?? 0);
    root = times(root, 2);
  }
  const rest = Array<number>(count).fill(0);
  for (const byte of data) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((part, index) => (rest[index]! ^= times(part, factor)));
  }
  return rest;
};

/** The text, filled up, cut into blocks, each with its safety, and mixed. */
const bytesOf = (text: Uint8Array, version: number) => {
  const bits: number[] = [];
  const add = (value: number, length: number) => {
    for (let bit = length - 1; bit >= 0; bit -= 1) bits.push((value >>> bit) & 1);
  };
  const room = dataBytes(version) * 8;
  add(4, 4);
  add(text.length, version < 10 ? 8 : 16);
  text.forEach((byte) => add(byte, 8));
  add(0, Math.min(4, room - bits.length));
  add(0, (8 - (bits.length % 8)) % 8);
  for (let fill = 0xec; bits.length < room; fill ^= 0xec ^ 0x11) add(fill, 8);
  const data = Array.from({ length: room / 8 }, (_, index) => bits.slice(index * 8, index * 8 + 8).reduce((byte, bit) => (byte << 1) | bit, 0));

  const count = blockCount[version]!;
  const short = Math.floor(data.length / count);
  const longOnes = data.length % count;
  let start = 0;
  const blocks = Array.from({ length: count }, (_, index) => {
    const block = data.slice(start, (start += short + (index >= count - longOnes ? 1 : 0)));
    return { block, safety: safetyOf(block, safetyBytes[version]!) };
  });
  const mixed: number[] = [];
  for (let index = 0; index <= short; index += 1) for (const { block } of blocks) if (index < block.length) mixed.push(block[index]!);
  for (let index = 0; index < safetyBytes[version]!; index += 1) for (const { safety } of blocks) mixed.push(safety[index]!);
  return mixed;
};

const masks: Array<(x: number, y: number) => boolean> = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
];

/** How hard a picture is to read: long lines, blocks, and shapes like the three corners. */
const badness = (dark: boolean[][]) => {
  const size = dark.length;
  let points = 0;
  for (const at of [(line: number, place: number) => dark[line]![place]!, (line: number, place: number) => dark[place]![line]!]) {
    for (let line = 0; line < size; line += 1) {
      const row = Array.from({ length: size }, (_, place) => (at(line, place) ? "1" : "0")).join("");
      for (const run of row.match(/0{5,}|1{5,}/g) ?? []) points += run.length - 2;
      for (let place = 0; place + 11 <= size; place += 1) if (["10111010000", "00001011101"].includes(row.slice(place, place + 11))) points += 40;
    }
  }
  for (let y = 1; y < size; y += 1) for (let x = 1; x < size; x += 1) if (dark[y]![x] === dark[y - 1]![x] && dark[y]![x] === dark[y]![x - 1] && dark[y]![x] === dark[y - 1]![x - 1]) points += 3;
  const share = dark.flat().filter(Boolean).length / (size * size);
  return points + Math.floor(Math.abs(share * 100 - 50) / 5) * 10;
};

const withCheck = (value: number, length: number, divisor: number) => {
  let rest = value;
  for (let step = 0; step < length; step += 1) rest = (rest << 1) ^ ((rest >>> (length - 1)) * divisor);
  return (value << length) | rest;
};

/** True is a dark square. Nothing when the text is too long. */
export const qrCode = (text: string): boolean[][] | null => {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  while (version <= largest && 4 + (version < 10 ? 8 : 16) + bytes.length * 8 > dataBytes(version) * 8) version += 1;
  if (version > largest) return null;

  const size = version * 4 + 17;
  const dark = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const isFixed = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const fix = (x: number, y: number, isDark: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    dark[y]![x] = isDark;
    isFixed[y]![x] = true;
  };

  for (let place = 0; place < size; place += 1) {
    fix(6, place, place % 2 === 0);
    fix(place, 6, place % 2 === 0);
  }
  for (const [cornerX, cornerY] of [[3, 3], [size - 4, 3], [3, size - 4]] as const) {
    for (let y = -4; y <= 4; y += 1) for (let x = -4; x <= 4; x += 1) {
      const ring = Math.max(Math.abs(x), Math.abs(y));
      fix(cornerX + x, cornerY + y, ring !== 2 && ring !== 4);
    }
  }
  const marks = version === 1 ? 0 : Math.floor(version / 7) + 2;
  const step = marks ? Math.ceil((version * 4 + 4) / (marks * 2 - 2)) * 2 : 0;
  const places = Array.from({ length: marks }, (_, index) => (index === 0 ? 6 : size - 7 - (marks - 1 - index) * step));
  places.forEach((markX, column) => places.forEach((markY, row) => {
    // Three of them would lie on the corners.
    if ((column === 0 && row === 0) || (column === 0 && row === marks - 1) || (column === marks - 1 && row === 0)) return;
    for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) fix(markX + x, markY + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  }));

  const writeFormat = (mask: number) => {
    // A medium safety is 0, so only the number of the mask stands here.
    const format = withCheck(mask, 10, 0x537) ^ 0x5412;
    const bit = (index: number) => ((format >>> index) & 1) === 1;
    for (let index = 0; index <= 5; index += 1) fix(8, index, bit(index));
    fix(8, 7, bit(6));
    fix(8, 8, bit(7));
    fix(7, 8, bit(8));
    for (let index = 9; index < 15; index += 1) fix(14 - index, 8, bit(index));
    for (let index = 0; index < 8; index += 1) fix(size - 1 - index, 8, bit(index));
    for (let index = 8; index < 15; index += 1) fix(8, size - 15 + index, bit(index));
    fix(8, size - 8, true);
  };
  writeFormat(0);
  if (version >= 7) {
    const sign = withCheck(version, 12, 0x1f25);
    for (let index = 0; index < 18; index += 1) {
      const isDark = ((sign >>> index) & 1) === 1;
      const far = size - 11 + (index % 3);
      fix(far, Math.floor(index / 3), isDark);
      fix(Math.floor(index / 3), far, isDark);
    }
  }

  // In a snake, two squares wide, from the lower right corner.
  const data = bytesOf(bytes, version);
  let next = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let line = 0; line < size; line += 1) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - line : line;
      for (const x of [right, right - 1]) {
        if (isFixed[y]![x] || next >= data.length * 8) continue;
        dark[y]![x] = ((data[next >>> 3]! >>> (7 - (next & 7))) & 1) === 1;
        next += 1;
      }
    }
  }

  // The one of eight patterns that is easiest to read.
  const wear = (mask: number) => {
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (!isFixed[y]![x] && masks[mask]!(x, y)) dark[y]![x] = !dark[y]![x];
    writeFormat(mask);
  };
  const points = masks.map((_, mask) => {
    wear(mask);
    const result = badness(dark);
    wear(mask);
    return result;
  });
  wear(points.indexOf(Math.min(...points)));
  return dark;
};
