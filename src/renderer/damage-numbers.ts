import { Vector3, type Matrix } from "@babylonjs/core/Maths/math.vector";
import type { DamageEvent, Enemy } from "../game-core/enemies";

export function createDamageNumbers(layer: HTMLElement) {
  const labels: { enemy: Enemy; node: HTMLElement; age: number; rise: number }[] = [];

  function reset() {
    for (const label of labels) label.node.remove();
    labels.length = 0;
  }

  function update(hits: readonly DamageEvent[], seconds: number, alpha: number, transform: Matrix) {
    for (const { enemy, amount, critical } of hits) {
      const node = document.createElement("span");
      node.textContent = String(amount);
      if (critical) node.className = "critical";
      layer.append(node);
      labels.push({ enemy, node, age: 0, rise: 0 });
    }

    if (!labels.length) return;
    // Reserve the lowest line for the newest hit, including hits on the same frame.
    const nextLine = new Map<Enemy, number>();
    for (let i = labels.length - 1; i >= 0; i--) {
      const label = labels[i];
      const { enemy, node } = label;
      label.age += seconds;
      if (label.age >= .7) {
        node.remove();
        labels.splice(i, 1);
        continue;
      }
      const { position, previous, definition } = enemy;
      const t = enemy.state === "Dead" ? 1 : alpha;
      const head = new Vector3(
        previous.x + (position.x - previous.x) * t,
        (position.y ?? 0) + definition.height,
        previous.z + (position.z - previous.z) * t,
      );
      const clip = Vector3.TransformCoordinates(head, transform);
      label.rise = Math.max(label.rise + seconds * 42, nextLine.get(enemy) ?? 0);
      nextLine.set(enemy, label.rise + 23);
      node.style.left = (clip.x + 1) * 50 + "%";
      node.style.top = (1 - clip.y) * 50 + "%";
      node.style.transform = `translate(-50%, calc(-100% - ${label.rise + 8}px))`;
      node.style.opacity = String(Math.min(1, (.7 - label.age) / .22));
    }
  }
  return { update, reset };
}
