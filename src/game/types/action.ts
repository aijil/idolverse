import type { FanState } from "./fan";
import type { IdolState } from "./idol";
import type { PublicState } from "./public";
import type { ResourceState } from "./resource";

type NumericKey<State> = {
    [Key in keyof State]: State[Key] extends number ? Key : never;
}[keyof State];

type NumericEffects<State> = Partial<Record<NumericKey<State>, number>>;
type SpendableResourceState = Omit<ResourceState, "reservedFunds">;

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
        idol?: NumericEffects<IdolState>;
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
