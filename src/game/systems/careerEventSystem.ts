import { collaborationPartners } from "../data/collaborationPartners";
import type {
    CareerEventResolution,
    CollaborationFit,
    CollaborationPartner,
    CollaborationStat,
} from "../types/careerEvent";
import type { GameDate } from "../types/date";
import type { CareerEventHistoryEntry, PendingEvent } from "../types/event";
import type { GameState } from "../types/game";
import type { ComebackHistoryEntry } from "../types/project";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";
import { updateFanState } from "./fanSystem";
import { enqueuePendingEvent } from "./eventSystem";
import { updatePublicState } from "./reputationSystem";

const DAYS_PER_MONTH = 30;
const MONTHS_PER_YEAR = 12;
const FESTIVAL_EVENT_ID = "summer_festival_invitation";
const COLLABORATION_EVENT_ID = "year_end_collaboration";
const SUMMER_MONTHS = [6, 7, 8];

function dateIndex(date: GameDate): number {
    return date.year * MONTHS_PER_YEAR * DAYS_PER_MONTH +
        (date.month - 1) * DAYS_PER_MONTH + date.day - 1;
}

function rangesOverlap(startA: number, endA: number, startB: number, endB: number): boolean {
    return startA <= endB && startB <= endA;
}

function addDays(date: GameDate, days: number): GameDate {
    const index = dateIndex(date) + days;
    return {
        year: Math.floor(index / (MONTHS_PER_YEAR * DAYS_PER_MONTH)),
        month: Math.floor((index % (MONTHS_PER_YEAR * DAYS_PER_MONTH)) / DAYS_PER_MONTH) + 1,
        day: (index % DAYS_PER_MONTH) + 1,
    };
}

export function promotionOverlapsSummer(history: ComebackHistoryEntry): boolean {
    const promotionStart = dateIndex(history.promotionStartedAt);
    const promotionEnd = dateIndex(history.promotionEndsAt);

    for (let year = history.promotionStartedAt.year; year <= history.promotionEndsAt.year; year += 1) {
        const summerStart = dateIndex({ year, month: 6, day: 1 });
        const summerEnd = dateIndex({ year, month: 8, day: 30 });
        if (rangesOverlap(promotionStart, promotionEnd, summerStart, summerEnd)) return true;
    }

    return false;
}

export function calculateFestivalInvitationChance(history: ComebackHistoryEntry): number {
    const stagePerformance = history.performance?.stagePerformance ?? 0;
    const stageBonus = clamp((stagePerformance - 70) / 20 * 0.1, 0, 0.1);
    const resultBonus = {
        flop: 0,
        average: 0.03,
        success: 0.07,
        hit: 0.1,
    }[history.result.chartPerformance];

    return Math.round(clamp(0.7 + stageBonus + resultBonus, 0.7, 0.9) * 100) / 100;
}

function hasCareerResolution(
    state: GameState,
    type: CareerEventHistoryEntry["eventType"],
    predicate: (entry: CareerEventHistoryEntry) => boolean,
): boolean {
    return state.events.careerHistory.some(
        (entry) => entry.eventType === type && predicate(entry),
    );
}

function hasQueuedCareerEvent(state: GameState, queueId: string): boolean {
    return state.events.eventQueue.some((entry) => entry.queueId === queueId);
}

export interface CareerEventEligibilityDiagnostic {
    eventId: string;
    checkedAt: GameDate;
    eligible: boolean;
    unmetConditions: string[];
    blockedByAnnualLimit: boolean;
    alreadyQueued: boolean;
    deferredByPromotion: boolean;
    probability?: number;
}

function festivalResolvedInYear(state: GameState, year: number): boolean {
    return hasCareerResolution(state, "festival", (entry) => entry.year === year);
}

function canCreateFestivalInstance(state: GameState, year: number): boolean {
    return !festivalResolvedInYear(state, year) &&
        !hasQueuedCareerEvent(state, `career:festival:${year}`);
}

function markFestivalInvitation(
    state: GameState,
    historyId: string,
    received: boolean,
): GameState {
    return {
        ...state,
        projects: {
            ...state.projects,
            comebackHistory: state.projects.comebackHistory.map((item) =>
                item.id === historyId
                    ? {
                        ...item,
                        festivalInvitationRolled: true,
                        festivalInvitationReceived: received,
                    }
                    : item),
        },
    };
}

function enqueueFestivalInstance(
    state: GameState,
    history: ComebackHistoryEntry,
    year: number,
    triggeredAt: GameDate = state.time.date,
): GameState {
    if (!canCreateFestivalInstance(state, year)) return state;
    const markedState = markFestivalInvitation(state, history.id, true);
    return enqueuePendingEvent(markedState, {
        queueId: `career:festival:${year}`,
        eventId: FESTIVAL_EVENT_ID,
        kind: "festival",
        priority: 2,
        triggeredAt: { ...triggeredAt },
        relatedComebackId: history.id,
        year,
    });
}

export function diagnoseSummerFestivalEligibility(
    state: GameState,
): CareerEventEligibilityDiagnostic {
    const year = state.time.date.year;
    const queueId = `career:festival:${year}`;
    const latestComeback = state.projects.comebackHistory.at(-1);
    const unmetConditions: string[] = [];
    if (!SUMMER_MONTHS.includes(state.time.date.month)) unmetConditions.push("当前不在6月至8月音乐节检查期");
    if (!state.idol.creationCompleted) unmetConditions.push("角色创建尚未完成");
    if (!latestComeback) unmetConditions.push("尚无已完成的回归作品可用于音乐节舞台");
    return {
        eventId: FESTIVAL_EVENT_ID,
        checkedAt: { ...state.time.date },
        eligible: unmetConditions.length === 0 && canCreateFestivalInstance(state, year),
        unmetConditions,
        blockedByAnnualLimit: festivalResolvedInYear(state, year),
        alreadyQueued: hasQueuedCareerEvent(state, queueId),
        deferredByPromotion: state.projects.activeComeback?.status === "promotion",
        probability: latestComeback ? Math.min(0.65, calculateFestivalInvitationChance(latestComeback) * 0.65) : undefined,
    };
}

export function diagnoseDecemberCollaborationEligibility(
    state: GameState,
): CareerEventEligibilityDiagnostic {
    const year = state.time.date.year;
    const queueId = `career:collaboration:${year}`;
    const resolved = hasCareerResolution(state, "collaboration", (entry) => entry.year === year);
    const unmetConditions: string[] = [];
    if (state.time.date.month !== 12) unmetConditions.push("当前不是12月年末舞台检查期");
    if (!state.idol.creationCompleted) unmetConditions.push("角色创建尚未完成");
    return {
        eventId: COLLABORATION_EVENT_ID,
        checkedAt: { ...state.time.date },
        eligible: unmetConditions.length === 0 && !resolved && !hasQueuedCareerEvent(state, queueId),
        unmetConditions,
        blockedByAnnualLimit: resolved,
        alreadyQueued: hasQueuedCareerEvent(state, queueId),
        deferredByPromotion: state.events.deferredCollaborationYears.includes(year) ||
            state.projects.activeComeback?.status === "promotion",
    };
}

export function enqueueSummerFestivalAtMonthBoundary(
    state: GameState,
    random: () => number = Math.random,
): GameState {
    const diagnostic = diagnoseSummerFestivalEligibility(state);
    if (!diagnostic.eligible || random() >= (diagnostic.probability ?? 0)) return state;
    const history = state.projects.comebackHistory.at(-1);
    if (!history) return state;
    const year = state.time.date.year;
    return enqueueFestivalInstance(state, history, year);
}

/** 8月随机检查全部落空后，在进入9月的唯一月界执行年度保底。 */
export function guaranteeSummerFestivalAtSeasonEnd(state: GameState): GameState {
    if (state.time.date.month !== 9 || state.time.date.day !== 1 ||
        !state.idol.creationCompleted) return state;
    const year = state.time.date.year;
    const history = state.projects.comebackHistory.at(-1);
    if (!history || !canCreateFestivalInstance(state, year)) return state;
    return enqueueFestivalInstance(state, history, year, {
        year,
        month: 8,
        day: 30,
    });
}

export function enqueueSummerFestivalForComeback(
    state: GameState,
    history: ComebackHistoryEntry,
    random: () => number = Math.random,
): GameState {
    const storedHistory = state.projects.comebackHistory.find(
        (item) => item.id === history.id,
    ) ?? history;
    const invitationYear = storedHistory.promotionEndsAt.year;
    const queueId = `career:festival:${invitationYear}`;
    const alreadyResolved = hasCareerResolution(
        state,
        "festival",
        (entry) => entry.year === invitationYear,
    );

    if (!promotionOverlapsSummer(storedHistory) || storedHistory.festivalInvitationRolled ||
        storedHistory.festivalEventResolved ||
        alreadyResolved || hasQueuedCareerEvent(state, queueId)) {
        return state;
    }

    const seasonHasEnded = dateIndex(state.time.date) >= dateIndex({
        year: invitationYear,
        month: 9,
        day: 1,
    });
    const invited = seasonHasEnded || random() < calculateFestivalInvitationChance(storedHistory);
    const rolledState: GameState = {
        ...state,
        projects: {
            ...state.projects,
            comebackHistory: state.projects.comebackHistory.map((item) =>
                item.id === history.id
                    ? {
                        ...item,
                        festivalInvitationRolled: true,
                        festivalInvitationReceived: invited,
                    }
                    : item),
        },
    };

    if (!invited) return rolledState;
    return enqueueFestivalInstance(rolledState, storedHistory, invitationYear);
}

export function enqueueDecemberCollaboration(state: GameState): GameState {
    const year = state.time.date.year;
    const queueId = `career:collaboration:${year}`;
    const alreadyResolved = hasCareerResolution(
        state,
        "collaboration",
        (entry) => entry.year === year,
    );

    if (state.time.date.month !== 12 || !state.idol.creationCompleted ||
        alreadyResolved || hasQueuedCareerEvent(state, queueId)) {
        return state;
    }

    if (state.projects.activeComeback?.status === "promotion") {
        if (state.events.deferredCollaborationYears.includes(year)) return state;
        return {
            ...state,
            events: {
                ...state.events,
                deferredCollaborationYears: [...state.events.deferredCollaborationYears, year],
            },
        };
    }

    return enqueuePendingEvent(state, {
        queueId,
        eventId: COLLABORATION_EVENT_ID,
        kind: "collaboration",
        priority: 2,
        triggeredAt: { ...state.time.date },
        year,
    });
}

export function enqueueDeferredCollaborations(state: GameState): GameState {
    let nextState = state;

    for (const year of state.events.deferredCollaborationYears) {
        const queueId = `career:collaboration:${year}`;
        const resolved = hasCareerResolution(
            nextState,
            "collaboration",
            (entry) => entry.year === year,
        );

        if (!resolved && !hasQueuedCareerEvent(nextState, queueId)) {
            nextState = enqueuePendingEvent(nextState, {
                queueId,
                eventId: COLLABORATION_EVENT_ID,
                kind: "collaboration",
                priority: 2,
                triggeredAt: { ...nextState.time.date },
                year,
            });
        }
    }

    return nextState;
}

function idolStat(state: GameState, stat: CollaborationStat): number {
    return state.idol[stat];
}

function average(values: number[]): number {
    return values.length === 0
        ? 0
        : values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function calculateCollaborationFit(
    state: GameState,
    partner: CollaborationPartner,
): CollaborationFit {
    const complement = average(partner.desiredPlayerStats.map((stat) => idolStat(state, stat)));
    const playerCore = average([
        state.idol.vocal,
        state.idol.dance,
        state.idol.rap,
        state.idol.stagePerformance,
        state.idol.creativity,
    ]);
    const identityFit = partner.compatibleIdentities.includes(state.idol.identity) ? 100 : 55;
    const coordination = average(
        Object.entries(partner.partnerVector).map(([stat, partnerValue]) => {
            const playerValue = idolStat(state, stat as CollaborationStat);
            return 100 - Math.abs(playerValue - (100 - (partnerValue ?? 0)));
        }),
    );
    const fitScore = Math.round(
        complement * 0.45 + playerCore * 0.25 + identityFit * 0.2 + coordination * 0.1,
    );
    const fitLabel = fitScore >= 85
        ? "高度契合"
        : fitScore >= 70
            ? "良好契合"
            : fitScore >= 55
                ? "普通契合"
                : "需要磨合";

    return {
        fitScore: Math.max(0, Math.min(100, fitScore)),
        fitLabel,
        reason: partner.fitReason,
    };
}

function removeQueueHead(state: GameState): GameState {
    return {
        ...state,
        events: {
            ...state.events,
            eventQueue: state.events.eventQueue.slice(1),
        },
    };
}

function addCareerHistory(
    state: GameState,
    pending: PendingEvent,
    choice: string,
    result: string,
    partnerId?: string,
    resolvedAfterDays = 0,
): GameState {
    const entry: CareerEventHistoryEntry = {
        eventId: pending.eventId,
        eventType: pending.kind === "festival" ? "festival" : "collaboration",
        year: pending.year ?? pending.triggeredAt.year,
        triggeredAt: { ...pending.triggeredAt },
        resolvedAt: addDays(state.time.date, resolvedAfterDays),
        choice,
        result,
        relatedComebackId: pending.relatedComebackId,
        partnerId,
    };

    const projects = pending.kind === "festival" && pending.relatedComebackId
        ? {
            ...state.projects,
            comebackHistory: state.projects.comebackHistory.map((item) =>
                item.id === pending.relatedComebackId
                    ? { ...item, festivalEventResolved: true }
                    : item),
        }
        : state.projects;

    return {
        ...state,
        projects,
        events: {
            ...state.events,
            careerHistory: [...state.events.careerHistory, entry],
            deferredCollaborationYears: state.events.deferredCollaborationYears.filter(
                (year) => year !== entry.year,
            ),
        },
    };
}

function resolveFestival(state: GameState, pending: PendingEvent, choiceId: string): CareerEventResolution {
    if (choiceId === "decline") {
        const feedback = "团队选择集中恢复并筹备后续活动。";
        const declined = addCareerHistory(removeQueueHead(state), pending, choiceId, feedback);
        return { state: declined, durationDays: 0, feedback };
    }

    if (choiceId !== "accept") throw new Error("音乐节选项无效");
    const comeback = state.projects.comebackHistory.find(
        (entry) => entry.id === pending.relatedComebackId,
    );
    if (!comeback) throw new Error("音乐节关联回归不存在");

    const chartScore = {
        flop: 40,
        average: 60,
        success: 80,
        hit: 100,
    }[comeback.result.chartPerformance];
    const summerFit = ["Dance Pop", "EDM"].includes(comeback.genre) ||
        ["Y2K Youth", "Fresh Youth"].includes(comeback.concept) ? 90 : 60;
    const performance = comeback.performance;
    const score = Math.round(
        (performance?.stagePerformance ?? state.idol.stagePerformance) * 0.35 +
        (performance?.dance ?? state.idol.dance) * 0.25 +
        chartScore * 0.25 + summerFit * 0.15,
    );
    const casualFansGain = Math.round(1000 + score * 50);
    const feedback = `音乐节舞台完成，综合表现 ${score} 分，获得新的大众关注。`;
    const changedState: GameState = {
        ...state,
        idol: {
            ...state.idol,
            energy: modifyStat(state.idol.energy, -12),
            stress: modifyStat(state.idol.stress, 6),
            motivation: modifyStat(state.idol.motivation, 5),
        },
        fans: updateFanState(state.fans, {
            casualFans: state.fans.casualFans + casualFansGain,
        }),
        public: updatePublicState(state.public, {
            mediaAttention: modifyStat(state.public.mediaAttention, 3 + score * 0.1),
            publicReputation: modifyStat(state.public.publicReputation, score / 25),
        }),
    };
    const recorded = addCareerHistory(
        removeQueueHead(changedState),
        pending,
        choiceId,
        feedback,
        undefined,
        3,
    );
    return { state: recorded, durationDays: 3, feedback };
}

function resolveCollaboration(
    state: GameState,
    pending: PendingEvent,
    choiceId: string,
): CareerEventResolution {
    if (choiceId === "decline") {
        const feedback = "团队婉拒了合作邀请，将精力留给下一阶段规划。";
        const declined = addCareerHistory(removeQueueHead(state), pending, choiceId, feedback);
        return { state: declined, durationDays: 0, feedback };
    }

    const partner = collaborationPartners.find((item) => item.id === choiceId);
    if (!partner) throw new Error("合作对象无效");
    const fit = calculateCollaborationFit(state, partner);
    const casualGain = Math.round(800 + fit.fitScore * 35);
    const talentGain = Math.round(400 + fit.fitScore * 20);
    const feedback = `与 ${partner.name} 的年末舞台完成，${fit.fitLabel}（${fit.fitScore}分）。`;
    const changedState: GameState = {
        ...state,
        idol: {
            ...state.idol,
            energy: modifyStat(state.idol.energy, -15),
            stress: modifyStat(state.idol.stress, 8),
            motivation: modifyStat(state.idol.motivation, 6),
        },
        fans: updateFanState(state.fans, {
            casualFans: state.fans.casualFans + casualGain,
            talentFans: state.fans.talentFans + talentGain,
        }),
        public: updatePublicState(state.public, {
            mediaAttention: modifyStat(state.public.mediaAttention, fit.fitScore / 12),
            publicReputation: modifyStat(state.public.publicReputation, fit.fitScore / 30),
        }),
    };
    const recorded = addCareerHistory(
        removeQueueHead(changedState),
        pending,
        choiceId,
        feedback,
        partner.id,
        3,
    );
    return { state: recorded, durationDays: 3, feedback };
}

export function resolveCareerEvent(state: GameState, choiceId: string): CareerEventResolution {
    const pending = state.events.eventQueue[0];
    if (!pending || pending.kind === "random") throw new Error("当前没有职业事件可处理");

    return pending.kind === "festival"
        ? resolveFestival(state, pending, choiceId)
        : resolveCollaboration(state, pending, choiceId);
}
