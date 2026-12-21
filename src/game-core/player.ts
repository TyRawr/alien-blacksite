import { createDash } from "./energy";
import { tickSeconds, ticksPerSecond } from "./time";
import type { ActorPosition, Point } from "./room";

export const playerHeight = 1.8;
export const jumpConfig = { gravity: 9.81, launchSpeed: 5, cost: 10 };

export const vaultConfig = {
  maxHeight: 1.2, maxWidth: 1, reach: 0.5, duration: 0.45, cost: 15,
};

export const baseHealth = 100;

export interface Player {
  armor: number;
  invulnerable: boolean;
  grounded: boolean;
  lastGroundedY: number;
  verticalSpeed: number;
  maxHealth: number;
  health: number;
  position: ActorPosition;
  aim: Point;
  shotOrigin?: Required<ActorPosition>;
  shotTarget?: Required<ActorPosition>;
  speed: number;
  radius: number;
}

export interface Movement {
  right: number;
  up: number;
}

export function createPlayer(spawn: Point, speed = 5, radius = 0.45): Player {
  const maxHealth = baseHealth;
  return {
    position: { ...spawn }, speed, radius, aim: { x: -Math.SQRT1_2, z: Math.SQRT1_2 },
    grounded: true, lastGroundedY: 0, verticalSpeed: 0,
    invulnerable: false, armor: 0, maxHealth, health: maxHealth,
  };
}

export function damagePlayer(player: Player, amount: number) {
  if (player.invulnerable || player.health <= 0 || !(amount > 0)) return;
  const damage = Math.min(amount, Math.max(1, amount - player.armor));
  player.health = Math.max(0, Math.min(player.maxHealth, player.health - damage));
}

function direction({ right, up }: Movement) {
  const length = Math.hypot(right, up);
  if (!length) return;
  // At the fixed camera yaw, screen right is (+X,+Z) and up is (-X,+Z).
  const scale = 1 / (length * Math.SQRT2);
  return { x: (right - up) * scale, z: (right + up) * scale };
}

interface PlayerMotion {
  step(): void;
  planVault(start: ActorPosition, direction: Point, radius: number): readonly ActorPosition[] | undefined;
  moveVertical(position: ActorPosition, radius: number, dy: number, grounded: boolean): { grounded: boolean; ceiling: boolean };
  movePlayer(position: ActorPosition, delta: Point, radius: number, grounded: boolean): void;
}

export function movePlayer(
  player: Player,
  input: Movement,
  seconds: number,
  resolve: PlayerMotion["movePlayer"],
) {
  const forward = direction(input);
  if (!forward || player.health <= 0) return;
  const scale = player.speed * seconds;
  const delta = { x: forward.x * scale, z: forward.z * scale };
  resolve(player.position, delta, player.radius, player.grounded);
}

export function createSimulation(player: Player, motion: PlayerMotion) {
  const previous = { ...player.position };
  let remainder = 0;
  let vault: readonly ActorPosition[] | undefined;
  let vaultTick = 0;
  const dash = createDash();
  return {
    previous, dash,
    cancelDash() {
      dash.cancel();
      player.invulnerable = false;
    },
    advance(seconds: number, input: Movement, onStep?: (seconds: number, startedDash: boolean) => void,
      consumeJump?: () => boolean) {
      remainder += seconds * ticksPerSecond;
      while (player.health > 0 && remainder + 1e-10 >= 1) {
        Object.assign(previous, player.position);
        motion.step();
        if (consumeJump?.() && player.grounded) {
          const forward = direction(input);
          const path = forward && motion.planVault(player.position, forward, player.radius);
          if (dash.spend(path ? vaultConfig.cost : jumpConfig.cost)) {
            player.grounded = false;
            if (path) {
              vault = path;
              vaultTick = 0;
            } else player.verticalSpeed = jumpConfig.launchSpeed;
          }
        }
        const burst = dash.beginTick(vault ? undefined : direction(input) ?? player.aim);
        if (vault) {
          Object.assign(player.position, vault[vaultTick++]);
          if (vaultTick === vault.length) {
            player.grounded = true;
            vault = undefined;
          }
        } else {
          if (burst) motion.movePlayer(player.position, burst, player.radius, player.grounded);
          else movePlayer(player, input, tickSeconds, motion.movePlayer);
          player.verticalSpeed -= jumpConfig.gravity * tickSeconds;
          const contact = motion.moveVertical(player.position, player.radius,
            player.verticalSpeed * tickSeconds, player.grounded);
          player.grounded = contact.grounded;
          if (contact.grounded || contact.ceiling) player.verticalSpeed = 0;
        }
        if (player.grounded) player.lastGroundedY = player.position.y ?? 0;
        const moved = Math.hypot(player.position.x - previous.x, player.position.z - previous.z) > 1e-10;
        const startedDash = dash.finishTick(moved);
        // Combat resolves after movement, including the final dash step.
        player.invulnerable = !!burst && moved;
        onStep?.(tickSeconds, startedDash);
        player.invulnerable = dash.energy.active;
        remainder -= 1;
      }
      return player.health === 0 ? 1 : Math.max(0, remainder);
    },
  };
}

export function aimAt(player: Player, target?: Point, origin = player.position) {
  if (!target || player.health <= 0) return;
  const x = target.x - origin.x;
  const z = target.z - origin.z;
  const distance = Math.hypot(x, z);
  if (!Number.isFinite(distance) || distance < 0.01) return;
  player.aim.x = x / distance;
  player.aim.z = z / distance;
}
