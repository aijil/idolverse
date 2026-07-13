import type { FanState } from "./fan";
import type { GrowthStat } from "./idol";
import type { PublicState } from "./public";
import type { ResourceState } from "./resource";
import type { SocialSuggestion } from "./socialSuggestion";

export type ActivityIdolEffectStat = GrowthStat;

export interface ActivityEffects {
    idol?: Partial<Record<ActivityIdolEffectStat, number>>;
    fans?: Partial<Record<keyof FanState, number>>;
    public?: Partial<Record<keyof PublicState, number>>;
    resources?: Partial<Record<Exclude<keyof ResourceState, "reservedFunds">, number>>;
}

export interface ActivityGrowthLimit {
    baseline: "initialVisual";
    maximumIncrease: number;
    feedback: string;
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
    growthLimits?: Partial<Record<ActivityIdolEffectStat, ActivityGrowthLimit>>;
}

export interface ActivityResult {
    success: boolean;
    activityId: string;
    title: string;
    changes: string[];
    feedback: string;
    socialSuggestion?: SocialSuggestion;
    socialSuggestionNotice?: string;
}
