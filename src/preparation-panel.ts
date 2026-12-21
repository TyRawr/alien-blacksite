import { packGrid, showPlacement } from "./pack-grid";
import { isPack, type Container } from "./game-core/preparation";
import { sockets, definition, backpackSizes, type Cell } from "./game-core/backpack";
import { bonuses } from "./game-core/equipment-stats";
import type { InventoryItem } from "./game-core/inventory";
import type { Market } from "./game-core/market";
import { icon } from "./item-art";
import { balances } from "./resource-display";
import { characterSummary, weaponSummary } from "./stat-display";

const label = (name: string) => name.replace(/[A-Z]/g, c => " " + c.toLowerCase());

function details(item: InventoryItem) {
  const name = label(item.definition);
  if ("quantity" in item) return `${icon(item.definition)}<strong>${name} ×${item.quantity}</strong>`;
  if (isPack(item)) {
    const { width, height } = backpackSizes[item.definition];
    return `${icon(item.definition)}<strong>${name} · ${width}×${height} · ${width * height} cells</strong>`;
  }
  const attrs = Object.entries(bonuses(item)).map(([k, v]) =>
    `+${v} ${label(k)}${k === "accuracy" ? " (inactive)" : ""}`).join(" · ");
  const mods = Object.values(item.attachments ?? {}).map(mod => label(mod!.definition)).join(" · ");
  return `${icon(item.definition)}<div><strong>${name}${item.upgradeLevel ? " · Lv " + item.upgradeLevel : ""}</strong>
    <small>${item.rarity} · ${item.instanceId}</small>${[attrs, mods].filter(Boolean).join(" · ")}</div>`;
}

type Selection = Cell & { container?: Container };

export function preparationRows({ bag, preparation: prep, funds }: Market, selection?: Selection) {
  const loadout = sockets.map(([name], index) => {
    const item = bag.equipped.get(index);
    const active = index === prep.selected;
    return `<li tabindex="-1" data-index="${index}" ${item ? "data-equipped" : ""} class="${item?.rarity ?? ""}${active ? " selected" : ""}">
      <small>${name}</small>${item ? `${icon(item.definition)}<strong title="${item.rarity} · ${item.instanceId}">${label(item.definition)}</strong>
      <nav>${index < 4 ? `<button data-act="select" aria-pressed="${active}">${active ? "Starting" : "Start"}</button>` : ""}
      <button data-act="unequip">Pack</button><button data-act="store">Stash</button></nav>` : "Empty"}</li>`;
  }).join("");
  function grid(id: Container) {
    const pack = id === "pack" ? bag.pack : prep.stash;
    const used = pack.slots.reduce((n, s) => n + s.width * s.height, 0);
    const heading = id === "pack" ? "Backpack · " + label(bag.worn.definition) : "Stash";
    return `<section data-container="${id}">
      <h3 ${id === "pack" ? "data-pack-slot" : ""}>${id === "pack" ? icon(bag.worn.definition) : ""}
        ${heading} · ${used}/${pack.width * pack.height}<span>${pack.width} × ${pack.height}</span></h3>
      ${packGrid(pack)}</section>`;
  }
  function inspection() {
    if (!selection) return `<div><strong>Character</strong> · ${characterSummary(bag.equipped)}
      <br>Secured · ${balances(funds)}</div>`;
    const from = selection.container ?? "pack";
    const pack = from === "pack" ? bag.pack : prep.stash;
    const slot = pack.slots.find(s => s.x === selection.x && s.y === selection.y);
    if (!slot) return "";
    const { item, width, height } = slot;
    return `${details(item)}${"instanceId" in item && ["shotgun", "grenadeLauncher", "flamethrower"].includes(item.definition) ? weaponSummary(bag.equipped, item) : ""}<nav>
      ${isPack(item) ? '<button data-act="wear">Equip backpack</button>' :
        bag.compatible(item).map(i =>
          `<button data-act="equip" data-slot="${i}">${bag.equipped.has(i) ? "Swap" : "Equip"} · ${sockets[i][0]}</button>`).join("") +
          `<button data-act="${from}">${from === "pack" ? "Stash" : "Pack"}</button>`}
      ${width !== height ? '<button data-act="rotate">Rotate · R</button>' : ""}
      <button data-act="clear" aria-label="Close inspection">×</button></nav>`;
  }
  return `<div class="summary">${inspection()}
    ${prep.overflow.length ? `<button data-act="claim">Claim secured loot · ${prep.overflow.length} waiting</button>` : ""}</div>
    <div class="kit"><h3>Loadout</h3><ul>${loadout}</ul>${grid("pack")}</div>${grid("stash")}`;
}

export function bindPreparation(root: HTMLDialogElement, market: Market, report: HTMLDialogElement) {
  const { bag, preparation: prep } = market;
  const main = root.querySelector("main")!;
  let selected: Selection | undefined;
  let drag: ReturnType<typeof beginPreparationDrag>;
  let scrollFrame = 0;
  function stopScroll() {
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
  }
  function edgeScroll(e: PointerEvent) {
    stopScroll();
    if (!drag || !root.open || root.scrollHeight <= root.clientHeight) return;
    const bounds = root.getBoundingClientRect();
    const edge = root.querySelector("output")!.getBoundingClientRect().bottom;
    const step = e.clientY < Math.max(edge, bounds.top + 40) ? -10 :
      e.clientY > bounds.bottom - 40 ? 10 : 0;
    if (!step) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      if (!drag || !root.open) return;
      const before = root.scrollTop;
      root.scrollTop += step;
      if (before === root.scrollTop) return;
      drag.move(e);
      edgeScroll(e);
    });
  }
  function render(message = "", cell?: Selection) {
    stopScroll();
    drag = undefined;
    selected = cell;
    main.innerHTML = preparationRows(market, selected);
    if (selected) {
      const button = main.querySelector<HTMLButtonElement>(`[data-container="${selected.container ?? "pack"}"] [data-loc="${selected.x},${selected.y}"]`);
      button?.classList.add("chosen");
      button?.focus({ preventScroll: true });
    }
    root.querySelector("output")!.value = message || (prep.selected < 0 ? "No weapon equipped · deploying unarmed" :
      "Drag between containers and Loadout · R to rotate · Select for actions · Stash stays at base");
  }
  function rotate() {
    if (!selected) return;
    const { x, y } = selected;
    const pack = selected.container === "stash" ? prep.stash : bag.pack;
    render(pack.move(x, y, x, y, true) ? "Rotated" : "Rotation blocked", selected);
  }
  root.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.code === "Escape" && drag) {
      e.preventDefault();
      render("Placement cancelled");
    } else if (e.code === "KeyR" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (drag) drag.rotate();
      else rotate();
    }
  });
  main.addEventListener("pointerdown", e => {
    if (!drag && e.button === 0) drag = beginPreparationDrag(root, market, e);
  });
  main.addEventListener("pointermove", e => {
    if (drag?.pointerId !== e.pointerId) return;
    drag.move(e);
    if (drag.active) edgeScroll(e);
  });
  main.addEventListener("pointerup", e => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    stopScroll();
    const result = drag.finish(e);
    drag = undefined;
    if (result) render(result.message, result.cell);
  });
  main.addEventListener("pointercancel", () => { if (drag) render("Placement cancelled"); });
  root.addEventListener("cancel", e => { if (!report.open) e.preventDefault(); });
  main.addEventListener("click", e => {
    const loc = (e.target as Element).closest<HTMLElement>("[data-loc]")?.dataset.loc;
    if (loc) {
      const [x, y] = loc.split(",").map(Number);
      const container = (e.target as Element).closest("[data-container=stash]") ? "stash" : "pack";
      return render("", { x, y, container });
    }
    const button = (e.target as Element).closest<HTMLButtonElement>("[data-act]");
    if (!button) return;
    const index = button.closest("li")?.dataset.index;
    const { act, slot } = button.dataset;
    if (act === "claim") return render(prep.claim());
    if (act === "clear") return render();
    if (selected) {
      const cell = { x: selected.x, y: selected.y };
      if (act === "pack" || act === "stash") return render(prep.transfer(act, cell));
      if (act === "wear") return render(prep.equipPack(cell));
      if (act === "rotate") return rotate();
      if (act === "equip") return render(bag.equipFrom(selected.container === "stash" ? prep.stash : bag.pack, cell, Number(slot)));
    }
    if (act === "unequip") render(bag.unequip(Number(index)));
    if (act === "store") render(prep.storeEquipped(Number(index)));
    if (act === "select") render(prep.select(Number(index)));
  });
  return () => {
    render();
    if (!root.open) root.showModal();
  };
}

export function beginPreparationDrag(root: HTMLDialogElement, { bag, preparation: prep }: Market, start: PointerEvent) {
  const target = start.target as Element;
  if (target.closest("[data-act]")) return;
  const source = target.closest<HTMLElement>("[data-loc], [data-equipped]");
  if (!source) return;
  const [x, y] = (source.dataset.loc ?? "").split(",").map(Number);
  const from = source.closest("[data-container=stash]") ? "stash" : "pack";
  const packs = { pack: bag.pack, stash: prep.stash };
  const slot = packs[from].slots.find(s => s.x === x && s.y === y);
  const index = Number(source.dataset.index);
  const item = slot?.item ?? bag.equipped.get(index);
  if (!item) return;
  const size = slot ?? definition(item);
  const grids = {
    pack: root.querySelector<HTMLElement>("[data-container=pack] .pack-grid")!,
    stash: root.querySelector<HTMLElement>("[data-container=stash] .pack-grid")!,
  };
  const output = root.querySelector("output")!;
  function point(e: PointerEvent, container: Container) {
    const rect = grids[container].getBoundingClientRect();
    const pack = packs[container];
    return { col: (e.clientX - rect.left) * pack.width / rect.width, row: (e.clientY - rect.top) * pack.height / rect.height };
  }
  const grab = point(start, from);
  let dx = Math.floor(grab.col) - x, dy = Math.floor(grab.row) - y;
  let rotated = false, active = false, last = start;
  source.focus({ preventScroll: true });
  source.setPointerCapture(start.pointerId);
  const folded = isPack(item);
  const choices = slot && !folded ? bag.compatible(item) : [];
  const packSlot = root.querySelector<HTMLElement>("[data-pack-slot]")!;
  function preview(e: PointerEvent) {
    const under = root.ownerDocument.elementFromPoint(e.clientX, e.clientY);
    const over = under?.closest<HTMLElement>("[data-index]");
    for (const grid of Object.values(grids)) grid.querySelector<HTMLElement>(".preview")!.hidden = true;
    if (folded) {
      const wear = !!under?.closest("[data-pack-slot]");
      packSlot.classList.toggle("drop-target", wear);
      if (wear) {
        output.value = "Release to change backpack";
        return { wear, valid: true };
      }
    }
    for (const row of root.querySelectorAll<HTMLElement>("[data-index]")) {
      const i = Number(row.dataset.index);
      if (choices.includes(i)) row.dataset.drop = bag.equipped.has(i) ? "occupied" : "available";
      else if (over === row) row.dataset.drop = "incompatible";
      else delete row.dataset.drop;
      row.classList.toggle("drop-target", over === row);
    }
    if (over && slot) {
      const equip = Number(over.dataset.index);
      const valid = choices.includes(equip);
      output.value = !valid ? "Incompatible slot" : (bag.equipped.has(equip) ? "Swap · " : "Equip · ") + sockets[equip][0];
      return { equip, valid };
    }
    const to: Container = under?.closest("[data-container=stash]") ? "stash" : "pack";
    if (!under?.closest(".pack-grid")) {
      output.value = folded ? "Drop on the backpack heading to equip" : "Release to cancel";
      return;
    }
    const pack = packs[to];
    const { width: cols, height: rows } = pack;
    const ghost = grids[to].querySelector<HTMLElement>(".preview")!;
    const { col, row } = point(e, to);
    if (col < 0 || row < 0 || col >= cols || row >= rows || (folded && to === "pack")) {
      output.value = folded ? "Drop on the backpack heading to equip" : "Release to cancel";
      return;
    }
    const width = rotated ? size.height : size.width;
    const height = rotated ? size.width : size.height;
    const cell = {
      x: slot ? Math.floor(col) - dx : Math.max(0, Math.min(cols - width, Math.round(col - width / 2))),
      y: slot ? Math.floor(row) - dy : Math.max(0, Math.min(rows - height, Math.round(row - height / 2))),
    };
    const rotate = slot ? width !== (folded ? 2 : definition(item!).width) : rotated;
    const valid = slot && from === to ? pack.canMove(x, y, cell.x, cell.y, rotated)
      : pack.canPlace(item!, { ...cell, rotate });
    showPlacement(ghost, pack, { ...cell, width, height, valid });
    output.value = valid ? "Release to place · R to rotate" : "Blocked · release to cancel";
    return { cell, valid, to, rotate };
  }
  return {
    pointerId: start.pointerId,
    get active() { return active; },
    move(e: PointerEvent) {
      last = e;
      if (Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 4) active = true;
      if (active) preview(e);
    },
    rotate() {
      active = true;
      rotated = !rotated;
      [dx, dy] = [dy, dx];
      preview(last);
    },
    finish(e: PointerEvent): { message: string; cell?: Selection } | undefined {
      if (!active) return;
      const drop = preview(e);
      if (!drop?.valid) return { message: "Placement cancelled" };
      if (drop.wear) return { message: prep.equipPack({ x, y }) };
      if (drop.equip !== undefined) return { message: bag.equipFrom(packs[from], { x, y }, drop.equip) };
      const { cell, to, rotate } = drop;
      const destination = { ...cell, rotate };
      let error = "";
      if (!slot) error = to === "pack" ? bag.unequip(index, destination) : prep.storeEquipped(index, destination);
      else if (to !== from) error = prep.transfer(from, { x, y }, destination);
      else if (!packs[to].move(x, y, cell.x, cell.y, rotated)) error = "Placement blocked";
      if (error) return { message: error };
      return { message: "", cell: { ...cell, container: to } };
    },
  };
}
