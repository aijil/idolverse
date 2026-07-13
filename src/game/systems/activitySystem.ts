import type {
    Activity,
    ActivityEffectStat,
    ActivityResult,
} from "../types/activity";
import type { GameState } from "../types/game";
import { modifyStat } from "../utils/stat";
import { advanceDays } from "./timeSystem";

export interface ActivityExecution {
    state: GameState;
    result: ActivityResult;
}

const potentialByStat = {
    dance: "dancePotential",
    vocal: "vocalPotential",
    rap: "rapPotential",
} as const;

function formatChange(label: string, before: number, after: number): string | null {
    const difference = Math.round((after - before) * 10) / 10;

    if (difference === 0) return null;
    return `${label} ${difference > 0 ? "+" : ""}${difference}`;
}

function growthMultiplier(state: GameState, stat: ActivityEffectStat): number {
    if (stat === "stagePerformance") return 1;
    return state.idol[potentialByStat[stat]] / 100;
}

export function executeActivity(
    state: GameState,
    activity: Activity,
    random: () => number = Math.random,
): ActivityExecution {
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

    const nextIdol = { ...state.idol };

    for (const stat of Object.keys(activity.effects) as ActivityEffectStat[]) {
        const baseChange = activity.effects[stat];

        if (baseChange !== undefined) {
            nextIdol[stat] = modifyStat(
                nextIdol[stat],
                baseChange * growthMultiplier(state, stat),
            );
        }
    }

    nextIdol.energy = modifyStat(nextIdol.energy, -activity.energyCost);
    nextIdol.stress = modifyStat(nextIdol.stress, activity.stressChange);
    nextIdol.motivation = modifyStat(nextIdol.motivation, activity.motivationChange);

    const changedState: GameState = { ...state, idol: nextIdol };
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
        formatChange("舞台表现", state.idol.stagePerformance, nextIdol.stagePerformance),
        formatChange("体力", state.idol.energy, nextIdol.energy),
        formatChange("压力", state.idol.stress, nextIdol.stress),
        formatChange("动力", state.idol.motivation, nextIdol.motivation),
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
