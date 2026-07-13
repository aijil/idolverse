export type ActivityEffectStat =
    | "dance"
    | "vocal"
    | "rap"
    | "stagePerformance";

export interface Activity {
    id: string;
    name: string;
    description: string;
    durationDays: number;
    // 正数表示消耗，负数表示恢复。
    energyCost: number;
    stressChange: number;
    motivationChange: number;
    effects: Partial<Record<ActivityEffectStat, number>>;
}

export interface ActivityResult {
    success: boolean;
    activityId: string;
    title: string;
    changes: string[];
    feedback: string;
}
