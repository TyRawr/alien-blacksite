import { createMarket } from "./market";
import { createEncounter } from "./encounter";
import { createBackpack } from "./backpack";

// Populated inventory for transfer, customization and combat tests.
export function rifleKit() {
  const bag = createBackpack();
  const { make } = bag;
  bag.equipped.set(0, make("rifle"));
  bag.equipped.set(3, make("blade"));
  for (const name of ["rifle", "vest", "helmet", "boots", "pistol", "optic", "relay"] as const)
    bag.pack.add(make(name));
  bag.pack.add({ definition: "fieldKit", quantity: 3 });
  bag.pack.add({ definition: "scrap", quantity: 12 });
  bag.pack.add(make("energyCore"));
  bag.pack.add(make("phaseChip"));
  return bag;
}

export function rifleEncounter(...args: Parameters<typeof createEncounter>) {
  args[7] ??= createMarket(rifleKit());
  return createEncounter(...args);
}
