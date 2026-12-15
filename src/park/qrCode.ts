// Zero-dependency offline ISO/IEC 18004 QR Code encoder (Byte mode, EC Level M, versions 1-12)
// Produces scannable QR code matrices locally in browser with zero external URLs.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function polyMul(p: Uint8Array, q: Uint8Array): Uint8Array {
  const res = new Uint8Array(p.length + q.length - 1);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      res[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return res;
}

function getGeneratorPoly(ecLen: number): Uint8Array {
  let poly: Uint8Array = new Uint8Array([1]);
  for (let i = 0; i < ecLen; i++) {
    poly = polyMul(poly, new Uint8Array([1, GF_EXP[i]]));
  }
  return poly;
}

function rsComputeEc(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = getGeneratorPoly(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Version specs for EC Level M (Medium, ~15% recovery)
// [totalDataCodewords, ecCodewordsPerBlock, group1Blocks, group1DataLen, group2Blocks, group2DataLen]
const VERSION_SPECS_M: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [0, 0, 0, 0, 0, 0], // dummy 0
  [16, 10, 1, 16, 0, 0], // v1 (21x21)
  [28, 16, 1, 28, 0, 0], // v2 (25x25)
  [44, 26, 1, 44, 0, 0], // v3 (29x29)
  [64, 18, 2, 32, 0, 0], // v4 (33x33)
  [86, 24, 2, 43, 0, 0], // v5 (37x37)
  [108, 16, 4, 27, 0, 0], // v6 (41x41)
  [124, 18, 4, 31, 0, 0], // v7 (45x45)
  [154, 22, 2, 38, 2, 39], // v8 (49x49)
  [182, 22, 3, 36, 2, 37], // v9 (53x53)
  [216, 26, 4, 43, 1, 44], // v10 (57x57)
  [254, 30, 1, 50, 4, 51], // v11 (61x61)
  [290, 22, 6, 36, 2, 37], // v12 (65x65)
];

const ALIGNMENT_POSITIONS: ReadonlyArray<readonly number[]> = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
];

function computeFormatBits(maskIdx: number): number {
  // EC Level M = 00
  const data = (0b00 << 3) | (maskIdx & 0x7);
  let rem = data << 10;
  const gen = 0b10100110111;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) {
      rem ^= gen << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

function computeVersionBits(version: number): number {
  let rem = version << 12;
  const gen = 0b1111100100101;
  for (let i = 17; i >= 12; i--) {
    if ((rem >> i) & 1) {
      rem ^= gen << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function maskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function scorePenalty(mat: Uint8Array, size: number): number {
  let penalty = 0;
  // Rule 1: adjacent same-color runs >= 5
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (mat[r * size + c] === mat[r * size + c - 1]) {
        run++;
      } else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (mat[r * size + c] === mat[(r - 1) * size + c]) {
        run++;
      } else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = mat[r * size + c];
      if (
        mat[r * size + c + 1] === v &&
        mat[(r + 1) * size + c] === v &&
        mat[(r + 1) * size + c + 1] === v
      ) {
        penalty += 3;
      }
    }
  }
  // Rule 4: dark ratio balance
  let dark = 0;
  for (let i = 0; i < mat.length; i++) if (mat[i]) dark++;
  const pct = (dark * 100) / mat.length;
  penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return penalty;
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  for (let v = 1; v < VERSION_SPECS_M.length; v++) {
    const capBytes = VERSION_SPECS_M[v][0];
    const headerBits = 4 + (v <= 9 ? 8 : 16);
    const neededCodewords = Math.ceil((headerBits + bytes.length * 8) / 8);
    if (neededCodewords <= capBytes) {
      version = v;
      break;
    }
    version = v;
  }

  const [totalDataCw, ecLen, g1Blocks, g1Len, g2Blocks, g2Len] = VERSION_SPECS_M[version];
  const maxBytes = totalDataCw - (version <= 9 ? 2 : 3);
  const payload = bytes.length > maxBytes ? bytes.slice(0, maxBytes) : bytes;

  // Build bit stream: Mode 0100 (Byte), Char count, Payload, Terminator, Pad
  const bits: number[] = [];
  const pushBits = (val: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(payload.length, version <= 9 ? 8 : 16);
  for (let i = 0; i < payload.length; i++) pushBits(payload[i], 8);
  const maxBits = totalDataCw * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = new Uint8Array(totalDataCw);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
    dataCw[byteIdx++] = b;
  }
  const padBytes = [0xec, 0x11];
  let pIdx = 0;
  while (byteIdx < totalDataCw) {
    dataCw[byteIdx++] = padBytes[pIdx % 2];
    pIdx++;
  }

  // Split blocks & compute RS EC
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (let b = 0; b < g1Blocks; b++) {
    const blk = dataCw.slice(offset, offset + g1Len);
    offset += g1Len;
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeEc(blk, ecLen));
  }
  for (let b = 0; b < g2Blocks; b++) {
    const blk = dataCw.slice(offset, offset + g2Len);
    offset += g2Len;
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeEc(blk, ecLen));
  }

  // Interleave codewords
  const stream: number[] = [];
  const maxDataLen = Math.max(g1Len, g2Len);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) stream.push(blk[i]);
    }
  }
  for (let i = 0; i < ecLen; i++) {
    for (const blk of ecBlocks) {
      stream.push(blk[i]);
    }
  }

  const size = 17 + version * 4;
  const baseModules = new Uint8Array(size * size);
  const isReserved = new Uint8Array(size * size);

  const setModule = (r: number, c: number, dark: boolean, reserve = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    baseModules[r * size + c] = dark ? 1 : 0;
    if (reserve) isReserved[r * size + c] = 1;
  };

  const placeFinder = (tr: number, tc: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = tr + r;
        const cc = tc + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const isRing = r === 0 || r === 6 || c === 0 || c === 6;
        const isCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setModule(rr, cc, inOuter && (isRing || isCore), true);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    setModule(6, i, dark, true);
    setModule(i, 6, dark, true);
  }

  // Alignment patterns
  const alignCoords = ALIGNMENT_POSITIONS[version] || [];
  for (const ar of alignCoords) {
    for (const ac of alignCoords) {
      if (isReserved[ar * size + ac]) continue;
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const dark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
          setModule(ar + r, ac + c, dark, true);
        }
      }
    }
  }

  // Dark module
  setModule(size - 8, 8, true, true);

  // Reserve format info cells
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      isReserved[8 * size + i] = 1;
      isReserved[i * size + 8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    isReserved[8 * size + (size - 1 - i)] = 1;
    if (i < 7) isReserved[(size - 1 - i) * size + 8] = 1;
  }

  // Version info for >= 7
  if (version >= 7) {
    const vBits = computeVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setModule(a, b, dark, true);
      setModule(b, a, dark, true);
    }
  }

  // Place data bits in zig-zag order
  const dataBits: number[] = [];
  for (const cw of stream) {
    for (let k = 7; k >= 0; k--) dataBits.push((cw >> k) & 1);
  }
  let bitPtr = 0;
  let goingUp = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = goingUp ? size - 1 - step : step;
      for (let cOff = 0; cOff < 2; cOff++) {
        const c = col - cOff;
        if (!isReserved[r * size + c]) {
          baseModules[r * size + c] = bitPtr < dataBits.length ? dataBits[bitPtr++] : 0;
        }
      }
    }
    goingUp = !goingUp;
  }

  // Evaluate all 8 masks and pick lowest penalty
  let bestMask = 0;
  let bestScore = Infinity;
  let bestMat = baseModules;

  for (let m = 0; m < 8; m++) {
    const candidate = new Uint8Array(baseModules);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isReserved[r * size + c] && maskCondition(m, r, c)) {
          candidate[r * size + c] ^= 1;
        }
      }
    }
    // Apply format bits
    const fmt = computeFormatBits(m);
    for (let i = 0; i < 15; i++) {
      const dark = ((fmt >> i) & 1) === 1;
      // Horizontal + vertical copy 1
      if (i < 6) candidate[8 * size + i] = dark ? 1 : 0;
      else if (i < 8) candidate[8 * size + (i + 1)] = dark ? 1 : 0;
      else candidate[8 * size + (size - 15 + i)] = dark ? 1 : 0;

      if (i < 8) candidate[(size - 1 - i) * size + 8] = dark ? 1 : 0;
      else if (i === 8) candidate[7 * size + 8] = dark ? 1 : 0;
      else candidate[(14 - i) * size + 8] = dark ? 1 : 0;
    }

    const score = scorePenalty(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      bestMask = m;
      bestMat = candidate;
    }
  }
  void bestMask;

  const matrix: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      row.push(bestMat[r * size + c] === 1);
    }
    matrix.push(row);
  }
  return matrix;
}

export function renderQrToPngDataUrl(text: string, pixelScale = 8, quietZone = 3): string {
  if (typeof document === 'undefined') return '';
  const matrix = generateQrMatrix(text);
  const n = matrix.length;
  const total = (n + quietZone * 2) * pixelScale;
  const canvas = document.createElement('canvas');
  canvas.width = total;
  canvas.height = total;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, total, total);
  ctx.fillStyle = '#050814';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(
          (c + quietZone) * pixelScale,
          (r + quietZone) * pixelScale,
          pixelScale,
          pixelScale,
        );
      }
    }
  }
  return canvas.toDataURL('image/png');
}
