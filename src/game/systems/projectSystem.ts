import type {
    ComebackPlanEvaluation,
    ComebackPlanSelection,
} from "./comebackSystem";
import { evaluateComebackPlan } from "./comebackSystem";
import type { ComebackResult } from "../types/comeback";
import type { GameDate } from "../types/date";
import type { GameState } from "../types/game";
import type {
    ComebackHistoryEntry,
    ComebackPerformanceSnapshot,
    ComebackProjectStatus,
} from "../types/project";
import { clamp } from "../utils/clamp";
import {
    getAvailableFunds,
    releaseReservedFunds,
    reserveFunds,
} from "./resourceSystem";
import { advanceDays } from "./timeSystem";
import {
    releaseComeback,
    settlePromotionPeriod,
} from "./releaseSystem";
import {
    enqueueDeferredCollaborations,
    enqueueSummerFestivalForComeback,
} from "./careerEventSystem";
import { getConceptExpression } from "../data/abilityConfig";
import {
    cloneComebackCharismaSnapshot,
    createComebackCharismaSnapshot,
    ensureComebackCharismaSnapshot,
} from "./comebackSnapshotSystem";
import { enqueueComebackIdentityProposal } from "./eventSystem";

const DAYS_PER_MONTH = 30;
const MONTHS_PER_YEAR = 12;
export const MIN_COMEBACK_AVAILABLE_FUNDS = 20;
export const MAX_YEARLY_COMEBACKS = 3;

export const COMEBACK_TASK_RULES = {
    conceptPlanning: {
        durationDays: 7,
        energyChange: -5,
        stressChange: 5,
        motivationChange: -3,
    },
    production: { durationDays: 30 },
    recordingMv: {
        durationDays: 5,
        minimumEnergy: 20,
        energyChange: -20,
        stressChange: 12,
        motivationChange: -5,
    },
    finalPreparation: {
        durationDays: 7,
        minimumEnergy: 12,
        energyChange: -12,
        stressChange: 8,
        motivationChange: -4,
    },
    promotion: {
        durationDays: 30,
        minimumEnergy: 30,
        energyChange: -25,
        stressChange: 18,
        motivationChange: -8,
    },
} as const;

export interface ComebackAvailability {
    allowed: boolean;
    reason: string;
}

export interface ProjectExecution {
    state: GameState;
    success: boolean;
    message: string;
    evaluation?: ComebackPlanEvaluation;
    result?: ComebackResult;
}

function copyDate(date: GameDate): GameDate {
    return { ...date };
}

function copyPerformanceSnapshot(
    snapshot: ComebackPerformanceSnapshot | undefined,
): ComebackPerformanceSnapshot | undefined {
    return snapshot ? { ...snapshot } : undefined;
}

function copyComebackResult(result: ComebackResult): ComebackResult {
    return {
        ...result,
        promotionEvents: [...result.promotionEvents],
        quality: result.quality
            ? {
                ...result.quality,
                focusAbilities: result.quality.focusAbilities.map((focus) => ({ ...focus })),
            }
            : undefined,
    };
}

function addCalendarDays(date: GameDate, days: number): GameDate {
    const zeroBased =
        date.year * MONTHS_PER_YEAR * DAYS_PER_MONTH +
        (date.month - 1) * DAYS_PER_MONTH +
        (date.day - 1) +
        Math.max(0, Math.floor(days));

    return {
        year: Math.floor(zeroBased / (MONTHS_PER_YEAR * DAYS_PER_MONTH)),
        month: Math.floor((zeroBased % (MONTHS_PER_YEAR * DAYS_PER_MONTH)) / DAYS_PER_MONTH) + 1,
        day: (zeroBased % DAYS_PER_MONTH) + 1,
    };
}

function applyStatusCost(
    state: GameState,
    cost: { energyChange: number; stressChange: number; motivationChange: number },
): GameState {
    return {
        ...state,
        idol: {
            ...state.idol,
            energy: clamp(state.idol.energy + cost.energyChange, 0, 100),
            stress: clamp(state.idol.stress + cost.stressChange, 0, 100),
            motivation: clamp(state.idol.motivation + cost.motivationChange, 0, 100),
        },
    };
}

function failure(state: GameState, message: string): ProjectExecution {
    return { state, success: false, message };
}

export function getComebackLifecycleStatus(state: GameState): ComebackProjectStatus | "idle" | "completed" {
    const active = state.projects.activeComeback;
    if (active) return active.status;
    return state.projects.comebackHistory.length > 0 ? "completed" : "idle";
}

export function releasesInYear(state: GameState, year: number): number {
    return state.projects.comebackHistory.filter(
        (entry) => entry.releasedAt.year === year,
    ).length;
}

export function getCurrentYearComebackCount(state: GameState): number {
    return releasesInYear(state, state.time.date.year);
}

export function canStartComeback(state: GameState): ComebackAvailability {
    if (state.events.eventQueue.length > 0) {
        return { allowed: false, reason: "请先处理突发事件" };
    }

    const active = state.projects.activeComeback;
    if (active) {
        const reasons: Record<ComebackProjectStatus, string> = {
            concept_planning: "正在确认回归企划",
            song_mv_production: "当前正在制作新专辑",
            recording_mv: "等待录音与 MV 拍摄",
            final_preparation: "等待完成回归收尾",
            ready_to_release: "新作品已经等待正式发行",
            promotion: "正处于打歌宣传期",
        };
        return { allowed: false, reason: reasons[active.status] };
    }

    if (!state.idol.creationCompleted) {
        return { allowed: false, reason: "请先完成偶像定位创建" };
    }

    if (getCurrentYearComebackCount(state) >= MAX_YEARLY_COMEBACKS) {
        return { allowed: false, reason: "本年度已完成 3 次回归" };
    }

    if (getAvailableFunds(state.resources) < MIN_COMEBACK_AVAILABLE_FUNDS) {
        return { allowed: false, reason: "制作资金不足" };
    }

    return { allowed: true, reason: "可以开始新回归企划" };
}

export function startComebackProject(
    state: GameState,
    selection: ComebackPlanSelection,
    random: () => number = Math.random,
): ProjectExecution {
    const availability = canStartComeback(state);
    if (!availability.allowed) return failure(state, availability.reason);
    if (selection.marketingBudget > getAvailableFunds(state.resources)) {
        return failure(state, "营销预算超过当前可用资金");
    }

    const evaluation = evaluateComebackPlan(state, selection);
    const charismaSnapshot = createComebackCharismaSnapshot(
        state,
        selection.concept,
        evaluation.conceptFit,
    );
    const reservedResources = reserveFunds(
        state.resources,
        selection.marketingBudget,
    );
    if (!reservedResources) return failure(state, "营销预算冻结失败");
    const projectId = `comeback-${state.time.totalDays}-${state.projects.comebackHistory.length + 1}`;
    const planningState: GameState = {
        ...state,
        resources: reservedResources,
        projects: {
            ...state.projects,
            activeComeback: {
                id: projectId,
                status: "concept_planning",
                concept: selection.concept.name,
                conceptId: selection.concept.id,
                genre: selection.genre.name,
                genreId: selection.genre.id,
                hookStrength: clamp(selection.hookStrength, 0, 100),
                visualConcept: selection.visualConcept.name,
                productionQuality: state.resources.productionQuality,
                marketingBudget: Math.max(0, selection.marketingBudget),
                reservedMarketingBudget: Math.max(0, selection.marketingBudget),
                expectedScore: evaluation.expectedScore,
                conceptFit: evaluation.conceptFit,
                charismaSnapshot,
                startedAt: copyDate(state.time.date),
            },
        },
    };
    const costState = applyStatusCost(planningState, COMEBACK_TASK_RULES.conceptPlanning);
    const advancedState = advanceDays(
        costState,
        COMEBACK_TASK_RULES.conceptPlanning.durationDays,
        random,
        { applyNaturalRecovery: false },
    );
    const project = advancedState.projects.activeComeback;

    if (!project) return failure(state, "回归企划创建失败");

    return {
        state: {
            ...advancedState,
            projects: {
                ...advancedState.projects,
                activeComeback: {
                    ...project,
                    status: "song_mv_production",
                    remainingDays: COMEBACK_TASK_RULES.production.durationDays,
                    stageEndsAt: addCalendarDays(
                        advancedState.time.date,
                        COMEBACK_TASK_RULES.production.durationDays,
                    ),
                },
            },
        },
        success: true,
        message: "企划确认完成，歌曲与 MV 已进入后台制作。",
        evaluation,
    };
}

export function releaseProjectReservation(state: GameState): GameState {
    const project = state.projects.activeComeback;
    if (!project || project.reservedMarketingBudget === 0) return state;

    return {
        ...state,
        resources: releaseReservedFunds(
            state.resources,
            project.reservedMarketingBudget,
        ),
        projects: {
            ...state.projects,
            activeComeback: {
                ...project,
                reservedMarketingBudget: 0,
            },
        },
    };
}

function performanceSnapshot(state: GameState): ComebackPerformanceSnapshot {
    const { idol, resources } = state;

    return {
        visual: idol.visual,
        vocal: idol.vocal,
        rap: idol.rap,
        dance: idol.dance,
        stagePerformance: idol.stagePerformance,
        creativity: idol.creativity,
        conceptExpression: getConceptExpression(idol),
        energy: idol.energy,
        stress: idol.stress,
        motivation: idol.motivation,
        productionQuality: resources.productionQuality,
    };
}

export function executeRecordingMv(
    state: GameState,
    random: () => number = Math.random,
): ProjectExecution {
    if (state.events.eventQueue.length > 0) return failure(state, "请先处理当前突发事件");
    const activeProject = state.projects.activeComeback;
    if (activeProject?.status !== "recording_mv") {
        return failure(state, "当前没有待执行的录音与 MV 拍摄任务");
    }
    const project = ensureComebackCharismaSnapshot(state, activeProject);
    if (state.idol.energy < COMEBACK_TASK_RULES.recordingMv.minimumEnergy) {
        return failure(state, "体力不足，无法进行录音与 MV 拍摄");
    }

    const snapshot = performanceSnapshot(state);
    const costState = applyStatusCost(state, COMEBACK_TASK_RULES.recordingMv);
    const advancedState = advanceDays(
        costState,
        COMEBACK_TASK_RULES.recordingMv.durationDays,
        random,
        { applyNaturalRecovery: false },
    );

    return {
        state: {
            ...advancedState,
            projects: {
                ...advancedState.projects,
                activeComeback: {
                    ...project,
                    status: "final_preparation",
                    performance: snapshot,
                },
            },
        },
        success: true,
        message: "录音与 MV 拍摄完成，七项能力与当前状态已记录为作品快照。",
    };
}

export function executeFinalPreparation(
    state: GameState,
    random: () => number = Math.random,
): ProjectExecution {
    if (state.events.eventQueue.length > 0) return failure(state, "请先处理当前突发事件");
    const project = state.projects.activeComeback;
    if (project?.status !== "final_preparation") {
        return failure(state, "当前没有待完成的回归收尾任务");
    }
    if (state.idol.energy < COMEBACK_TASK_RULES.finalPreparation.minimumEnergy) {
        return failure(state, "体力不足，无法完成回归收尾");
    }

    const costState = applyStatusCost(state, COMEBACK_TASK_RULES.finalPreparation);
    const advancedState = advanceDays(
        costState,
        COMEBACK_TASK_RULES.finalPreparation.durationDays,
        random,
        { applyNaturalRecovery: false },
    );

    return {
        state: {
            ...advancedState,
            projects: {
                ...advancedState.projects,
                activeComeback: { ...project, status: "ready_to_release" },
            },
        },
        success: true,
        message: "回归收尾完成，作品已准备正式发行。",
    };
}

export function executeRelease(state: GameState): ProjectExecution {
    if (state.events.eventQueue.length > 0) return failure(state, "请先处理当前突发事件");
    const project = state.projects.activeComeback;
    if (project?.status !== "ready_to_release") {
        return failure(state, "当前作品尚未准备好发行");
    }
    if (state.idol.energy < COMEBACK_TASK_RULES.promotion.minimumEnergy) {
        return failure(state, "体力至少达到 30 才能开始发行与打歌宣传");
    }

    const release = releaseComeback(state);
    const releasedProject = release.state.projects.activeComeback;
    if (!releasedProject) return failure(state, "发行项目状态异常");

    return {
        state: {
            ...release.state,
            projects: {
                ...release.state.projects,
                activeComeback: {
                    ...releasedProject,
                    promotionEndsAt: addCalendarDays(
                        release.state.time.date,
                        COMEBACK_TASK_RULES.promotion.durationDays,
                    ),
                },
            },
        },
        success: true,
        message: "作品正式发行，进入 30 天打歌宣传期。",
        result: release.result,
    };
}

export function executePromotion(
    state: GameState,
    random: () => number = Math.random,
): ProjectExecution {
    if (state.events.eventQueue.length > 0) return failure(state, "请先处理当前突发事件");
    const project = state.projects.activeComeback;
    if (project?.status !== "promotion" || !project.result || !project.releasedAt ||
        !project.promotionStartedAt || !project.promotionEndsAt) {
        return failure(state, "当前没有可以完成的打歌宣传期");
    }
    const costState = applyStatusCost(state, COMEBACK_TASK_RULES.promotion);
    const advancedState = advanceDays(
        costState,
        COMEBACK_TASK_RULES.promotion.durationDays,
        random,
        { applyNaturalRecovery: false },
    );
    const settlement = settlePromotionPeriod(advancedState);
    const settledProject = settlement.state.projects.activeComeback;

    if (!settledProject?.result || !settledProject.releasedAt ||
        !settledProject.promotionStartedAt || !settledProject.promotionEndsAt) {
        return failure(state, "打歌宣传结算失败");
    }

    const history: ComebackHistoryEntry = {
        id: settledProject.id,
        concept: settledProject.concept,
        conceptId: settledProject.conceptId,
        genre: settledProject.genre,
        genreId: settledProject.genreId,
        visualConcept: settledProject.visualConcept,
        startedAt: copyDate(settledProject.startedAt),
        releasedAt: copyDate(settledProject.releasedAt),
        completedAt: copyDate(settlement.state.time.date),
        promotionStartedAt: copyDate(settledProject.promotionStartedAt),
        promotionEndsAt: copyDate(settledProject.promotionEndsAt),
        performance: copyPerformanceSnapshot(settledProject.performance),
        charismaSnapshot: settledProject.charismaSnapshot
            ? cloneComebackCharismaSnapshot(settledProject.charismaSnapshot)
            : undefined,
        result: copyComebackResult(settledProject.result),
    };
    const nextHistory = [...settlement.state.projects.comebackHistory, history];
    const currentYearCount = nextHistory.filter(
        (entry) => entry.releasedAt.year === settlement.state.time.date.year,
    ).length;

    const completedState: GameState = {
            ...settlement.state,
            time: {
                ...settlement.state.time,
                comebackCount: currentYearCount,
            },
            projects: {
                comebackHistory: nextHistory,
            },
        };
    const identityProposalState = enqueueComebackIdentityProposal(completedState);
    const festivalState = enqueueSummerFestivalForComeback(identityProposalState, history, random);
    const careerEventState = enqueueDeferredCollaborations(festivalState);

    return {
        state: careerEventState,
        success: true,
        message: "30 天打歌宣传期完成，本次回归已写入历史。",
        result: history.result,
    };
}
