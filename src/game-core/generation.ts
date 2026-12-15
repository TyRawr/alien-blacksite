export const generationVersions = Object.freeze({ generatorVersion: 1, contentVersion: 1 });

interface FloorInputs {
  expeditionSeed: number;
  floorIndex: number;
  generatorVersion: number;
  contentVersion: number;
}

const uint32Size = 2 ** 32;

function checkUint32(name: string, value: number) {
  if (!Number.isInteger(value) || value < 0 || value >= uint32Size) {
    throw new RangeError(`${name} must be an unsigned 32-bit integer`);
  }
}

// MurmurHash3 fmix32. Math.imul keeps the low 32 bits of each product.
function mix(value: number) {
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return (value ^ (value >>> 16)) >>> 0;
}

export function createFloorRandom(inputs: FloorInputs) {
  const { expeditionSeed, floorIndex, generatorVersion, contentVersion } = inputs;
  checkUint32("expeditionSeed", expeditionSeed);
  checkUint32("floorIndex", floorIndex);
  if (generatorVersion !== generationVersions.generatorVersion) {
    throw new RangeError(`Unsupported generatorVersion: ${generatorVersion}`);
  }
  if (contentVersion !== generationVersions.contentVersion) {
    throw new RangeError(`Unsupported contentVersion: ${contentVersion}`);
  }

  // Derive directly from the index so no earlier floor needs to run.
  const floorSeed = mix(expeditionSeed ^ mix(floorIndex));
  const metadata = Object.freeze({ expeditionSeed, floorIndex, generatorVersion, contentVersion, floorSeed });
  let state = floorSeed;
  function random() {
    state = (state + 0x9e3779b9) >>> 0;
    return mix(state) / uint32Size;
  }
  return { metadata, random };
}

export function shuffled<T>(items: T[], random: () => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
