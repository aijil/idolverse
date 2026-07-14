import type {
    Activity,
    ActivityIdolEffectStat,
    ActivityResult,
} from "../types/activity";
import type { GameState } from "../types/game";
import { modifyStat } from "../utils/stat";
import { updateFanState } from "./fanSystem";
import { applyGrowth, getAbilityGrowthFeedback } from "./growthSystem";
import { updatePublicState } from "./reputationSystem";
import { normalizeResourceState } from "./resourceSystem";
import { advanceDays } from "./timeSystem";
import { createActivitySocialSuggestion } from "./activitySocialSystem";
import { enqueueVarietyContrastEvent } from "./eventSystem";
import {
    getPublicActivityRewardFeedback,
    getPublicActivityRewardMultiplier,
    isPublicActivity,
    recordPublicActivity,
} from "./activityExposureSystem";

export interface ActivityExecution {
    state: GameState;
    result: ActivityResult;
}

function formatChange(label: string, before: number, after: number): string | null {
    const difference = Math.round((after - before) * 10) / 10;

    if (difference === 0) return null;
    return `${label} ${difference > 0 ? "+" : ""}${difference}`;
}

function addChanges<State extends object>(
    current: State,
    changes: Partial<Record<keyof State, number>> | undefined,
    multiplier = 1,
): State {
    const next = { ...current };

    if (!changes) return next;

    for (const key of Object.keys(changes) as (keyof State)[]) {
        const change = changes[key];
        if (change !== undefined) {
            next[key] = ((next[key] as number) + change * multiplier) as State[keyof State];
        }
    }

    return next;
}

export function executeActivity(
    state: GameState,
    activity: Activity,
    random: () => number = Math.random,
): ActivityExecution {
    if (state.events.eventQueue.length > 0) {
        return {
            state,
            result: {
                success: false,
                activityId: activity.id,
                title: `${activity.name}无法执行`,
                changes: [],
                feedback: "请先处理当前突发事件。",
            },
        };
    }

    if (state.projects.activeComeback?.status === "promotion") {
        return {
            state,
            result: {
                success: false,
                activityId: activity.id,
                title: `${activity.name}无法执行`,
                changes: [],
                feedback: "当前处于打歌宣传期，不能安排其他活动。",
            },
        };
    }

    if (activity.energyCost > 0 && state.idol.energy < activity.energyCost) {
        return {
            state,
            result: {
                success: false,
                activityId: activity.id,
                title: `${activity.name}无法执行`,
                changes: [],
                feedback: "当前体力不足，请先安排休息。",
            },
        };
    }

    let nextIdol = { ...state.idol };
    const growthLimitMessages: string[] = [];
    const growthFeedbackMessages = new Set<string>();
    const publicActivityId = isPublicActivity(activity.id) ? activity.id : undefined;
    const externalRewardMultiplier = publicActivityId
        ? getPublicActivityRewardMultiplier(state.engagement, publicActivityId)
        : 1;

    const idolEffects = activity.effects.idol ?? {};

    for (const stat of Object.keys(idolEffects) as ActivityIdolEffectStat[]) {
        const baseChange = idolEffects[stat];

        if (baseChange !== undefined) {
            const limit = activity.growthLimits?.[stat];
            const baseline = limit?.baseline === "initialVisual"
                ? (state.idol.initialVisual ?? state.idol.visual)
                : undefined;
            const maximumValue = limit && baseline !== undefined
                ? baseline + limit.maximumIncrease
                : undefined;
            const beforeGrowth = nextIdol[stat];
            const growth = applyGrowth(nextIdol, {
                stat,
                baseGain: baseChange,
                maximumValue,
            });
            nextIdol = growth.idol;
            const growthFeedback = getAbilityGrowthFeedback(growth.diminishingMultiplier);
            if (growthFeedback) growthFeedbackMessages.add(growthFeedback);

            if (limit && maximumValue !== undefined &&
                beforeGrowth >= maximumValue && nextIdol[stat] === beforeGrowth) {
                growthLimitMessages.push(limit.feedback);
            }
        }
    }

    nextIdol.energy = modifyStat(nextIdol.energy, -activity.energyCost);
    nextIdol.stress = modifyStat(nextIdol.stress, activity.stressChange);
    nextIdol.motivation = modifyStat(nextIdol.motivation, activity.motivationChange);

    const rawFans = addChanges(
        state.fans,
        activity.effects.fans,
        externalRewardMultiplier,
    );
    const rawPublic = addChanges(
        state.public,
        activity.effects.public,
        externalRewardMultiplier,
    );
    const rawResources = addChanges(
        state.resources,
        activity.effects.resources,
        externalRewardMultiplier,
    );
    const nextFans = updateFanState(rawFans, {});
    const nextPublic = updatePublicState(rawPublic, {});
    const nextResources = normalizeResourceState(rawResources);
    const changedState: GameState = {
        ...state,
        idol: nextIdol,
        fans: nextFans,
        public: nextPublic,
        resources: nextResources,
        engagement: publicActivityId
            ? recordPublicActivity(state.engagement, publicActivityId)
            : state.engagement,
    };
    const advancedState = advanceDays(
        changedState,
        activity.durationDays,
        random,
        { applyNaturalRecovery: false },
    );
    const changes = [
        formatChange("舞蹈", state.idol.dance, nextIdol.dance),
        formatChange("声乐", state.idol.vocal, nextIdol.vocal),
        formatChange("说唱", state.idol.rap, nextIdol.rap),
        formatChange("视觉", state.idol.visual, nextIdol.visual),
        formatChange("舞台表现", state.idol.stagePerformance, nextIdol.stagePerformance),
        formatChange("创造力", state.idol.creativity, nextIdol.creativity),
        formatChange(
            "概念表现力",
            state.idol.conceptExpression ?? state.idol.elegantExpression ?? 50,
            nextIdol.conceptExpression,
        ),
        formatChange("体力", state.idol.energy, nextIdol.energy),
        formatChange("压力", state.idol.stress, nextIdol.stress),
        formatChange("动力", state.idol.motivation, nextIdol.motivation),
        formatChange("路人粉", state.fans.casualFans, nextFans.casualFans),
        formatChange("公众评价", state.public.publicReputation, nextPublic.publicReputation),
        formatChange("媒体关注", state.public.mediaAttention, nextPublic.mediaAttention),
        formatChange("商业价值", state.resources.brandValue, nextResources.brandValue),
    ].filter((change): change is string => change !== null);

    const socialSuggestion = createActivitySocialSuggestion(activity, advancedState);
    const eventState = enqueueVarietyContrastEvent(
        socialSuggestion.state,
        activity.id,
        random,
    );

    return {
        state: eventState,
        result: {
            success: true,
            activityId: activity.id,
            title: `${activity.name}完成`,
            changes,
            feedback: [
                `活动占用 ${activity.durationDays} 天。`,
                ...growthFeedbackMessages,
                ...growthLimitMessages,
                getPublicActivityRewardFeedback(externalRewardMultiplier),
            ].filter((message): message is string => message !== null).join(" "),
            socialSuggestion: socialSuggestion.suggestion,
            socialSuggestionNotice: socialSuggestion.notice,
        },
    };
}
