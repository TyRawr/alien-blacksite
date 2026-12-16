import type { createInventory, InventoryItem } from "./game-core/inventory";
import { icon } from "./item-art";

type Pack = ReturnType<typeof createInventory>;
const label = (key: string) => key.replace(/[A-Z]/g, c => " " + c.toLowerCase());
const tier = (item: InventoryItem) => "instanceId" in item ? item.rarity ?? "common" : "common";

export function packGrid(pack: Pack, isNew?: (item: InventoryItem) => boolean) {
  return `<div class="pack-grid" style="--cols:${pack.width};--rows:${pack.height}">${pack.slots.map(({ x, y, width, height, item }) =>
        `<button data-loc="${x},${y}" aria-label="${label(item.definition)}" class="${tier(item)}"
          style="grid-area:${y+1}/${x+1}/span ${height}/span ${width}">
          ${icon(item.definition)}${width > 1 ? "<strong>" + label(item.definition) + "</strong>" : ""}
          ${"quantity" in item ? "<em>×" + item.quantity + "</em>" : ""}
          ${isNew?.(item) ? "<i></i>" : ""}</button>`).join("")}<div class="preview" hidden></div></div>`;
}

export function showPlacement(ghost: HTMLElement, { width: cols, height: rows }: Pack,
  { x, y, width, height, valid }: { x: number; y: number; width: number; height: number; valid: boolean }) {
    ghost.hidden = false;
    ghost.classList.toggle("invalid", !valid);
    Object.assign(ghost.style, { left: x * 100 / cols + "%", top: y * 100 / rows + "%",
      width: width * 100 / cols + "%", height: height * 100 / rows + "%" });
}
