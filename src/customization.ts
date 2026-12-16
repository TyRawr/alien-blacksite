import { bonuses } from "./game-core/equipment-stats";
import { weaponSummary } from "./stat-display";
import { attachmentSlots, attachmentStatus, definition, sockets, type createBackpack, type Gear, type Location } from "./game-core/backpack";
import { icon } from "./item-art";

const label = (name: string) => name.replace(/[A-Z]/g, c => " " + c.toLowerCase());

function details(item: Gear) {
  const rarity = item.rarity ?? "common";
  return `<div class="mod-item ${rarity}">
    ${icon(item.definition)}<div><strong>${label(item.definition)}</strong>
    <small>${rarity} · ${item.instanceId}</small>
    ${Object.entries(bonuses(item)).map(([name, value]) =>
      `<div class="stat">${label(name)}${name === "accuracy" ? " (inactive)" : ""} <b>+${value}</b></div>`).join("")}
    ${item.effect ? `<p class="legendary">${label(item.effect)} (inactive)</p>` : ""}</div></div>`;
}

export function customization(bag: ReturnType<typeof createBackpack>, index: Location, message: string) {
  const host = bag.hostAt(index)!;
  const packed = typeof index !== "number";
  const slots = attachmentSlots(host);
  const available = bag.pack.slots.flatMap(({ item }) => {
    const def = definition(item);
    if (!("slot" in def) || !("instanceId" in item)) return [];
    const status = attachmentStatus(host, def.slot);
    const reason = status === "incompatible" ? "Incompatible" : status === "occupied" ? "Slot occupied" : "";
    return [`<div class="mod-card" data-source="${def.slot}" data-instance="${item.instanceId}">${details(item)}
      <button data-action="install" data-slot="${def.slot}" data-id="${item.instanceId}" ${reason ? "disabled" : ""}>
        ${reason || "Install · " + def.slot}</button></div>`];
  });
  return `<header><div><small>BLACKSITE &nbsp; / &nbsp; ${packed ? "Backpack" : sockets[index][0]}</small><h2>Customization</h2></div>
    <button data-action="back">Back &nbsp; [Esc]</button></header>
    <main class="mod-layout">
      <section><h3>${packed ? "Backpack item" : "Equipped"}</h3><div class="art ${host.rarity}" data-target="host">${icon(host.definition)}</div>
        <h2>${label(host.definition)}</h2><small>${host.rarity} · ${host.instanceId}</small>
        ${weaponSummary(bag.equipped, host)}
        <p>${slots.filter(slot => host.attachments?.[slot]).length} of ${slots.length} slots filled</p>
        <p>Drag a backpack item onto a matching slot or the image above. Drag it back to remove it.</p></section>
      <section><h3>Attachment slots</h3>${slots.map(slot => {
        const item = host.attachments?.[slot];
        return `<div class="mod-card" data-target="${slot}" ${item ? `data-source="${slot}"` : ""}><small>${slot} slot</small>${item ? details(item) +
          `<button data-action="detach" data-slot="${slot}">Remove · ${label(item.definition)}</button>`
          : '<p class="vacant">Empty</p>'}</div>`;
      }).join("")}</section>
      <section data-target="backpack"><h3>From backpack <span>${available.length}</span></h3>
        ${available.join("") || "<p>No loose attachments in your backpack.</p>"}</section>
    </main>
    <output aria-live="polite">${message}</output>
    <footer>Expedition paused · Tab to resume</footer>`;
}

export function beginCustomizationDrag(root: HTMLDialogElement, bag: ReturnType<typeof createBackpack>,
  location: Location, start: PointerEvent) {
  const card = (start.target as Element).closest<HTMLElement>("[data-source]");
  const host = bag.hostAt(location);
  if (!card || !host) return;
  const { source, instance } = card.dataset;
  const page = root.ownerDocument;
  const slot = attachmentSlots(host).find(key => key === source);
  const status = slot ? attachmentStatus(host, slot) : "incompatible";
  const output = root.querySelector("output")!;
  const targets = root.querySelectorAll<HTMLElement>("[data-target]");
  let ghost: HTMLElement | undefined;
  // Capture on the original button for ordinary clicks as well as drags.
  ((start.target as Element).closest("button") ?? card).setPointerCapture(start.pointerId);

  function move(event: PointerEvent) {
    if (!ghost) {
      if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 5) return;
      ghost = root.appendChild(page.createElement("div"));
      ghost.className = "mod-ghost";
      ghost.textContent = card!.querySelector("strong")!.textContent;
      card!.classList.add("dragging");
      for (const el of targets) {
        const target = el.dataset.target;
        if (instance && target !== "backpack")
          el.dataset.drop = target === "host" || target === source ? status : "incompatible";
        if (!instance && target === "backpack") {
          // Every loose attachment occupies one cell.
          const { pack } = bag;
          const used = pack.slots.reduce((sum, s) => sum + s.width * s.height, 0);
          el.dataset.drop = used < pack.width * pack.height ? "available" : "full";
        }
      }
    }
    ghost.style.left = event.clientX + "px";
    ghost.style.top = event.clientY + "px";
    const over = page.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-target]");
    for (const el of targets) el.classList.toggle("drop-target", el === over && !!el.dataset.drop);
    const state = over?.dataset.drop;
    output.value = state === "available" ? (instance ? "Release to install" : "Release to return to backpack")
      : state === "full" ? "Backpack full · clear space first"
      : state === "occupied" ? "Slot occupied · remove the attachment first"
      : state === "incompatible" ? "Incompatible slot" : "Release outside a target to cancel";
    return state;
  }
  function finish(event: PointerEvent) {
    const state = move(event);
    if (!ghost) return; // A click still goes to the original button.
    if (state !== "available" || !slot) return state ? output.value : "Placement cancelled";
    return instance ? bag.install(location, slot, instance) || "Attachment installed"
      : bag.detach(location, slot) || "Returned to backpack";
  }
  return { pointerId: start.pointerId, move, finish };
}
