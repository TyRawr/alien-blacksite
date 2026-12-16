import { prices, quote, type Market } from "./game-core/market";
import { bonuses } from "./game-core/equipment-stats";
import { icon } from "./item-art";
import { balances } from "./resource-display";

const label = (key: string) => key.replace(/[A-Z]/g, c => " " + c.toLowerCase());

export function marketRows({ bag }: Market) {
  const store = Object.entries(prices).map(([name, cost]) =>
    `<li>${icon(name)}<strong>${label(name)}</strong>
    <button data-buy="${name}">Buy · ${cost} credits</button></li>`).join("");
  const owned = bag.pack.slots.map(({ item }) => {
    if (!("instanceId" in item)) return "";
    const { sale, salvage, cores, upgrade, attribute } = quote(item);
    const cost = upgrade ? upgrade.scrap + " scrap" + (upgrade.cores ? " + 1 core" : "") : "";
    const value = bonuses(item)[attribute] ?? 0;
    return `<li data-id="${item.instanceId}">${icon(item.definition)}
      <div><strong>${label(item.definition)} · Lv ${item.upgradeLevel ?? 0}</strong>
      <small>${item.rarity} · ${item.instanceId}</small>
      <div>${label(attribute)} bonus +${value}${upgrade ? " → +" + (value + 1) : ""}</div></div>
      <div class="trade-actions">
        <button data-trade="sell">Sell · ${sale} credits</button>
        <button data-trade="dismantle">Dismantle · ${salvage} scrap${cores ? " + 1 core" : ""}</button>
        <button data-trade="upgrade" ${upgrade ? "" : "disabled"}>${upgrade ? "Upgrade · " + cost : "Max level"}</button>
      </div></li>`;
  }).join("");
  return `<section><h3>Market · Common gear</h3><ul>${store}</ul></section>
    <section><h3>Workshop · Secured backpack</h3><ul>${owned || "<li>No spare equipment</li>"}</ul></section>`;
}

export function bindMarket(root: HTMLDialogElement, market: Market) {
  function render(message = "") {
    root.querySelector("output")!.value = "Secured · " + balances(market.funds);
    root.querySelector("main")!.innerHTML = marketRows(market);
    root.querySelector("[role=status]")!.textContent = message;
  }
  root.addEventListener("keydown", e => e.stopPropagation());
  root.addEventListener("click", e => {
    const button = (e.target as Element).closest("button");
    if (!button) return;
    const { buy, trade } = button.dataset;
    if (buy) return render(market.buy(buy) || "Purchased " + label(buy));
    const row = button.closest<HTMLElement>("[data-id]");
    if (!row || !trade) return;
    const name = row.querySelector("strong")!.textContent;
    if (trade === "sell" || trade === "dismantle") {
      if (!window.confirm(`${button.textContent} · ${name}? This removes the item.`)) return;
      render(market.trade(trade, row.dataset.id!) || (trade === "sell" ? "Sold " : "Dismantled ") + name);
    } else if (trade === "upgrade") {
      render(market.trade(trade, row.dataset.id!) || "Upgrade applied");
    }
  });
  return () => { render(); root.showModal(); };
}
