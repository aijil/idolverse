import { updateFanState } from "./fanSystem";
import { updatePublicState } from "./reputationSystem";
import { calculateTraining, trainings } from "./trainingSystem";
import type { ActionResult, GameAction } from "../types/action";
import type { GameState } from "../types/game";
import { modifyStat } from "../utils/stat";
import {
    getAvailableFunds,
    normalizeResourceState,
} from "./resourceSystem";
import { isCharismaKey } from "../types/charisma";

export interface ActionExecution {
    state: GameState;
    result: ActionResult;
}

function applyNumberChanges<State extends object>(
    current: State,
    changes: object | undefined,
    min: number,
    max: number,
): State {
    if (!changes) {
        return current;
    }

    const updated = { ...current };
    const numericState = updated as Record<string, unknown>;

    for (const [key, change] of Object.entries(changes)) {
        const currentValue = numericState[key];

        if (typeof currentValue === "number" && typeof change === "number") {
            numericState[key] = modifyStat(currentValue, change, min, max);
        }
    }

    return updated;
}

function withoutCharismaChanges(changes: object | undefined): object | undefined {
    if (!changes) return undefined;
    return Object.fromEntries(
        Object.entries(changes).filter(([key]) => !isCharismaKey(key)),
    );
}

function formatChange(label: string, before: number, after: number): string | null {
    const difference = Math.round((after - before) * 10) / 10;

    if (difference === 0) {
        return null;
    }

    return `${label} ${difference > 0 ? "+" : ""}${difference}`;
}

function getChanges(before: GameState, after: GameState): string[] {
    const candidates = [
        formatChange("舞蹈", before.idol.dance, after.idol.dance),
        formatChange("声乐", before.idol.vocal, after.idol.vocal),
        formatChange("说唱", before.idol.rap, after.idol.rap),
        formatChange("性感", before.idol.sexy, after.idol.sexy),
        formatChange("体力", before.idol.energy, after.idol.energy),
        formatChange("压力", before.idol.stress, after.idol.stress),
        formatChange("核心粉满意度", before.fans.coreSatisfaction, after.fans.coreSatisfaction),
        formatChange("路人粉", before.fans.casualFans, after.fans.casualFans),
        formatChange("媒体关注", before.public.mediaAttention, after.public.mediaAttention),
        formatChange("制作质量", before.resources.productionQuality, after.resources.productionQuality),
        formatChange("资金", before.resources.money, after.resources.money),
    ];

    return candidates.filter((change): change is string => change !== null);
}

function failure(action: GameAction, feedback: string, state: GameState): ActionExecution {
    return {
        state,
        result: {
            success: false,
            actionId: action.id,
            title: `${action.name}无法执行`,
            changes: [],
            feedback,
        },
    };
}

export function canExecuteAction(state: GameState, action: GameAction): boolean {
    return !(
        (action.requirement?.energy !== undefined &&
            state.idol.energy < action.requirement.energy) ||
        (action.requirement?.money !== undefined &&
            getAvailableFunds(state.resources) < action.requirement.money) ||
        ((action.cost?.money ?? 0) < 0 &&
            getAvailableFunds(state.resources) < -(action.cost?.money ?? 0))
    );
}

export function executeActionWithResult(
    state: GameState,
    action: GameAction,
): ActionExecution {
    if (action.requirement?.energy !== undefined &&
        state.idol.energy < action.requirement.energy) {
        return failure(action, "体力不足，请先安排休息。", state);
    }

    if (action.requirement?.money !== undefined &&
        getAvailableFunds(state.resources) < action.requirement.money) {
        return failure(action, "资金不足，暂时无法安排这项行动。", state);
    }

    let nextState = state;
    let feedback = "本月行动已完成。";

    if (action.system === "training") {
        const trainingResourceMultiplier = 1 + state.resources.trainingResource / 500;
        const trainingResult = calculateTraining(
            state.idol,
            trainings[0],
            "normal",
            { resourceMultiplier: trainingResourceMultiplier },
        );
        nextState = { ...state, idol: trainingResult.idol };
        feedback = trainingResult.lowEnergyPenalty
            ? "体力不足影响了训练效率，建议下个月优先休息。"
            : "你的舞台表现正在形成个人特色。";
    } else {
        const companySupportMultiplier = 0.5 + state.resources.companySupport / 100;
        const supportedResourceEffects = action.effects.resources
            ? Object.fromEntries(
                Object.entries(action.effects.resources).map(([key, change]) => [
                    key,
                    change > 0 ? change * companySupportMultiplier : change,
                ]),
            )
            : undefined;
        const totalMoneyChange =
            (action.cost?.money ?? 0) +
            (typeof supportedResourceEffects?.money === "number"
                ? supportedResourceEffects.money
                : 0);

        if (totalMoneyChange < 0 && getAvailableFunds(state.resources) < -totalMoneyChange) {
            return failure(action, "可用资金不足，冻结的项目预算不能用于本次行动。", state);
        }

        const idolWithCost = {
            ...state.idol,
            energy: modifyStat(state.idol.energy, action.cost?.energy ?? 0),
        };
        const resourcesWithCost = {
            ...state.resources,
            money: Math.max(0, state.resources.money + (action.cost?.money ?? 0)),
        };
        const nextIdol = applyNumberChanges(
            idolWithCost,
            withoutCharismaChanges(action.effects.idol),
            0,
            100,
        );
        const rawFans = applyNumberChanges(state.fans, action.effects.fans, 0, Number.MAX_SAFE_INTEGER);
        const rawPublic = applyNumberChanges(state.public, action.effects.public, 0, 100);
        const rawResources = applyNumberChanges(
            resourcesWithCost,
            supportedResourceEffects,
            0,
            Number.MAX_SAFE_INTEGER,
        );

        nextState = {
            ...state,
            idol: nextIdol,
            fans: updateFanState(state.fans, rawFans),
            public: updatePublicState(state.public, rawPublic),
            resources: normalizeResourceState(rawResources),
        };
    }

    return {
        state: nextState,
        result: {
            success: true,
            actionId: action.id,
            title: `${action.name}完成`,
            changes: getChanges(state, nextState),
            feedback,
        },
    };
}

export function executeAction(state: GameState, action: GameAction): GameState {
    return executeActionWithResult(state, action).state;
}
