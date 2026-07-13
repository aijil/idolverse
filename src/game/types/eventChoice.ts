import type { FanState } from "./fan";
import type { IdolState } from "./idol";
import type { PublicState } from "./public";
import type { ResourceState } from "./resource";

type NumericKey<State> = {
    [Key in keyof State]: State[Key] extends number ? Key : never;
}[keyof State];

type NumericEffects<State> = Partial<Record<NumericKey<State>, number>>;

export interface EventEffects {
    idol?: NumericEffects<IdolState>;
    fans?: NumericEffects<FanState>;
    public?: NumericEffects<PublicState>;
    resources?: NumericEffects<ResourceState>;
}

export interface EventChoice {
    id: string;
    text: string;
    effects: EventEffects;
    feedback: string;
    impact: string;
}
