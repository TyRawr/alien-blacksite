import { packGrid, showPlacement } from "./pack-grid";
import { balances } from "./resource-display";
import type { ResourceState } from "./game-core/resources";
import { bonuses } from "./game-core/equipment-stats";
import { characterSummary, weaponSummary } from "./stat-display";
import { beginCustomizationDrag, customization } from "./customization";
import { attachmentSlots, attachmentStatus, definition, sockets, type createBackpack, type Cell, type Location } from "./game-core/backpack";
import type { InventoryItem } from "./game-core/inventory";
import { icon } from "./item-art";

const label = (key: string) => key.replace(/[A-Z]/g, c => " " + c.toLowerCase());
const tier = (item: InventoryItem) => "instanceId" in item ? item.rarity ?? "common" : "common";
const id = (item: InventoryItem) => "instanceId" in item ? item.instanceId : item.definition;

export function createBackpackPanel(resume: () => void, bag: ReturnType<typeof createBackpack>,
  dropItem: (location: Location) => string, getResources: () => ResourceState) {
  const root = document.querySelector<HTMLDialogElement>("#backpack")!;
  const get = (s: string) => root.querySelector<HTMLElement>(s)!;
  const listeners = new AbortController();
  let selected: Location | undefined;
  let hover: Location | undefined;
  let comparing = false;
  let paused = false;
  let customizing: Location | undefined;
  let modDrag: ReturnType<typeof beginCustomizationDrag>;
  const seen = new Set<string>();
  let drag: { from: Location; item: InventoryItem; width: number; height: number;
    dx: number; dy: number; rotate: boolean; start: PointerEvent; active: boolean } | undefined;

  function slotAt(cell: Cell) {
    return bag.pack.slots.find(s => s.x === cell.x && s.y === cell.y);
  }
  function itemAt(loc?: Location) {
    return loc === undefined ? undefined : typeof loc === "number" ? bag.equipped.get(loc) : slotAt(loc)?.item;
  }
  function locate(el: Element): Location | undefined {
    const key = el.closest<HTMLElement>("[data-loc]")?.dataset.loc;
    if (!key) return;
    const [x, y] = key.split(",").map(Number);
    return y === undefined ? x : { x, y };
  }
  function draw(message = "") {
    root.removeAttribute("data-dropping");
    modDrag = undefined;
    hover = drag = undefined;
    if (paused) {
      root.innerHTML = '<header><h2>Expedition paused</h2><button data-settings aria-haspopup="dialog">Settings</button><button data-action="close" autofocus>Resume · Esc</button></header>';
      return;
    }
    if (customizing !== undefined) {
      root.innerHTML = customization(bag, customizing, message);
      return;
    }
    const { pack, equipped } = bag;
    const resources = getResources();
    const used = pack.slots.reduce((n, s) => n + s.width * s.height, 0);
    root.innerHTML = `
      <header><div><small>BLACKSITE &nbsp; / &nbsp; EXPEDITION PAUSED</small><h2>Inventory</h2></div>
      <button data-action="close">Resume &nbsp; [Tab]</button></header>
      <main>
      <section><h3>Equipment <span>${equipped.size} / 10</span></h3>
      <div class="sockets">${sockets.map(([name], i) => {
        const item = equipped.get(i);
        return `<div class="socket-row"><button data-loc="${i}" class="${item ? tier(item) : ""}">
          ${item ? icon(item.definition) : "<b>+</b>"}<div>${name}${item ? "<strong>" + label(item.definition) + "</strong>" : ""}</div></button>
          ${item && attachmentSlots(item).length ? `<button class="customize" data-action="customize" data-index="${i}">Customize</button>` : ""}</div>`;
      }).join("")}</div></section>
      <section><h3>${label(bag.worn.definition)} <span>${used} / ${pack.width * pack.height}</span><button data-action="sort">Sort ↓</button></h3>
      ${packGrid(pack, item => !seen.has(id(item)))}
      <output aria-live="polite">${message || (used === pack.width * pack.height ? "Backpack full" : "")}</output>
      <p>Drag to move, equip or unequip · R rotate · Right click for actions<br>Double click or Shift-click to transfer · Shift-hover to compare</p></section>
      <section class="inspection"><h3>Inspection</h3>
        <article aria-label="Item details" tabindex="0"></article><div class="item-actions"></div></section></main>
      <footer>${characterSummary(equipped)}<br>
        Pending · ${balances(resources.pending)}<br>Secured · ${balances(resources.secured)}</footer>
      <div class="actions" hidden></div>`;
    inspect();
  }
  function inspect() {
    if (paused || customizing !== undefined) return;
    const loc = hover ?? selected;
    const item = itemAt(loc);
    const article = get("article");
    const key = item ? id(item) : "";
    if (article.dataset.item !== key) article.scrollTop = 0;
    article.dataset.item = key;
    get(".item-actions").innerHTML = item && selected !== undefined && loc === selected
      ? actions(selected, item) : "";
    for (const el of root.querySelectorAll<HTMLElement>("[data-loc]")) {
      el.classList.toggle("chosen", selected !== undefined && el.dataset.loc ===
        (typeof selected === "number" ? String(selected) : selected.x + "," + selected.y));
    }
    if (!item) {
      article.innerHTML = "<p>Hover to inspect an item.<br>Click to keep its details here.</p>";
      return;
    }
    const def = definition(item);
    const gear = "instanceId" in item ? item : undefined;
    const attrs = bonuses(gear);
    const against = comparing && typeof loc !== "number"
      ? bag.compatible(item).map(i => bag.equipped.get(i)).filter(g => !!g) : [];
    article.innerHTML = `<div class="art ${tier(item)}">${icon(item.definition)}</div>
      <small class="${tier(item)}">${tier(item)} · ${label(def.kind === "equipment" ? def.category : def.kind)}</small>
      <h2>${label(item.definition)}${gear?.upgradeLevel ? " · Lv " + gear.upgradeLevel : ""}</h2>
      <p>${def.width} × ${def.height} cells · ${"quantity" in item ? "Stack ×" + item.quantity : item.instanceId}</p>
      ${gear ? weaponSummary(bag.equipped, gear) : ""}
      ${Object.entries(attrs).map(([k,v]) => `<div class="stat">${label(k)}${k === "accuracy" ? " (inactive)" : ""} <b>+${v}</b></div>`).join("")}
      ${gear?.effect ? "<p class='legendary'>" + label(gear.effect) + " (inactive)</p>" : ""}
      ${attachmentSlots(item).map(slot => `<div class="stat">${slot} slot <b>${label(gear?.attachments?.[slot]?.definition ?? "Empty")}</b></div>`).join("")}
      ${"slot" in def ? `<p>${def.slot} slot · Drag onto a weapon or choose Customize.</p>` : ""}
      ${against.map(other => {
        const base = bonuses(other);
        return `<p>Change vs ${label(other.definition)} · ${other.instanceId}</p>` +
          [...new Set([...Object.keys(attrs), ...Object.keys(base)])].map(k => {
            const diff = (attrs[k] ?? 0) - (base[k] ?? 0);
            return `<div class="stat">${label(k)}${k === "accuracy" ? " (inactive)" : ""}<b class="${diff < 0 ? "loss" : ""}">${diff > 0 ? "+" : ""}${diff}</b></div>`;
          }).join("");
      }).join("")}`;
  }
  function actions(loc: Location, item: InventoryItem) {
    const drop = '<button data-action="drop" title="Leave on this floor for later pickup">Drop</button>';
    if (typeof loc === "number") return (attachmentSlots(item).length ?
      `<button data-action="customize" data-index="${loc}">Customize</button>` : "") +
      '<button data-action="transfer">Unequip</button>' + drop;
    return (attachmentSlots(item).length ? '<button data-action="customize">Customize</button>' : "") +
      bag.compatible(item).map(i =>
      `<button data-action="transfer" data-index="${i}">Equip · ${sockets[i][0]}</button>`).join("") +
      '<button data-action="rotate">Rotate</button>' + drop +
      '<button data-action="discard" title="Permanently delete">Discard</button>';
  }
  function close() {
    modDrag = undefined;
    drag = selected = hover = undefined;
    comparing = false;
    customizing = undefined;
    root.close();
    resume();
  }
  function act(action: string, target?: number) {
    if (action === "close") return close();
    if (action === "customize" || action === "back") {
      customizing = action === "back" ? undefined : target ?? selected;
      selected = undefined;
      return draw();
    }
    let message = "";
    const loc = selected;
    if (action === "sort") {
      if (!bag.pack.sort()) message = "Cannot compact · layout unchanged";
    } else if (loc !== undefined) {
      if (action === "drop") message = dropItem(loc);
      else if (action === "transfer") message = bag.transfer(loc, target);
      else if (typeof loc !== "number") {
        if (action === "rotate") {
          if (!bag.pack.move(loc.x, loc.y, loc.x, loc.y, true)) message = "Rotation blocked";
        } else if (action === "discard") {
          const item = itemAt(loc)!;
          if ("instanceId" in item && item.attachments && Object.keys(item.attachments).length)
            return draw("Remove installed attachments before discarding");
          if (window.confirm("Discard " + label(item.definition) + ("quantity" in item ? " ×" + item.quantity : "") + "?"))
            bag.pack.remove(loc.x, loc.y, "quantity" in item ? item.quantity : 1);
        }
      }
    }
    if (action !== "rotate") selected = undefined;
    draw(message);
  }
  function attachmentPreview(e: PointerEvent, item: InventoryItem, col: number, row: number) {
    if (!("instanceId" in item)) return;
    const def = definition(item);
    if (!("slot" in def)) return;
    // Pointer capture keeps e.target on the source. Hit-test the actual socket or grid cell.
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const socket = under?.closest(".socket-row");
    const slots = bag.pack.slots;
    const cell = under?.closest(".pack-grid") && slots.find(s =>
      col >= s.x && col < s.x + s.width && row >= s.y && row < s.y + s.height);
    let target: Location | undefined;
    for (const el of root.querySelectorAll<HTMLElement>("[data-loc]")) {
      const loc = locate(el)!;
      const host = typeof loc === "number" ? bag.equipped.get(loc)
        : slots.find(s => s.x === loc.x && s.y === loc.y)?.item;
      if (!host || !("instanceId" in host)) continue;
      const data = definition(host);
      if (data.kind !== "equipment" || !["largeWeapon", "sidearm", "melee"].includes(data.category)) continue;
      const over = typeof loc === "number" ? !!socket?.contains(el) : cell?.x === loc.x && cell.y === loc.y;
      el.dataset.drop = attachmentStatus(host, def.slot);
      el.classList.toggle("drop-target", over);
      if (over) target = loc;
    }
    if (target === undefined) return;
    const status = attachmentStatus(bag.hostAt(target)!, def.slot);
    get(".preview").hidden = true;
    get("output").textContent = status === "available" ? "Release to install " + label(item.definition)
      : status === "occupied" ? "Slot occupied · remove the attachment first" : "Incompatible attachment";
    return { target, slot: def.slot, instanceId: item.instanceId };
  }

  function equipPreview(e: PointerEvent, item: InventoryItem) {
    const choices = bag.compatible(item);
    if (!choices.length) return;
    const row = document.elementFromPoint(e.clientX, e.clientY)?.closest(".socket-row");
    let target: number | undefined;
    for (const el of root.querySelectorAll<HTMLElement>(".sockets [data-loc]")) {
      const index = Number(el.dataset.loc);
      const over = !!row?.contains(el);
      if (choices.includes(index)) el.dataset.drop = bag.equipped.has(index) ? "occupied" : "available";
      else if (over) el.dataset.drop = "incompatible";
      else delete el.dataset.drop;
      el.classList.toggle("drop-target", over);
      if (over) target = index;
    }
    if (target === undefined) return;
    get(".preview").hidden = true;
    const name = sockets[target][0];
    get("output").textContent = !choices.includes(target) ? "Incompatible slot"
      : bag.equipped.has(target) ? "Release to swap with " + name : "Release to equip in " + name;
    return target;
  }

  function preview(e: PointerEvent) {
    if (!drag) return;
    const bounds = root.getBoundingClientRect();
    const outside = e.clientX < bounds.left || e.clientX >= bounds.right ||
      e.clientY < bounds.top || e.clientY >= bounds.bottom;
    root.toggleAttribute("data-dropping", outside);
    if (outside) {
      get(".preview").hidden = true;
      get("output").textContent = "Release to drop on this floor · Esc to cancel";
      return { ground: true };
    }
    const grid = get(".pack-grid").getBoundingClientRect();
    const { from, item, rotate } = drag;
    const { width: cols, height: rows } = bag.pack;
    const col = (e.clientX - grid.left) * cols / grid.width;
    const row = (e.clientY - grid.top) * rows / grid.height;
    const width = rotate ? drag.height : drag.width;
    const height = rotate ? drag.width : drag.height;
    const ghost = get(".preview");
    let x: number, y: number, valid: boolean;
    if (typeof from === "number") {
      // Rail buttons have no grid anchor. Center the footprint and keep it inside the edges.
      if (col < 0 || row < 0 || col >= cols || row >= rows) {
        ghost.hidden = true;
        get("output").textContent = "Drag into the backpack · R to rotate";
        return { valid: false, x: -1, y: -1 };
      }
      x = Math.max(0, Math.min(cols - width, Math.round(col - width / 2)));
      y = Math.max(0, Math.min(rows - height, Math.round(row - height / 2)));
      valid = !!bag.pack.equipmentSpot(item, { x, y, rotate });
    } else {
      const equip = equipPreview(e, item);
      if (equip !== undefined) return { equip };
      const attachment = attachmentPreview(e, item, Math.floor(col), Math.floor(row));
      if (attachment) return { attachment };
      x = Math.floor(col) - drag.dx;
      y = Math.floor(row) - drag.dy;
      valid = bag.pack.canMove(from.x, from.y, x, y, rotate);
    }
    showPlacement(ghost, bag.pack, { x, y, width, height, valid });
    get("output").textContent = valid ? "Release to place" : "Blocked · release to cancel";
    return { x, y, valid };
  }
  let lastPointer: PointerEvent;
  root.onpointerdown = e => {
    if (paused || modDrag || drag || e.button !== 0) return;
    if (customizing !== undefined) {
      modDrag = beginCustomizationDrag(root, bag, customizing, e);
      return;
    }
    const el = e.target as Element;
    if (el.closest("[data-action]")) return;
    get(".actions").hidden = true;
    const loc = locate(el);
    const item = itemAt(loc);
    if (loc === undefined || !item) return;
    selected = loc;
    seen.add(id(item));
    el.closest("button")?.querySelector("i")?.remove();
    hover = undefined;
    inspect();
    if (e.shiftKey) return act("transfer");
    const { width, height } = typeof loc === "number" ? definition(item) : slotAt(loc)!;
    const rect = get(".pack-grid").getBoundingClientRect();
    lastPointer = e;
    drag = { from: loc, item, width, height, start: e, active: false, rotate: false,
      dx: typeof loc === "number" ? 0 : Math.floor((e.clientX - rect.left) * bag.pack.width / rect.width) - loc.x,
      dy: typeof loc === "number" ? 0 : Math.floor((e.clientY - rect.top) * bag.pack.height / rect.height) - loc.y };
    el.closest("button")!.setPointerCapture(e.pointerId);
  };
  root.onpointermove = e => {
    if (modDrag?.pointerId === e.pointerId) return modDrag.move(e);
    if (!drag || drag.start.pointerId !== e.pointerId) return;
    lastPointer = e;
    if (Math.hypot(e.clientX - drag.start.clientX, e.clientY - drag.start.clientY) > 4) drag.active = true;
    if (drag.active) preview(e);
  };
  root.onpointerup = e => {
    if (modDrag?.pointerId === e.pointerId) {
      const message = modDrag.finish(e);
      modDrag = undefined;
      if (message) draw(message);
      return;
    }
    if (!drag || drag.start.pointerId !== e.pointerId || e.button !== 0) return;
    if (drag.active) {
      const drop = preview(e)!;
      const { from, rotate } = drag;
      if (drop.ground) return act("drop");
      if (drop.equip !== undefined) {
        const error = bag.transfer(from, drop.equip);
        if (!error) selected = drop.equip;
        return draw(error || "Equipped in " + sockets[drop.equip][0]);
      }
      if (drop.attachment) {
        const { target, slot, instanceId } = drop.attachment;
        const error = bag.install(target, slot, instanceId);
        if (!error) selected = target;
        return draw(error || "Attachment installed");
      }
      if (drop.valid) {
        if (typeof from === "number") {
          const error = bag.unequip(from, { x: drop.x, y: drop.y, rotate });
          if (error) return draw(error);
        } else bag.pack.move(from.x, from.y, drop.x, drop.y, rotate);
        selected = { x: drop.x, y: drop.y };
      }
      draw(drop.valid ? "" : "Placement cancelled");
    }
    drag = undefined;
  };
  root.onpointercancel = () => draw();
  root.onpointerover = e => {
    if (paused || customizing !== undefined || drag || !get(".actions").hidden) return;
    const el = e.target as Element;
    if (el.closest(".inspection")) return;
    const loc = locate(el);
    if (loc === undefined && hover === undefined) return;
    hover = loc;
    comparing = e.shiftKey;
    inspect();
  };
  root.ondblclick = e => {
    if (paused || !itemAt(locate(e.target as Element))) return;
    selected = locate(e.target as Element);
    act("transfer");
  };
  root.onclick = e => {
    const button = (e.target as Element).closest<HTMLElement>("[data-action]");
    if (!button) return;
    const { slot, action, id } = button.dataset;
    if (customizing !== undefined && slot) {
      const host = bag.hostAt(customizing);
      const match = host && attachmentSlots(host).find(key => key === slot);
      if (!match) return;
      if (action === "install" && id) return draw(bag.install(customizing, match, id) || "Attachment installed");
      if (action === "detach") return draw(bag.detach(customizing, match) || "Returned to backpack");
    }
    act(button.dataset.action!, button.dataset.index === undefined ? undefined : Number(button.dataset.index));
  };
  root.oncontextmenu = e => {
    e.preventDefault();
    if (paused || drag || customizing !== undefined) return;
    const loc = locate(e.target as Element);
    if (loc === undefined || !itemAt(loc)) return;
    selected = loc;
    hover = undefined;
    inspect();
    const menu = get(".actions");
    menu.innerHTML = actions(loc, itemAt(loc)!);
    menu.hidden = false;
    menu.style.left = Math.min(e.clientX, innerWidth - menu.offsetWidth - 12) + "px";
    menu.style.top = Math.min(e.clientY, innerHeight - menu.offsetHeight - 12) + "px";
  };
  root.oncancel = e => { e.preventDefault(); close(); };
  window.addEventListener("keyup", e => {
    if (root.open && !paused && comparing && !e.shiftKey) { comparing = false; inspect(); }
  }, { signal: listeners.signal });
  window.addEventListener("blur", () => {
    if (root.open) { comparing = false; draw(); }
  }, { signal: listeners.signal });
  return {
    open(pause: boolean) {
      paused = pause;
      draw();
      root.showModal();
    },
    dispose() { listeners.abort(); },
    key(e: KeyboardEvent) {
      if (paused && (e.code === "Tab" || e.code === "Space")) return;
      if (e.code === "Tab" || e.code === "Escape" || e.code === "Space") e.preventDefault();
      if (e.repeat) return;
      if (customizing !== undefined) {
        if (e.code === "Escape" && modDrag) return draw("Placement cancelled");
        if (e.code === "Escape") act("back");
        if (e.code === "Tab") close();
        return;
      }
      if (e.code === "Escape" && !paused && (drag || !get(".actions").hidden)) return draw();
      if (e.code === "Tab" || e.code === "Escape") return close();
      if (paused) return;
      if (e.key === "Shift") { comparing = true; inspect(); }
      if (e.code === "KeyR") {
        if (drag) {
          drag.active = true;
          drag.rotate = !drag.rotate;
          [drag.dx, drag.dy] = [drag.dy, drag.dx];
          preview(lastPointer);
        } else if (selected !== undefined) act("rotate");
      }
    },
  };
}
