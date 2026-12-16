import { rewards, type Balance } from "./game-core/resources";

const labels = {
  crate: "Supply crate", exploration: "Exploration", objective: "Objective",
  difficult: "Multi-wave clear", rareLoot: "Rare loot", extraction: "Extraction",
};

export function balances({ credits, scrap, cores }: Balance) {
  return `${credits} credits · ${scrap} scrap · ${cores} upgrade core${cores === 1 ? "" : "s"}`;
}

export function rewardText(source?: keyof typeof rewards) {
  if (!source) return "";
  const gains = Object.entries(rewards[source]).map(([key, amount]) =>
    `+${amount} ${key === "cores" ? "upgrade core" : key}`);
  return `${labels[source]} · ${gains.join(" · ")}`;
}

export function outcomeText(outcome: import("./game-core/outcome").Outcome, secured: Balance) {
  const { extracted, resources, items, overflow } = outcome;
  const loot = items.map(item => {
    const name = item.definition.replace(/[A-Z]/g, c => " " + c.toLowerCase());
    return "quantity" in item ? `${name} ×${item.quantity}` : `${item.rarity ?? "common"} ${name}`;
  });
  const lines = [
    extracted ? rewardText("extraction") + " (included)" : "Your secured kit and funds are safe.",
    (extracted ? "Banked" : "Forfeited") + " · " + balances(resources),
    (extracted ? "Recovered" : "Lost") + " · " + (loot.join(", ") || "No new items"),
    "Secured at finish · " + balances(secured),
  ];
  if (overflow) lines.push(`${overflow} awaiting space · Claim in preparation`);
  else if (extracted && items.length) lines.push("Find your loot in the stash.");
  return lines.join("\n");
}
