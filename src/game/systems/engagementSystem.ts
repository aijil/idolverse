import type { GameDate } from "../types/date";
import type { EngagementState } from "../types/engagement";
import type { GameState } from "../types/game";
import { modifyStat } from "../utils/stat";

export const MAX_SOCIAL_POSTS_PER_MONTH = 7;
export const FULL_REWARD_FAN_INTERACTIONS = 3;

export interface EngagementAvailability {
    allowed: boolean;
    reason: string;
}

export function getEngagementPeriodKey(date: GameDate): string {
    return `${date.year}-${String(date.month).padStart(2, "0")}`;
}

export function canPublishSocialPost(state: GameState): EngagementAvailability {
    if (state.events.eventQueue.length > 0) {
        return { allowed: false, reason: "请先处理当前突发事件。" };
    }

    if (state.projects.activeComeback?.status === "promotion") {
        return { allowed: false, reason: "打歌宣传期内不能进行额外SNS营业。" };
    }

    if (state.engagement.socialPostsThisMonth >= MAX_SOCIAL_POSTS_PER_MONTH) {
        return {
            allowed: false,
            reason: "本月SNS营业次数已达上限，请等待下个月。",
        };
    }

    return { allowed: true, reason: "可以发布SNS内容。" };
}

export function recordSocialPost(state: GameState): GameState {
    return {
        ...state,
        engagement: {
            ...state.engagement,
            socialPostsThisMonth: state.engagement.socialPostsThisMonth + 1,
            totalSocialPosts: state.engagement.totalSocialPosts + 1,
        },
    };
}

export function getFanInteractionRewardMultiplier(
    engagement: EngagementState,
): number {
    return engagement.fanInteractionsThisMonth < FULL_REWARD_FAN_INTERACTIONS
        ? 1
        : 0;
}

export function recordFanInteraction(state: GameState): GameState {
    return {
        ...state,
        engagement: {
            ...state.engagement,
            fanInteractionsThisMonth: state.engagement.fanInteractionsThisMonth + 1,
            totalFanInteractions: state.engagement.totalFanInteractions + 1,
            lastFanInteractionDate: { ...state.time.date },
        },
    };
}

function stickinessPenalty(interactions: number): {
    coreSatisfaction: number;
    trust: number;
} {
    if (interactions === 0) {
        return { coreSatisfaction: -5, trust: -4 };
    }

    if (interactions === 1) {
        return { coreSatisfaction: -2, trust: -2 };
    }

    return { coreSatisfaction: 0, trust: 0 };
}

export function settleMonthlyEngagement(state: GameState): GameState {
    const currentPeriod = getEngagementPeriodKey(state.time.date);
    if (state.engagement.periodKey === currentPeriod) return state;

    const [year, month] = state.engagement.periodKey.split("-").map(Number);
    const penalty = stickinessPenalty(
        state.engagement.fanInteractionsThisMonth,
    );

    return {
        ...state,
        fans: {
            ...state.fans,
            coreSatisfaction: modifyStat(
                state.fans.coreSatisfaction,
                penalty.coreSatisfaction,
            ),
            trust: modifyStat(state.fans.trust, penalty.trust),
        },
        engagement: {
            ...state.engagement,
            monthlyInteractionHistory: [
                ...state.engagement.monthlyInteractionHistory,
                {
                    year,
                    month,
                    socialPostCount: state.engagement.socialPostsThisMonth,
                    fanInteractionCount: state.engagement.fanInteractionsThisMonth,
                    fanStickinessChange: penalty,
                },
            ],
        },
    };
}

export function resetMonthlyEngagement(state: GameState): GameState {
    return {
        ...state,
        engagement: {
            ...state.engagement,
            socialPostsThisMonth: 0,
            fanInteractionsThisMonth: 0,
            socialSuggestionsShownThisMonth: 0,
            suggestionCountsByActivity: {},
            magazineShootsThisMonth: 0,
            varietyRecordingsThisMonth: 0,
            pendingSocialSuggestion:
                state.engagement.pendingSocialSuggestion?.status === "dismissed"
                    ? undefined
                    : state.engagement.pendingSocialSuggestion,
            periodKey: getEngagementPeriodKey(state.time.date),
        },
    };
}
