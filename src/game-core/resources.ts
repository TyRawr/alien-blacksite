import { ticksPerSecond } from "./time";

export interface Balance {
  credits: number;
  scrap: number;
  cores: number;
}

export const rewards = {
  crate: { scrap: 3 },
  exploration: { scrap: 6 },
  objective: { credits: 25 },
  difficult: { cores: 1 },
  rareLoot: { cores: 1 },
  extraction: { credits: 50, cores: 1 },
} as const;

type Source = keyof typeof rewards;
export interface ResourceState {
  pending: Balance;
  secured: Balance;
  history: { source: Source; id: string; floor: number }[];
}

export function emptyBalance(): Balance {
  return { credits: 0, scrap: 0, cores: 0 };
}

export function createResources(previous?: ResourceState, floor = 0) {
  const state: ResourceState = previous ? structuredClone(previous)
    : { pending: emptyBalance(), secured: emptyBalance(), history: [] };
  const feedback: Source[] = [];
  let remaining = 0;

  function award(source: Source, id: string) {
    if (state.history.some(e => e.floor === floor && e.source === source && e.id === id)) return;
    state.history.push({ floor, source, id });
    const reward: Partial<Balance> = rewards[source];
    for (const key of Object.keys(reward) as (keyof Balance)[])
      state.pending[key] += reward[key]!;
    if (!feedback.length) remaining = 2 * ticksPerSecond;
    feedback.push(source);
  }

  return {
    state, award,
    get feedback() { return feedback[0]; },
    tick() {
      if (remaining && !--remaining) {
        feedback.shift();
        if (feedback.length) remaining = 2 * ticksPerSecond;
      }
    },
  };
}
