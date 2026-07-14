import type {
    CharismaHistoryEntry,
    CharismaKey,
    CharismaShiftRequest,
    CharismaShiftResult,
    CharismaState,
    CharismaVector,
} from "../types/charisma";
import { CHARISMA_KEYS, isCharismaKey } from "../types/charisma";
import type { GameState } from "../types/game";
import type { IdolState } from "../types/idol";
import { clamp } from "../utils/clamp";
import { applyIdentityTransitionAfterCharismaShift } from "./identitySystem";

const VALUE_SCALE = 100;
const MAX_VALUE = 100;
const MAX_SHIFT_PER_STAT = 5;
const MAX_NET_GROWTH_PER_SHIFT = 3;
const MAX_LIFETIME_NET_GROWTH = 30;

export interface CharismaExecution {
    state: GameState;
    result: CharismaShiftResult;
}

type StateWithOptionalCharisma = Pick<GameState, "idol"> & {
    charisma?: CharismaState;
};

function roundTwo(value: number): number {
    return Math.round((value + Number.EPSILON) * VALUE_SCALE) / VALUE_SCALE;
}

function toCents(value: number): number {
    return Math.round(roundTwo(value) * VALUE_SCALE);
}

function fromCents(value: number): number {
    return roundTwo(value / VALUE_SCALE);
}

function emptyVector(): CharismaVector {
    return {
        sexy: 0,
        fresh: 0,
        cute: 0,
        chic: 0,
        elegant: 0,
        quirky: 0,
    };
}

function copyPartialVector(vector: Partial<CharismaVector>): Partial<CharismaVector> {
    return Object.fromEntries(
        Object.entries(vector).map(([key, value]) => [key, roundTwo(value)]),
    ) as Partial<CharismaVector>;
}

export function getCharismaVector(
    idol: Pick<IdolState, CharismaKey>,
): CharismaVector {
    return Object.fromEntries(
        CHARISMA_KEYS.map((key) => [key, roundTwo(clamp(idol[key], 0, MAX_VALUE))]),
    ) as CharismaVector;
}

export function getCharismaTotal(vector: CharismaVector): number {
    return roundTwo(CHARISMA_KEYS.reduce((total, key) => total + vector[key], 0));
}

export function createInitialCharismaState(
    idol: Pick<IdolState, CharismaKey>,
): CharismaState {
    return {
        initialTotal: getCharismaTotal(getCharismaVector(idol)),
        lifetimeNetGrowth: 0,
        history: [],
        identityHistory: [],
    };
}

export function normalizeCharismaState(state: StateWithOptionalCharisma): CharismaState {
    const fallback = createInitialCharismaState(state.idol);
    const current = state.charisma;

    if (!current) return fallback;

    return {
        initialTotal: Number.isFinite(current.initialTotal)
            ? roundTwo(Math.max(0, current.initialTotal))
            : fallback.initialTotal,
        lifetimeNetGrowth: Number.isFinite(current.lifetimeNetGrowth)
            ? roundTwo(clamp(current.lifetimeNetGrowth, 0, MAX_LIFETIME_NET_GROWTH))
            : 0,
        history: Array.isArray(current.history) ? current.history : [],
        currentTrend: current.currentTrend,
        lastIdentityChangedAt: current.lastIdentityChangedAt,
        identityHistory: Array.isArray(current.identityHistory)
            ? current.identityHistory
            : [],
    };
}

export function hasProcessedCharismaOperation(
    state: StateWithOptionalCharisma,
    operationId: string,
): boolean {
    return normalizeCharismaState(state).history.some(
        (entry) => entry.operationId === operationId,
    );
}

function totals(applied: CharismaVector): {
    totalIncrease: number;
    totalDecrease: number;
    netChange: number;
} {
    const totalIncrease = getCharismaTotal(Object.fromEntries(
        CHARISMA_KEYS.map((key) => [key, Math.max(0, applied[key])]),
    ) as CharismaVector);
    const totalDecrease = getCharismaTotal(Object.fromEntries(
        CHARISMA_KEYS.map((key) => [key, Math.max(0, -applied[key])]),
    ) as CharismaVector);

    return {
        totalIncrease,
        totalDecrease,
        netChange: roundTwo(totalIncrease - totalDecrease),
    };
}

function resultFromHistory(entry: CharismaHistoryEntry): CharismaShiftResult {
    const changeTotals = totals(entry.appliedChanges);
    return {
        success: false,
        duplicate: true,
        before: { ...entry.before },
        requestedChanges: { ...entry.requestedChanges },
        appliedChanges: { ...entry.appliedChanges },
        unappliedChanges: { ...entry.unappliedChanges },
        after: { ...entry.after },
        ...changeTotals,
        reachedLimits: CHARISMA_KEYS.filter(
            (key) => entry.after[key] === 0 || entry.after[key] === MAX_VALUE,
        ),
        feedback: ["该魅力变化已经结算，不能重复应用。"],
        error: "重复的operationId",
    };
}

function invalidResult(
    before: CharismaVector,
    request: CharismaShiftRequest,
    error: string,
): CharismaShiftResult {
    return {
        success: false,
        duplicate: false,
        before,
        requestedChanges: { ...request.changes },
        appliedChanges: emptyVector(),
        unappliedChanges: { ...request.changes },
        after: { ...before },
        totalIncrease: 0,
        totalDecrease: 0,
        netChange: 0,
        reachedLimits: [],
        feedback: [error],
        error,
    };
}

function allocatePositiveChanges(
    desiredCents: Record<CharismaKey, number>,
    targetCents: number,
): Record<CharismaKey, number> {
    const allocated = Object.fromEntries(
        CHARISMA_KEYS.map((key) => [key, 0]),
    ) as Record<CharismaKey, number>;
    const desiredTotal = CHARISMA_KEYS.reduce(
        (total, key) => total + desiredCents[key],
        0,
    );

    if (desiredTotal === 0 || targetCents === 0) return allocated;

    const fractions = CHARISMA_KEYS.map((key, index) => {
        const rawShare = desiredCents[key] * targetCents / desiredTotal;
        const baseShare = Math.min(desiredCents[key], Math.floor(rawShare));
        allocated[key] = baseShare;
        return { key, index, fraction: rawShare - Math.floor(rawShare) };
    }).sort((left, right) =>
        right.fraction - left.fraction || left.index - right.index
    );
    let remaining = targetCents - CHARISMA_KEYS.reduce(
        (total, key) => total + allocated[key],
        0,
    );

    while (remaining > 0) {
        const candidate = fractions.find(
            ({ key }) => allocated[key] < desiredCents[key],
        );
        if (!candidate) break;
        allocated[candidate.key] += 1;
        remaining -= 1;
        fractions.push(fractions.shift()!);
    }

    return allocated;
}

export function previewCharismaShift(
    state: StateWithOptionalCharisma,
    request: CharismaShiftRequest,
): CharismaShiftResult {
    const before = getCharismaVector(state.idol);
    const charismaState = normalizeCharismaState(state);
    const duplicateEntry = charismaState.history.find(
        (entry) => entry.operationId === request.operationId,
    );

    if (duplicateEntry) return resultFromHistory(duplicateEntry);
    if (request.operationId.trim().length === 0) {
        return invalidResult(before, request, "operationId不能为空。 ");
    }

    const changeEntries = Object.entries(request.changes);
    if (changeEntries.some(([key, value]) =>
        !isCharismaKey(key) || typeof value !== "number" || !Number.isFinite(value)
    )) {
        return invalidResult(before, request, "魅力变化包含无效字段或数值。 ");
    }

    const requestedChanges = copyPartialVector(request.changes);
    const limitedCents = Object.fromEntries(CHARISMA_KEYS.map((key) => {
        const requested = requestedChanges[key] ?? 0;
        return [key, toCents(clamp(requested, -MAX_SHIFT_PER_STAT, MAX_SHIFT_PER_STAT))];
    })) as Record<CharismaKey, number>;
    const beforeCents = Object.fromEntries(
        CHARISMA_KEYS.map((key) => [key, toCents(before[key])]),
    ) as Record<CharismaKey, number>;
    const appliedCents = Object.fromEntries(
        CHARISMA_KEYS.map((key) => [key, 0]),
    ) as Record<CharismaKey, number>;
    let actualDecreaseCents = 0;

    for (const key of CHARISMA_KEYS) {
        if (limitedCents[key] >= 0) continue;
        const decrease = Math.min(-limitedCents[key], beforeCents[key]);
        appliedCents[key] = -decrease;
        actualDecreaseCents += decrease;
    }

    const desiredPositiveCents = Object.fromEntries(CHARISMA_KEYS.map((key) => [
        key,
        limitedCents[key] > 0
            ? Math.min(limitedCents[key], MAX_VALUE * VALUE_SCALE - beforeCents[key])
            : 0,
    ])) as Record<CharismaKey, number>;
    const boundaryClipped = CHARISMA_KEYS.some((key) =>
        (limitedCents[key] < 0 && -limitedCents[key] > beforeCents[key]) ||
        (limitedCents[key] > 0 &&
            limitedCents[key] > MAX_VALUE * VALUE_SCALE - beforeCents[key])
    );
    const desiredPositiveTotal = CHARISMA_KEYS.reduce(
        (total, key) => total + desiredPositiveCents[key],
        0,
    );
    const remainingLifetimeCents = Math.max(
        0,
        toCents(MAX_LIFETIME_NET_GROWTH - charismaState.lifetimeNetGrowth),
    );
    const netGrowthAllowanceCents = request.allowNetGrowth && request.majorChange
        ? Math.min(MAX_NET_GROWTH_PER_SHIFT * VALUE_SCALE, remainingLifetimeCents)
        : 0;
    const allowedIncreaseCents = actualDecreaseCents + netGrowthAllowanceCents;
    const targetIncreaseCents = Math.min(desiredPositiveTotal, allowedIncreaseCents);
    const allocatedPositive = allocatePositiveChanges(
        desiredPositiveCents,
        targetIncreaseCents,
    );

    for (const key of CHARISMA_KEYS) {
        if (allocatedPositive[key] > 0) appliedCents[key] = allocatedPositive[key];
    }

    const appliedChanges = Object.fromEntries(
        CHARISMA_KEYS.map((key) => [key, fromCents(appliedCents[key])]),
    ) as CharismaVector;
    const after = Object.fromEntries(CHARISMA_KEYS.map((key) => [
        key,
        fromCents(clamp(
            beforeCents[key] + appliedCents[key],
            0,
            MAX_VALUE * VALUE_SCALE,
        )),
    ])) as CharismaVector;
    const unappliedChanges: Partial<CharismaVector> = {};

    for (const key of CHARISMA_KEYS) {
        const requested = requestedChanges[key];
        if (requested === undefined) continue;
        const unapplied = roundTwo(requested - appliedChanges[key]);
        if (unapplied !== 0) unappliedChanges[key] = unapplied;
    }

    const changeTotals = totals(appliedChanges);
    const reachedLimits = CHARISMA_KEYS.filter((key) =>
        (after[key] === 0 || after[key] === MAX_VALUE) &&
        (requestedChanges[key] ?? 0) !== 0
    );
    const feedback: string[] = [];
    const requestedPositiveTotal = CHARISMA_KEYS.reduce(
        (total, key) => total + Math.max(0, toCents(requestedChanges[key] ?? 0)),
        0,
    );

    if (targetIncreaseCents < desiredPositiveTotal && netGrowthAllowanceCents === 0) {
        feedback.push("此次形象调整以重新分配为主，可提升的魅力受到实际下降幅度限制。");
    }
    if (request.allowNetGrowth && !request.majorChange &&
        requestedPositiveTotal > actualDecreaseCents) {
        feedback.push("只有重大职业成长才能带来正向净增长，本次变化按普通形象调整结算。");
    }
    if (changeTotals.netChange > 0) {
        feedback.push("这次重要经历让整体形象表现获得了少量长期成长。");
    }
    if (request.allowNetGrowth && request.majorChange && remainingLifetimeCents <
        MAX_NET_GROWTH_PER_SHIFT * VALUE_SCALE && desiredPositiveTotal > actualDecreaseCents) {
        feedback.push("长期形象成长已接近当前生涯阶段的上限，本次变化主要表现为风格重新分配。");
    }
    if (reachedLimits.length > 0 || boundaryClipped) {
        feedback.push("部分魅力已经接近当前范围边界，未能完整应用预期变化。");
    }
    if (CHARISMA_KEYS.some((key) =>
        Math.abs(requestedChanges[key] ?? 0) > MAX_SHIFT_PER_STAT
    )) {
        feedback.push("单项魅力变化已按每次最多5点的规则缩减。");
    }

    return {
        success: true,
        duplicate: false,
        before,
        requestedChanges,
        appliedChanges,
        unappliedChanges,
        after,
        ...changeTotals,
        reachedLimits,
        feedback,
    };
}

export function recordCharismaHistory(
    state: GameState,
    result: CharismaShiftResult,
    request: CharismaShiftRequest,
): GameState {
    if (!result.success || result.duplicate) return state;
    const charisma = normalizeCharismaState(state);
    const entry: CharismaHistoryEntry = {
        id: `charisma-${charisma.history.length + 1}-${request.operationId}`,
        operationId: request.operationId,
        source: request.source,
        reason: request.reason,
        occurredAt: { ...request.occurredAt },
        before: { ...result.before },
        requestedChanges: { ...result.requestedChanges },
        appliedChanges: { ...result.appliedChanges },
        unappliedChanges: { ...result.unappliedChanges },
        after: { ...result.after },
        netChange: result.netChange,
        identityBefore: state.idol.identity,
        identityAfter: state.idol.identity,
        relatedEventId: request.relatedEventId,
        relatedComebackId: request.relatedComebackId,
    };

    return {
        ...state,
        charisma: {
            ...charisma,
            lifetimeNetGrowth: roundTwo(
                clamp(
                    charisma.lifetimeNetGrowth + Math.max(0, result.netChange),
                    0,
                    MAX_LIFETIME_NET_GROWTH,
                ),
            ),
            history: [...charisma.history, entry],
        },
    };
}

export function applyCharismaShift(
    state: GameState,
    request: CharismaShiftRequest,
): CharismaExecution {
    const result = previewCharismaShift(state, request);
    if (!result.success || result.duplicate) return { state, result };

    const changedState: GameState = {
        ...state,
        idol: {
            ...state.idol,
            ...result.after,
        },
        charisma: normalizeCharismaState(state),
    };

    const recordedState = recordCharismaHistory(changedState, result, request);
    const identityExecution = applyIdentityTransitionAfterCharismaShift(
        recordedState,
        request,
    );

    return {
        state: identityExecution.state,
        result: {
            ...result,
            identityRecommendation: identityExecution.recommendation,
            feedback: [...result.feedback, identityExecution.recommendation.feedback],
        },
    };
}

export function protectCompletedIdolCharisma(
    current: IdolState,
    candidate: IdolState,
): IdolState {
    if (!current.creationCompleted) return candidate;

    return {
        ...candidate,
        ...getCharismaVector(current),
        creationCompleted: true,
    };
}
