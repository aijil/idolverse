import type { FanState } from "./fan";
import type { IdolState } from "./idol";
import type { PublicState } from "./public";
import type { ResourceState } from "./resource";
import type { CharismaKey } from "./charisma";

type NumericKey<State> = NonNullable<{
    [Key in keyof State]-?: State[Key] extends number ? Key : never;
}[keyof State]>;

type NumericEffects<State> = Partial<Record<NumericKey<State>, number>>;
type SpendableResourceState = Omit<ResourceState, "reservedFunds">;
type ActionIdolEffectKey = Exclude<
    NumericKey<Omit<IdolState, "elegantExpression">>,
    CharismaKey
>;

export interface GameAction {
    id: string;
    name: string;
    description: string;
    duration: number;
    requirement?: {
        energy?: number;
        money?: number;
    };
    cost?: {
        energy?: number;
        money?: number;
    };
    effects: {
        idol?: Partial<Record<ActionIdolEffectKey, number>>;
        fans?: NumericEffects<FanState>;
        public?: NumericEffects<PublicState>;
        resources?: NumericEffects<SpendableResourceState>;
    };
    system?: "training";
}

export interface ActionResult {
    success: boolean;
    actionId: string;
    title: string;
    changes: string[];
    feedback: string;
}
