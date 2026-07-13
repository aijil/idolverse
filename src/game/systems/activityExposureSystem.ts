import type { EngagementState } from "../types/engagement";

export const PUBLIC_ACTIVITY_REWARD_MULTIPLIERS = [1, 0.75, 0.5, 0.25] as const;

export type PublicActivityId = "magazine_shoot" | "variety_recording";

export function isPublicActivity(activityId: string): activityId is PublicActivityId {
    return activityId === "magazine_shoot" || activityId === "variety_recording";
}

export function getPublicActivityCount(
    engagement: EngagementState,
    activityId: PublicActivityId,
): number {
    return activityId === "magazine_shoot"
        ? engagement.magazineShootsThisMonth
        : engagement.varietyRecordingsThisMonth;
}

export function getPublicActivityRewardMultiplier(
    engagement: EngagementState,
    activityId: PublicActivityId,
): number {
    const count = getPublicActivityCount(engagement, activityId);
    return PUBLIC_ACTIVITY_REWARD_MULTIPLIERS[
        Math.min(count, PUBLIC_ACTIVITY_REWARD_MULTIPLIERS.length - 1)
    ];
}

export function recordPublicActivity(
    engagement: EngagementState,
    activityId: PublicActivityId,
): EngagementState {
    // 公开行程在活动开始时占用当月次数。后续即使活动跨月，
    // 同一次行程也不会计入新月份；新月份只按月界规则重置计数。
    if (activityId === "magazine_shoot") {
        return {
            ...engagement,
            magazineShootsThisMonth: engagement.magazineShootsThisMonth + 1,
        };
    }

    return {
        ...engagement,
        varietyRecordingsThisMonth: engagement.varietyRecordingsThisMonth + 1,
    };
}

export function getPublicActivityRewardFeedback(multiplier: number): string | null {
    return multiplier < 1
        ? "本月已经安排过多次同类公开行程，新增曝光的边际效果正在下降。"
        : null;
}
