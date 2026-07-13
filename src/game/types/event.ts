import type { ComebackResult } from "./comeback";
import type { FanState } from "./fan";
import type { IdolState } from "./idol";
import type { PublicState } from "./public";
import type { ResourceState } from "./resource";

type NumericKey<State> = {
    [Key in keyof State]: State[Key] extends number ? Key : never;
}[keyof State];

type NumericEffects<State> = Partial<Record<NumericKey<State>, number>>;

export interface EventCondition {
    minReputation?: number;
    minMediaAttention?: number;
    minStress?: number;
    maxStress?: number;
    minFans?: number;
    minDance?: number;
    minLuxuryTrend?: number;
    comebackPerformance?: ComebackResult["chartPerformance"][];
}

export interface GameEvent {
    id: string;
    title: string;
    description: string;
    type: "positive" | "negative" | "neutral";
    scope: "monthly" | "release";
    condition: EventCondition;
    probability: number;
    cooldown: number;
    repeatable: boolean;
    interaction: "passive" | "choice";
    effects: {
        idol?: NumericEffects<IdolState>;
        fans?: NumericEffects<FanState>;
        public?: NumericEffects<PublicState>;
        resources?: NumericEffects<ResourceState>;
    };
    impact: string;
}

export interface EventHistoryEntry {
    eventId: string;
    title: string;
    year: number;
    month: number;
    impact: string;
}

export interface EventState {
    history: EventHistoryEntry[];
}
