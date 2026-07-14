import type { FanState } from "./fan";
import type { IdolState } from "./idol";
import type { PublicState } from "./public";
import type { ResourceState } from "./resource";
import type { CharismaKey } from "./charisma";
import type { CharismaVector } from "./charisma";

type NumericKey<State> = NonNullable<{
    [Key in keyof State]-?: State[Key] extends number ? Key : never;
}[keyof State]>;

type NumericEffects<State> = Partial<Record<NumericKey<State>, number>>;
type EventResourceState = Omit<ResourceState, "reservedFunds">;
type EventIdolEffectKey = Exclude<
    NumericKey<Omit<IdolState, "elegantExpression">>,
    CharismaKey
>;

export interface EventEffects {
    idol?: Partial<Record<EventIdolEffectKey, number>>;
    fans?: NumericEffects<FanState>;
    public?: NumericEffects<PublicState>;
    resources?: NumericEffects<EventResourceState>;
}

export interface EventChoice {
    id: string;
    text: string;
    effects: EventEffects;
    feedback: string;
    impact: string;
    durationDays?: number;
    charismaShift?: {
        changes: Partial<CharismaVector>;
        allowNetGrowth: boolean;
        majorChange: boolean;
        reason: string;
        strategy?: "weakest_concept_adjustment" | "strongest_alternative_transition";
    };
}
