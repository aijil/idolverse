import { activitySocialSuggestionTemplates } from "../data/activitySocialSuggestions";
import type { Activity } from "../types/activity";
import type { GameState } from "../types/game";
import type { SocialSuggestion } from "../types/socialSuggestion";
import { MAX_SOCIAL_POSTS_PER_MONTH } from "./engagementSystem";

export const MAX_SOCIAL_SUGGESTIONS_PER_MONTH = 4;
export const MAX_SOCIAL_SUGGESTIONS_PER_ACTIVITY = 2;

export interface ActivitySocialSuggestionResult {
    state: GameState;
    suggestion?: SocialSuggestion;
    notice?: string;
}

function isUnhandled(suggestion: SocialSuggestion | undefined): boolean {
    return suggestion?.status === "pending" || suggestion?.status === "opened";
}

export function createActivitySocialSuggestion(
    activity: Activity,
    state: GameState,
): ActivitySocialSuggestionResult {
    const template = activitySocialSuggestionTemplates.find(
        (item) => item.sourceActivityId === activity.id,
    );

    if (!template) return { state };

    if (state.engagement.socialPostsThisMonth >= MAX_SOCIAL_POSTS_PER_MONTH) {
        return {
            state,
            notice: "本月SNS营业次数已达上限，今天的素材已经保存，但暂时无法公开。",
        };
    }

    if (isUnhandled(state.engagement.pendingSocialSuggestion)) {
        return { state, notice: "已有一份待处理的SNS素材，本次活动不会重复弹出提示。" };
    }

    const sourceCount = state.engagement.suggestionCountsByActivity[activity.id] ?? 0;
    if (sourceCount >= MAX_SOCIAL_SUGGESTIONS_PER_ACTIVITY ||
        state.engagement.socialSuggestionsShownThisMonth >= MAX_SOCIAL_SUGGESTIONS_PER_MONTH) {
        return { state };
    }

    const warning = activity.id === "vocal_training" &&
        (state.idol.vocal < 60 || state.idol.energy < 30 || state.idol.stress > 70)
        ? "今天的录音状态并不算完美，公开后评价可能比较两极。"
        : undefined;
    const suggestion: SocialSuggestion = {
        ...template,
        id: `social-suggestion-${activity.id}-${state.time.totalDays}`,
        sourceActivityName: activity.name,
        createdAt: { ...state.time.date },
        status: "pending",
        warning,
    };

    return {
        state: {
            ...state,
            engagement: {
                ...state.engagement,
                socialSuggestionsShownThisMonth:
                    state.engagement.socialSuggestionsShownThisMonth + 1,
                suggestionCountsByActivity: {
                    ...state.engagement.suggestionCountsByActivity,
                    [activity.id]: sourceCount + 1,
                },
                pendingSocialSuggestion: suggestion,
            },
        },
        suggestion,
    };
}

export function openSocialSuggestion(state: GameState): GameState {
    const suggestion = state.engagement.pendingSocialSuggestion;
    if (!suggestion || suggestion.status !== "pending") return state;

    return {
        ...state,
        engagement: {
            ...state.engagement,
            pendingSocialSuggestion: { ...suggestion, status: "opened" },
        },
    };
}

export function dismissSocialSuggestion(state: GameState): GameState {
    const suggestion = state.engagement.pendingSocialSuggestion;
    if (!suggestion || (suggestion.status !== "pending" && suggestion.status !== "opened")) {
        return state;
    }

    return {
        ...state,
        engagement: {
            ...state.engagement,
            pendingSocialSuggestion: { ...suggestion, status: "dismissed" },
        },
    };
}

export function clearPublishedSocialSuggestion(state: GameState): GameState {
    const suggestion = state.engagement.pendingSocialSuggestion;
    if (!suggestion || (suggestion.status !== "pending" && suggestion.status !== "opened")) {
        return state;
    }

    return {
        ...state,
        engagement: {
            ...state.engagement,
            pendingSocialSuggestion: undefined,
        },
    };
}
