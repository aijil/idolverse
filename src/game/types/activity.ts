import type { FanState } from "./fan";
import type { PublicState } from "./public";
import type { ResourceState } from "./resource";

export type ActivityIdolEffectStat =
    | "dance"
    | "vocal"
    | "rap"
    | "visual"
    | "stagePerformance"
    | "creativity"
    | "elegantExpression";

export interface ActivityEffects {
    idol?: Partial<Record<ActivityIdolEffectStat, number>>;
    fans?: Partial<Record<keyof FanState, number>>;
    public?: Partial<Record<keyof PublicState, number>>;
    resources?: Partial<Record<keyof ResourceState, number>>;
}

export interface Activity {
    id: string;
    name: string;
    description: string;
    durationDays: number;
    // 正数表示消耗，负数表示恢复。
    energyCost: number;
    stressChange: number;
    motivationChange: number;
    effects: ActivityEffects;
}

export interface ActivityResult {
    success: boolean;
    activityId: string;
    title: string;
    changes: string[];
    feedback: string;
}
