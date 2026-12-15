import { expect, test, vi } from "vitest";
import { createFloorRandom, generationVersions } from "./generation";

const inputs = { expeditionSeed: 42, floorIndex: 2, ...generationVersions };

test.each([
  [0, 0, 0, [2462723854, 1020716019, 454327756, 1275600319]],
  [42, 2, 294605229, [2875561471, 4112711375, 3007528985, 809620932]],
  [0xffffffff, 0xffffffff, 3459073689, [583311498, 3139555255, 2009084174, 2523274344]],
] as const)("v1 replay for seed %i and floor %i", (expeditionSeed, floorIndex, floorSeed, words) => {
  const { metadata, random } = createFloorRandom({ ...generationVersions, expeditionSeed, floorIndex });
  expect(metadata).toEqual({ expeditionSeed, floorIndex, floorSeed, generatorVersion: 1, contentVersion: 1 });
  expect(Object.isFrozen(metadata)).toBe(true);
  expect(words.map(() => random() * 2 ** 32)).toEqual(words);
  const replay = createFloorRandom(metadata);
  expect(words.map(() => replay.random() * 2 ** 32)).toEqual(words);
});

test("floor order, unrelated draws and concurrent replays cannot advance another stream", ({ onTestFinished }) => {
  const globalRandom = vi.spyOn(Math, "random").mockReturnValue(0.25);
  onTestFinished(() => globalRandom.mockRestore());
  const first = createFloorRandom(inputs);
  const other = createFloorRandom({ ...inputs, floorIndex: 0 });
  const expected = [first.random(), first.random()];
  const otherExpected = [other.random(), other.random()];
  expect(expected).not.toEqual(otherExpected);
  const otherReplay = createFloorRandom(other.metadata);
  const replay = createFloorRandom(inputs);
  expect(otherReplay.random()).toBe(otherExpected[0]);
  expect(replay.random()).toBe(expected[0]);
  Math.random();
  for (let i = 0; i < 50; i++) first.random();
  expect(replay.random()).toBe(expected[1]);
  expect(otherReplay.random()).toBe(otherExpected[1]);
  expect(globalRandom).toHaveBeenCalledTimes(1);
});

test.each([-1, 0.5, NaN, Infinity, 2 ** 32])("rejects invalid unsigned integer %s", value => {
  expect(() => createFloorRandom({ ...inputs, expeditionSeed: value })).toThrow(/expeditionSeed/);
  expect(() => createFloorRandom({ ...inputs, floorIndex: value })).toThrow(/floorIndex/);
});

test.each(["generatorVersion", "contentVersion"])("rejects unsupported %s", field => {
  expect(() => createFloorRandom({ ...inputs, [field]: 2 })).toThrow(field);
});
