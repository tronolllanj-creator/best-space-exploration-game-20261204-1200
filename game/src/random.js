export function mulberry32(seed) {
  let t = seed >>> 0;
  return function() {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seed) {
  const gen = mulberry32(seed);
  return {
    next() {
      return gen();
    },
    range(min, max) {
      return min + gen() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + gen() * (max - min + 1));
    },
    pick(arr) {
      if (!arr || arr.length === 0) return undefined;
      return arr[Math.floor(gen() * arr.length)];
    }
  };
}
