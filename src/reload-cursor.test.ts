import { expect, test } from "vitest";
import { reloadCursor } from "./reload-cursor";

test.for([21, 29, 39])("reload dot orbits around the %i px reticle hot spot", size => {
  const center = Math.floor(size / 2);
  const first = reloadCursor(size, 0);
  const svg = decodeURIComponent(first);
  expect(svg.match(/<circle /g)).toHaveLength(2);
  expect(svg).toContain('stroke-opacity=".45"');
  expect(svg).toContain('stroke="#8bdeff"');
  expect(svg).toContain('fill="#8bdeff" stroke="#07121c"');
  expect(decodeURIComponent(reloadCursor(size, .125))).toContain("rotate(90 16 16)");
  expect(first).toContain(`) ${center} ${center}, progress`);
  expect(reloadCursor(size, .25)).not.toBe(first);
  expect(reloadCursor(size, .5)).toBe(first);
});
