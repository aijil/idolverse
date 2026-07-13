import type {
    Activity,
    ActivityIdolEffectStat,
    ActivityResult,
} from "../types/activity";
import type { GameState } from "../types/game";
import type { ResourceState } from "../types/resource";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";
import { updateFanState } from "./fanSystem";
import { applyGrowth } from "./growthSystem";
import { updatePublicState } from "./reputationSystem";
import { advanceDays } from "./timeSystem";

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
): State {
    const next = { ...current };

    if (!changes) return next;

    for (const key of Object.keys(changes) as (keyof State)[]) {
        const change = changes[key];
        if (change !== undefined) {
            next[key] = ((next[key] as number) + change) as State[keyof State];
        }
    }

    return next;
}

function normalizeResources(resources: ResourceState): ResourceState {
    return {
        money: Math.max(0, resources.money),
        trainingResource: clamp(resources.trainingResource, 0, 100),
        productionQuality: clamp(resources.productionQuality, 0, 100),
        companySupport: clamp(resources.companySupport, 0, 100),
        brandValue: clamp(resources.brandValue, 0, 100),
    };
}

export function executeActivity(
    state: GameState,
    activity: Activity,
    random: () => number = Math.random,
): ActivityExecution {
    if (state.events.pendingEvent) {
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

    const idolEffects = activity.effects.idol ?? {};

    for (const stat of Object.keys(idolEffects) as ActivityIdolEffectStat[]) {
        const baseChange = idolEffects[stat];

        if (baseChange !== undefined) {
            nextIdol = applyGrowth(nextIdol, {
                stat,
                baseGain: baseChange,
            }).idol;
        }
    }

    nextIdol.energy = modifyStat(nextIdol.energy, -activity.energyCost);
    nextIdol.stress = modifyStat(nextIdol.stress, activity.stressChange);
    nextIdol.motivation = modifyStat(nextIdol.motivation, activity.motivationChange);

    const rawFans = addChanges(
        state.fans,
        activity.effects.fans,
    );
    const rawPublic = addChanges(
        state.public,
        activity.effects.public,
    );
    const rawResources = addChanges(
        state.resources,
        activity.effects.resources,
    );
    const nextFans = updateFanState(rawFans, {});
    const nextPublic = updatePublicState(rawPublic, {});
    const nextResources = normalizeResources(rawResources);
    const changedState: GameState = {
        ...state,
        idol: nextIdol,
        fans: nextFans,
        public: nextPublic,
        resources: nextResources,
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
        formatChange("典雅表现", state.idol.elegantExpression, nextIdol.elegantExpression),
        formatChange("体力", state.idol.energy, nextIdol.energy),
        formatChange("压力", state.idol.stress, nextIdol.stress),
        formatChange("动力", state.idol.motivation, nextIdol.motivation),
        formatChange("路人粉", state.fans.casualFans, nextFans.casualFans),
        formatChange("公众评价", state.public.publicReputation, nextPublic.publicReputation),
        formatChange("媒体关注", state.public.mediaAttention, nextPublic.mediaAttention),
        formatChange("商业价值", state.resources.brandValue, nextResources.brandValue),
    ].filter((change): change is string => change !== null);

    return {
        state: advancedState,
        result: {
            success: true,
            activityId: activity.id,
            title: `${activity.name}完成`,
            changes,
            feedback: `活动占用 ${activity.durationDays} 天。`,
        },
    };
}
