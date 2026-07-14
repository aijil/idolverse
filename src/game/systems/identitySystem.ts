import {
    CHARISMA_KEYS,
    type CharismaKey,
    type CharismaShiftRequest,
    type CharismaState,
} from "../types/charisma";
import type { GameDate } from "../types/date";
import type { GameState } from "../types/game";
import type { IdolState } from "../types/idol";
import type {
    CharismaTendency,
    IdentityAnalysis,
    IdentityChangeType,
    IdentityHistoryEntry,
    IdentityId,
    IdentityScores,
    IdentityTransitionRecommendation,
    IdentityTrend,
} from "../types/identity";
import {
    getIdentityProfile,
    IDENTITY_ORDER,
    identityProfiles,
} from "../data/identityProfiles";
import { resolveIdentityId } from "../data/identityCompatibility";

export const IDENTITY_DIRECT_SWITCH_GAP = 8;
export const IDENTITY_TREND_SWITCH_GAP = 4;
export const IDENTITY_REQUIRED_MAJOR_SIGNALS = 2;
export const IDENTITY_SWITCH_COOLDOWN_DAYS = 180;
export const IDENTITY_TREND_VALID_DAYS = 360;

const CHARISMA_LABELS: Record<CharismaKey, string> = {
    sexy: "性感",
    fresh: "清新",
    cute: "可爱",
    chic: "都市",
    elegant: "典雅",
    quirky: "独特",
};

export interface IdentityTransitionExecution {
    state: GameState;
    recommendation: IdentityTransitionRecommendation;
}

function roundTwo(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function gameDateToTotalDays(date: GameDate): number {
    return date.year * 360 + (date.month - 1) * 30 + (date.day - 1);
}

export function daysBetweenGameDates(from: GameDate, to: GameDate): number {
    return gameDateToTotalDays(to) - gameDateToTotalDays(from);
}

export function calculateIdentityScores(
    idol: Pick<IdolState, CharismaKey>,
): IdentityScores {
    return Object.fromEntries(IDENTITY_ORDER.map((identityId) => {
        const profile = identityProfiles[identityId];
        const score = Object.entries(profile.charismaWeights).reduce(
            (total, [key, weight]) => total + idol[key as CharismaKey] * weight,
            0,
        );
        return [identityId, roundTwo(score)];
    })) as IdentityScores;
}

export function getLeadingIdentity(idol: Pick<IdolState, CharismaKey>): {
    identityId: IdentityId;
    score: number;
} {
    const scores = calculateIdentityScores(idol);
    const identityId = [...IDENTITY_ORDER].sort(
        (left, right) => scores[right] - scores[left],
    )[0];
    return { identityId, score: scores[identityId] };
}

function currentIdentityId(idol: IdolState): IdentityId {
    return resolveIdentityId(idol) ?? getLeadingIdentity(idol).identityId;
}

export function getCurrentIdentityScore(idol: IdolState): number {
    const identityId = currentIdentityId(idol);
    return calculateIdentityScores(idol)[identityId];
}

export function getIdentityScoreGap(
    idol: IdolState,
    formalIdentityId: IdentityId = currentIdentityId(idol),
): {
    candidateIdentityId: IdentityId;
    candidateScore: number;
    currentScore: number;
    gap: number;
} {
    const scores = calculateIdentityScores(idol);
    const leading = getLeadingIdentity(idol);
    const currentScore = scores[formalIdentityId];
    return {
        candidateIdentityId: leading.identityId,
        candidateScore: leading.score,
        currentScore,
        gap: roundTwo(leading.score - currentScore),
    };
}

function charismaTendencies(idol: Pick<IdolState, CharismaKey>): [CharismaTendency, CharismaTendency] {
    const tendencies = CHARISMA_KEYS.map((key, index) => ({
        key,
        label: CHARISMA_LABELS[key],
        value: roundTwo(idol[key]),
        index,
    })).sort((left, right) => right.value - left.value || left.index - right.index);

    return [tendencies[0], tendencies[1]];
}

export function calculateIdentityAnalysis(idol: IdolState): IdentityAnalysis {
    const scores = calculateIdentityScores(idol);
    const formalIdentityId = currentIdentityId(idol);
    const leading = getLeadingIdentity(idol);
    const currentScore = scores[formalIdentityId];

    return {
        scores,
        currentIdentityId: formalIdentityId,
        currentScore,
        leadingIdentityId: leading.identityId,
        leadingScore: leading.score,
        scoreGap: roundTwo(leading.score - currentScore),
        charismaTendencies: charismaTendencies(idol),
    };
}

export function getIdentityCooldownRemainingDays(
    charisma: CharismaState,
    at: GameDate,
): number {
    if (!charisma.lastIdentityChangedAt) return 0;
    const elapsed = daysBetweenGameDates(charisma.lastIdentityChangedAt, at);
    return Math.max(0, IDENTITY_SWITCH_COOLDOWN_DAYS - elapsed);
}

function copyDate(date: GameDate): GameDate {
    return { ...date };
}

function trendIsValid(trend: IdentityTrend, at: GameDate): boolean {
    const elapsed = daysBetweenGameDates(trend.firstSignaledAt, at);
    return elapsed >= 0 && elapsed <= IDENTITY_TREND_VALID_DAYS;
}

function nextTrend(
    current: IdentityTrend | undefined,
    candidateIdentityId: IdentityId,
    at: GameDate,
): IdentityTrend {
    if (current && current.candidateIdentityId === candidateIdentityId &&
        trendIsValid(current, at)) {
        return {
            ...current,
            majorSignals: current.majorSignals + 1,
            lastSignaledAt: copyDate(at),
        };
    }

    return {
        candidateIdentityId,
        majorSignals: 1,
        firstSignaledAt: copyDate(at),
        lastSignaledAt: copyDate(at),
    };
}

function patchCharismaHistoryIdentity(
    charisma: CharismaState,
    operationId: string,
    identityAfter: string,
): CharismaState {
    return {
        ...charisma,
        history: charisma.history.map((entry) =>
            entry.operationId === operationId
                ? { ...entry, identityAfter }
                : entry
        ),
    };
}

function switchIdentity(
    state: GameState,
    request: CharismaShiftRequest,
    analysis: IdentityAnalysis,
    changeType: IdentityChangeType,
): IdentityTransitionExecution {
    const fromIdentityId = analysis.currentIdentityId;
    const toIdentityId = analysis.leadingIdentityId;
    const profile = getIdentityProfile(toIdentityId);
    const historyEntry: IdentityHistoryEntry = {
        id: `identity-${state.charisma.identityHistory.length + 1}-${request.operationId}`,
        fromIdentityId,
        toIdentityId,
        changedAt: copyDate(request.occurredAt),
        reason: request.reason,
        triggeringOperationId: request.operationId,
        scoreBefore: analysis.currentScore,
        scoreAfter: analysis.leadingScore,
        changeType,
    };
    const feedback = `这次重要转型使你的正式公众定位由 ${getIdentityProfile(fromIdentityId).displayName} 转向 ${profile.displayName}。`;
    const charisma = patchCharismaHistoryIdentity(
        {
            ...state.charisma,
            currentTrend: undefined,
            lastIdentityChangedAt: copyDate(request.occurredAt),
            identityHistory: [...state.charisma.identityHistory, historyEntry],
        },
        request.operationId,
        profile.displayName,
    );

    return {
        state: {
            ...state,
            idol: {
                ...state.idol,
                identityId: toIdentityId,
                identity: profile.displayName,
                brandIdentity: profile.displayName,
            },
            charisma,
        },
        recommendation: {
            status: "switched",
            currentIdentityId: toIdentityId,
            candidateIdentityId: toIdentityId,
            currentScore: analysis.currentScore,
            candidateScore: analysis.leadingScore,
            scoreGap: analysis.scoreGap,
            majorSignals: 0,
            cooldownRemainingDays: IDENTITY_SWITCH_COOLDOWN_DAYS,
            switched: true,
            changeType,
            feedback,
        },
    };
}

export function applyIdentityTransitionAfterCharismaShift(
    state: GameState,
    request: CharismaShiftRequest,
): IdentityTransitionExecution {
    const analysis = calculateIdentityAnalysis(state.idol);
    const cooldownRemainingDays = getIdentityCooldownRemainingDays(
        state.charisma,
        request.occurredAt,
    );

    if (analysis.leadingIdentityId === analysis.currentIdentityId) {
        return {
            state: {
                ...state,
                charisma: {
                    ...state.charisma,
                    currentTrend: undefined,
                },
            },
            recommendation: {
                status: "stable",
                currentIdentityId: analysis.currentIdentityId,
                candidateIdentityId: analysis.leadingIdentityId,
                currentScore: analysis.currentScore,
                candidateScore: analysis.leadingScore,
                scoreGap: 0,
                majorSignals: 0,
                cooldownRemainingDays,
                switched: false,
                feedback: "当前魅力结构仍然支持现有正式定位。",
            },
        };
    }

    if (request.majorChange && analysis.scoreGap >= IDENTITY_DIRECT_SWITCH_GAP &&
        cooldownRemainingDays === 0) {
        return switchIdentity(state, request, analysis, "immediate");
    }

    let trend = state.charisma.currentTrend;
    if (request.majorChange) {
        trend = nextTrend(trend, analysis.leadingIdentityId, request.occurredAt);
        if (trend.majorSignals >= IDENTITY_REQUIRED_MAJOR_SIGNALS &&
            analysis.scoreGap >= IDENTITY_TREND_SWITCH_GAP && cooldownRemainingDays === 0) {
            return switchIdentity(
                { ...state, charisma: { ...state.charisma, currentTrend: trend } },
                request,
                analysis,
                "accumulated_trend",
            );
        }
    } else if (trend && !trendIsValid(trend, request.occurredAt)) {
        trend = undefined;
    }

    const status = cooldownRemainingDays > 0 ? "cooldown" : "trend";
    const majorSignals = trend?.candidateIdentityId === analysis.leadingIdentityId
        ? trend.majorSignals
        : 0;
    const profile = getIdentityProfile(analysis.leadingIdentityId);
    const feedback = cooldownRemainingDays > 0
        ? `当前形象正在向 ${profile.displayName} 发展，但正式定位仍处于切换冷却期。`
        : `你的公众形象正在逐渐向 ${profile.displayName} 方向移动，但目前正式定位保持不变。`;

    return {
        state: {
            ...state,
            charisma: {
                ...state.charisma,
                currentTrend: trend,
            },
        },
        recommendation: {
            status,
            currentIdentityId: analysis.currentIdentityId,
            candidateIdentityId: analysis.leadingIdentityId,
            currentScore: analysis.currentScore,
            candidateScore: analysis.leadingScore,
            scoreGap: analysis.scoreGap,
            majorSignals,
            cooldownRemainingDays,
            switched: false,
            feedback,
        },
    };
}
