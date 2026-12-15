import { onTestFinished } from "vitest";
import { testRoom, type Block, type Room } from "../game-core/room";
import { createMovement } from "./movement";

// Publish the static colliders for tests that call movement queries directly.
export function testMovement(room: Room = { ...testRoom, obstacles: [] }) {
  const motion = createMovement([room]);
  onTestFinished(motion.dispose);
  motion.step();
  return motion;
}

export function testCover(obstacles: readonly Block[]) {
  return testMovement({ ...testRoom, obstacles }).castCover;
}
