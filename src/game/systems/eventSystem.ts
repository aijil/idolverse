import { events } from "../data/events";
import type { EventHistoryEntry, GameEvent, PendingEvent } from "../types/event";
import type { EventChoice, EventEffects } from "../types/eventChoice";
import type { GameState } from "../types/game";
import type { CharismaShiftRequest, CharismaShiftResult, CharismaVector } from "../types/charisma";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";
import { updateFanState } from "./fanSystem";
import { updatePublicState } from "./reputationSystem";
import { normalizeResourceState } from "./resourceSystem";
import { CHARISMA_KEYS, isCharismaKey } from "../types/charisma";
import { applyCharismaShift, previewCharismaShift } from "./charismaSystem";
import { calculateConceptFit } from "./comebackSystem";
import { concepts } from "../comeback";
import { calculateIdentityScores } from "./identitySystem";

const MONTHLY_EVENT_CHANCE = 0.3;
const MAX_RELEASE_EVENTS = 2;
const BRAND_EVENT_IDS = ["brand_invitation", "long_term_brand_partnership"] as const;
const BRAND_MUTUAL_EXCLUSION_MONTHS = 3;

export interface EventCheckResult {
    state: GameState;
    triggeredEvents: GameEvent[];
}

export interface EventChoiceResult {
    state: GameState;
    event: GameEvent;
    choice: EventChoice;
    durationDays: number;
    charismaResult?: CharismaShiftResult;
}

export interface StressRiskProfile {
    level: "stable" | "elevated" | "high" | "critical";
    negativeEventProbabilityModifier: number;
}

export function getStressRiskProfile(stress: number): StressRiskProfile {
    const normalizedStress = clamp(stress, 0, 100);

    if (normalizedStress >= 90) {
        return { level: "critical", negativeEventProbabilityModifier: 0.3 };
    }

    if (normalizedStress >= 80) {
        return { level: "high", negativeEventProbabilityModifier: 0.15 };
    }

    if (normalizedStress >= 70) {
        return { level: "elevated", negativeEventProbabilityModifier: 0.05 };
    }

    return { level: "stable", negativeEventProbabilityModifier: 0 };
}

function monthIndex(year: number, month: number): number {
    return year * 12 + month;
}

function totalFans(state: GameState): number {
    return (
        state.fans.coreFans +
        state.fans.casualFans +
        state.fans.talentFans +
        state.fans.visualFans
    );
}

function meetsConditions(state: GameState, event: GameEvent): boolean {
    const condition = event.condition;
    const performance = (
        state.projects.activeComeback?.result ??
        state.projects.comebackHistory.at(-1)?.result
    )?.chartPerformance;

    return !(
        (condition.minReputation !== undefined &&
            state.public.publicReputation < condition.minReputation) ||
        (condition.minMediaAttention !== undefined &&
            state.public.mediaAttention < condition.minMediaAttention) ||
        (condition.minStress !== undefined && state.idol.stress < condition.minStress) ||
        (condition.maxStress !== undefined && state.idol.stress > condition.maxStress) ||
        (condition.minFans !== undefined && totalFans(state) < condition.minFans) ||
        (condition.minDance !== undefined && state.idol.dance < condition.minDance) ||
        (condition.minLuxuryTrend !== undefined &&
            state.world.marketTrend.Luxury < condition.minLuxuryTrend) ||
        (condition.minCompletedComebacks !== undefined &&
            state.projects.comebackHistory.length < condition.minCompletedComebacks) ||
        (condition.minVarietyRecordingsThisMonth !== undefined &&
            state.engagement.varietyRecordingsThisMonth <
                condition.minVarietyRecordingsThisMonth) ||
        (condition.comebackPerformance !== undefined &&
            (!performance || !condition.comebackPerformance.includes(performance)))
    );
}

function conditionFailures(state: GameState, event: GameEvent): string[] {
    const failures: string[] = [];
    const condition = event.condition;
    const performance = (
        state.projects.activeComeback?.result ?? state.projects.comebackHistory.at(-1)?.result
    )?.chartPerformance;
    if (condition.minReputation !== undefined && state.public.publicReputation < condition.minReputation) failures.push(`公众评价不足${condition.minReputation}`);
    if (condition.minMediaAttention !== undefined && state.public.mediaAttention < condition.minMediaAttention) failures.push(`媒体关注不足${condition.minMediaAttention}`);
    if (condition.minStress !== undefined && state.idol.stress < condition.minStress) failures.push(`压力未达到${condition.minStress}`);
    if (condition.maxStress !== undefined && state.idol.stress > condition.maxStress) failures.push(`压力超过${condition.maxStress}`);
    if (condition.minFans !== undefined && totalFans(state) < condition.minFans) failures.push(`总粉丝不足${condition.minFans}`);
    if (condition.minDance !== undefined && state.idol.dance < condition.minDance) failures.push(`舞蹈不足${condition.minDance}`);
    if (condition.minLuxuryTrend !== undefined && state.world.marketTrend.Luxury < condition.minLuxuryTrend) failures.push(`Luxury趋势不足${condition.minLuxuryTrend}`);
    if (condition.minCompletedComebacks !== undefined && state.projects.comebackHistory.length < condition.minCompletedComebacks) failures.push(`已完成回归不足${condition.minCompletedComebacks}`);
    if (condition.minVarietyRecordingsThisMonth !== undefined && state.engagement.varietyRecordingsThisMonth < condition.minVarietyRecordingsThisMonth) failures.push(`本月综艺不足${condition.minVarietyRecordingsThisMonth}`);
    if (condition.comebackPerformance !== undefined && (!performance || !condition.comebackPerformance.includes(performance))) failures.push("最近回归成绩不符合要求");
    return failures;
}

function occurrencesInYear(state: GameState, eventId: string, year: number): number {
    return state.events.history.filter((entry) =>
        entry.eventId === eventId && entry.year === year
    ).length;
}

function annualFrequencyAvailable(state: GameState, event: GameEvent): boolean {
    const annualMaximum = event.id === "variety_contrast_viral" ? 2 :
        [
            "comeback_identity_direction",
            "long_term_brand_partnership",
            "public_image_pressure",
        ].includes(event.id) ? 1 : undefined;

    return annualMaximum === undefined ||
        occurrencesInYear(state, event.id, state.time.date.year) < annualMaximum;
}

function isOffCooldown(state: GameState, event: GameEvent): boolean {
    const occurrences = state.events.history.filter((entry) => entry.eventId === event.id);

    if (!event.repeatable && occurrences.length > 0) return false;

    const latest = occurrences.at(-1);
    if (!latest) return true;

    const elapsedMonths =
        monthIndex(state.time.currentYear, state.time.currentMonth) -
        monthIndex(latest.year, latest.month);

    return elapsedMonths >= event.cooldown;
}

function brandMutualExclusionAvailable(state: GameState, event: GameEvent): boolean {
    if (!BRAND_EVENT_IDS.includes(event.id as typeof BRAND_EVENT_IDS[number])) return true;
    if (state.events.eventQueue.some((pending) =>
        pending.kind === "random" && BRAND_EVENT_IDS.includes(
            pending.eventId as typeof BRAND_EVENT_IDS[number],
        )
    )) return false;
    const latest = state.events.history
        .filter((entry) => BRAND_EVENT_IDS.includes(
            entry.eventId as typeof BRAND_EVENT_IDS[number],
        ))
        .at(-1);
    if (!latest) return true;
    return monthIndex(state.time.date.year, state.time.date.month) -
        monthIndex(latest.year, latest.month) >= BRAND_MUTUAL_EXCLUSION_MONTHS;
}

export interface EventEligibilityDiagnostic {
    eventId: string;
    checkedAt: { year: number; month: number; day: number };
    eligible: boolean;
    unmetConditions: string[];
    blockedByCooldown: boolean;
    blockedByAnnualLimit: boolean;
    blockedByBrandWindow: boolean;
    alreadyQueued: boolean;
    probability: number;
}

export function diagnoseEventEligibility(
    state: GameState,
    eventId: string,
): EventEligibilityDiagnostic {
    const event = events.find((item) => item.id === eventId);
    if (!event) throw new Error(`事件定义不存在：${eventId}`);
    const unmetConditions = conditionFailures(state, event);
    const blockedByCooldown = !isOffCooldown(state, event);
    const blockedByAnnualLimit = !annualFrequencyAvailable(state, event);
    const blockedByBrandWindow = !brandMutualExclusionAvailable(state, event);
    const alreadyQueued = state.events.eventQueue.some(
        (pending) => pending.kind === "random" && pending.eventId === event.id,
    );
    return {
        eventId,
        checkedAt: { ...state.time.date },
        eligible: unmetConditions.length === 0 && !blockedByCooldown &&
            !blockedByAnnualLimit && !blockedByBrandWindow && !alreadyQueued,
        unmetConditions,
        blockedByCooldown,
        blockedByAnnualLimit,
        blockedByBrandWindow,
        alreadyQueued,
        probability: calculateEventProbability(state, event),
    };
}

export function calculateEventProbability(state: GameState, event: GameEvent): number {
    let probability = event.probability;

    if (event.type === "negative") {
        probability += getStressRiskProfile(
            state.idol.stress,
        ).negativeEventProbabilityModifier;
    }

    if (event.id === "viral_fancam") {
        if (state.idol.dance > 85) probability += 0.1;
        if (state.public.mediaAttention > 70) probability += 0.1;
    }

    if (event.id === "brand_invitation" && state.resources.brandValue > 70) {
        probability += 0.1;
    }

    return clamp(probability, 0, 1);
}

function applyNumberChanges<State extends object>(
    current: State,
    changes: object | undefined,
    maximum: number,
): State {
    if (!changes) return current;

    const updated = { ...current };
    const numericState = updated as Record<string, unknown>;

    for (const [key, change] of Object.entries(changes)) {
        const currentValue = numericState[key];

        if (typeof currentValue === "number" && typeof change === "number") {
            numericState[key] = modifyStat(currentValue, change, 0, maximum);
        }
    }

    return updated;
}

export function applyEventEffects(state: GameState, effects: EventEffects): GameState {
    const rawFans = applyNumberChanges(
        state.fans,
        effects.fans,
        Number.MAX_SAFE_INTEGER,
    );
    const rawPublic = applyNumberChanges(state.public, effects.public, 100);
    const rawResources = applyNumberChanges(
        state.resources,
        effects.resources,
        Number.MAX_SAFE_INTEGER,
    );

    return {
        ...state,
        idol: applyNumberChanges(
            state.idol,
            effects.idol
                ? Object.fromEntries(
                    Object.entries(effects.idol).filter(([key]) => !isCharismaKey(key)),
                )
                : undefined,
            100,
        ),
        fans: updateFanState(state.fans, rawFans),
        public: updatePublicState(state.public, rawPublic),
        resources: normalizeResourceState(rawResources),
    };
}

function completePassiveEvent(state: GameState, event: GameEvent, pending: PendingEvent): GameState {
    const changedState = applyEventEffects(state, event.effects);
    const historyEntry: EventHistoryEntry = {
        eventId: event.id,
        eventInstanceId: pending.queueId,
        title: event.title,
        year: pending.triggeredAt.year,
        month: pending.triggeredAt.month,
        impact: event.impact,
        triggeredAt: { ...pending.triggeredAt },
        resolvedAt: { ...state.time.date },
    };

    return {
        ...changedState,
        events: {
            ...changedState.events,
            history: [...changedState.events.history, historyEntry],
            eventQueue: changedState.events.eventQueue.slice(1),
        },
    };
}

export function enqueuePendingEvent(state: GameState, pending: PendingEvent): GameState {
    if (state.events.eventQueue.some((item) => item.queueId === pending.queueId)) return state;

    return {
        ...state,
        events: {
            ...state.events,
            eventQueue: [...state.events.eventQueue, pending]
                .sort((left, right) => left.priority - right.priority),
        },
    };
}

function triggerEvent(state: GameState, event: GameEvent): GameState {
    const priority = event.id === "comeback_identity_direction" ? 0 :
        event.id === "long_term_brand_partnership" ? 1 :
        event.id === "variety_contrast_viral" ? 2 : 3;
    return enqueuePendingEvent(state, {
        queueId: `random:${event.id}:${state.time.date.year}-${state.time.date.month}`,
        eventId: event.id,
        kind: "random",
        priority,
        triggeredAt: { ...state.time.date },
    });
}

function eligibleEvents(state: GameState, scope: GameEvent["scope"]): GameEvent[] {
    return events.filter(
        (event) =>
            event.scope === scope &&
            meetsConditions(state, event) &&
            isOffCooldown(state, event) &&
            annualFrequencyAvailable(state, event) &&
            brandMutualExclusionAvailable(state, event) &&
            !state.events.eventQueue.some(
                (pending) => pending.kind === "random" && pending.eventId === event.id,
            ),
    );
}

export function getPendingEvent(state: GameState): GameEvent | null {
    const pending = state.events.eventQueue[0];
    return pending?.kind === "random"
        ? events.find((event) => event.id === pending.eventId) ?? null
        : null;
}

export function getPendingEventEntry(state: GameState): PendingEvent | undefined {
    return state.events.eventQueue[0];
}

export function resolvePassiveEvent(state: GameState, eventId: string): GameState {
    const pending = state.events.eventQueue[0];
    const event = events.find((item) => item.id === eventId);

    if (!pending || pending.kind !== "random" || pending.eventId !== eventId ||
        !event || event.interaction !== "passive") {
        throw new Error("待确认事件无效");
    }

    return completePassiveEvent(state, event, pending);
}

const CHARISMA_LABELS = {
    sexy: "Sexy",
    fresh: "Fresh",
    cute: "Cute",
    chic: "Chic",
    elegant: "Elegant",
    quirky: "Quirky",
} as const;

function weakestConceptAdjustment(state: GameState): Partial<CharismaVector> {
    const target = [...concepts].sort(
        (left, right) => calculateConceptFit(state.idol, left) -
            calculateConceptFit(state.idol, right),
    )[0];
    const increases = Object.entries(target.style)
        .filter(([, weight]) => weight > 0)
        .sort(([, left], [, right]) => right - left)
        .slice(0, 2)
        .map(([key]) => key as keyof CharismaVector);
    const decreases = [...CHARISMA_KEYS]
        .filter((key) => !increases.includes(key))
        .sort((left, right) => state.idol[right] - state.idol[left])
        .slice(0, 2);

    return {
        [increases[0]]: 2,
        [increases[1]]: 1,
        [decreases[0]]: -2,
        [decreases[1]]: -1,
    };
}

function strongestAlternativeTransition(state: GameState): Partial<CharismaVector> {
    const scores = calculateIdentityScores(state.idol);
    const current = state.idol.identityId;
    const target = (Object.entries(scores) as [keyof typeof scores, number][])
        .filter(([identityId]) => identityId !== current)
        .sort((left, right) => right[1] - left[1])[0]?.[0];

    if (target === "fresh_youth") {
        return { fresh: 4, cute: 3, chic: -4, sexy: -3 };
    }
    if (target === "performance_idol") {
        return { quirky: 4, chic: 2, elegant: -3, cute: -3 };
    }
    return { elegant: 4, chic: 3, fresh: -4, cute: -3 };
}

function resolvedCharismaChanges(
    state: GameState,
    choice: EventChoice,
): Partial<CharismaVector> | undefined {
    const shift = choice.charismaShift;
    if (!shift) return undefined;
    if (shift.strategy === "weakest_concept_adjustment") {
        return weakestConceptAdjustment(state);
    }
    if (shift.strategy === "strongest_alternative_transition") {
        return strongestAlternativeTransition(state);
    }
    return { ...shift.changes };
}

function eventCharismaRequest(
    state: GameState,
    pending: PendingEvent,
    choice: EventChoice,
): CharismaShiftRequest | undefined {
    if (!choice.charismaShift) return undefined;
    return {
        operationId: `${pending.queueId}:${choice.id}`,
        source: "event",
        reason: choice.charismaShift.reason,
        changes: resolvedCharismaChanges(state, choice) ?? {},
        allowNetGrowth: choice.charismaShift.allowNetGrowth,
        majorChange: choice.charismaShift.majorChange,
        relatedEventId: pending.queueId,
        relatedComebackId: pending.relatedComebackId,
        occurredAt: { ...state.time.date },
    };
}

export function previewEventCharismaShift(
    state: GameState,
    pending: PendingEvent,
    choice: EventChoice,
): CharismaShiftResult | undefined {
    const request = eventCharismaRequest(state, pending, choice);
    return request ? previewCharismaShift(state, request) : undefined;
}

function brandFit(state: GameState, choiceId: string): number {
    const conceptExpression = state.idol.conceptExpression ?? state.idol.elegantExpression ?? 50;
    if (choiceId === "luxury_brand") {
        return state.idol.visual * 0.25 + state.idol.chic * 0.2 +
            state.idol.elegant * 0.2 + conceptExpression * 0.15 +
            state.public.mediaAttention * 0.2;
    }
    if (choiceId === "youth_brand") {
        return state.idol.visual * 0.25 + state.idol.fresh * 0.25 +
            state.idol.cute * 0.15 + state.public.publicReputation * 0.2 +
            conceptExpression * 0.15;
    }
    return state.idol.visual * 0.2 + state.idol.quirky * 0.25 +
        state.idol.chic * 0.2 + conceptExpression * 0.2 +
        state.public.mediaAttention * 0.15;
}

export function getAvailableEventChoices(
    state: GameState,
    event: GameEvent,
): EventChoice[] {
    const choices = event.choices ?? [];
    if (event.id === "comeback_identity_direction") {
        const currentDirection = state.idol.identityId === "luxury_femme"
            ? "mature_luxury"
            : state.idol.identityId === "fresh_youth"
                ? "fresh_approachable"
                : "experimental_contrast";
        return choices.filter((choice) => choice.id !== currentDirection);
    }
    if (event.id === "long_term_brand_partnership") {
        const decline = choices.find((choice) => choice.id === "decline_brand");
        const bestOffer = choices
            .filter((choice) => choice.id !== "decline_brand")
            .sort((left, right) => brandFit(state, right.id) - brandFit(state, left.id))[0];
        return [bestOffer, decline].filter((choice): choice is EventChoice => Boolean(choice));
    }
    return choices;
}

function externalResultMultiplier(
    state: GameState,
    event: GameEvent,
    choice: EventChoice,
    random: () => number,
): number {
    const variation = random() * 0.1 - 0.05;
    if (event.id === "variety_contrast_viral") {
        return clamp(
            0.85 + state.idol.stagePerformance / 500 - state.idol.stress / 500 + variation,
            0.75,
            1.15,
        );
    }
    if (event.id === "long_term_brand_partnership" && choice.id !== "decline_brand") {
        return clamp(0.8 + brandFit(state, choice.id) / 300 + variation, 0.8, 1.2);
    }
    return clamp(1 + variation, 0.95, 1.05);
}

function scalePositiveChanges(changes: object | undefined, multiplier: number): object | undefined {
    if (!changes) return undefined;
    return Object.fromEntries(Object.entries(changes).map(([key, value]) => [
        key,
        typeof value === "number" && value > 0 ? value * multiplier : value,
    ]));
}

function adjustedChoiceEffects(
    state: GameState,
    event: GameEvent,
    choice: EventChoice,
    random: () => number,
): EventEffects {
    const multiplier = externalResultMultiplier(state, event, choice, random);
    return {
        idol: choice.effects.idol,
        fans: scalePositiveChanges(choice.effects.fans, multiplier) as EventEffects["fans"],
        public: scalePositiveChanges(choice.effects.public, multiplier) as EventEffects["public"],
        resources: scalePositiveChanges(choice.effects.resources, multiplier) as EventEffects["resources"],
    };
}

function addDays(date: GameState["time"]["date"], days: number): GameState["time"]["date"] {
    const index = date.year * 360 + (date.month - 1) * 30 + date.day - 1 + days;
    return {
        year: Math.floor(index / 360),
        month: Math.floor((index % 360) / 30) + 1,
        day: (index % 30) + 1,
    };
}

function charismaResultFeedback(result: CharismaShiftResult | undefined): string {
    if (!result) return "已经确认或发行的作品不会因本次形象变化而改变。";
    const applied = CHARISMA_KEYS
        .filter((key) => result.appliedChanges[key] !== 0)
        .map((key) => `${CHARISMA_LABELS[key]} ${result.appliedChanges[key] > 0 ? "+" : ""}${result.appliedChanges[key]}`)
        .join(" / ") || "无实际变化";
    const unapplied = Object.entries(result.unappliedChanges)
        .map(([key, value]) => `${CHARISMA_LABELS[key as keyof CharismaVector]} ${value}`)
        .join(" / ") || "无";
    const identity = result.identityRecommendation?.feedback ?? "正式定位保持不变。";
    return `实际魅力变化：${applied}。未应用变化：${unapplied}。${identity} 已经确认或发行的作品不会因本次形象变化而改变，新形象只影响未来企划。`;
}

export function resolveEventChoice(
    state: GameState,
    eventId: string,
    choiceId: string,
    random: () => number = Math.random,
): EventChoiceResult {
    const pending = state.events.eventQueue[0];
    const event = events.find((item) => item.id === eventId);
    const choice = event ? getAvailableEventChoices(state, event)
        .find((item) => item.id === choiceId) : undefined;

    if (!pending || pending.kind !== "random" || pending.eventId !== eventId || !event || !choice) {
        throw new Error("待处理事件或选项无效");
    }

    if (state.events.history.some((entry) => entry.eventInstanceId === pending.queueId)) {
        throw new Error("该事件实例已经结算");
    }

    const effectState = applyEventEffects(
        state,
        adjustedChoiceEffects(state, event, choice, random),
    );
    const request = eventCharismaRequest(effectState, pending, choice);
    const charismaExecution = request
        ? applyCharismaShift(effectState, request)
        : undefined;
    const changedState = charismaExecution?.state ?? effectState;
    const charismaResult = charismaExecution?.result;
    const charismaHistoryEntry = request
        ? changedState.charisma.history.find((entry) => entry.operationId === request.operationId)
        : undefined;
    const durationDays = Math.max(0, Math.floor(choice.durationDays ?? 0));
    const resolvedAt = addDays(state.time.date, durationDays);
    const historyEntry: EventHistoryEntry = {
        eventId: event.id,
        eventInstanceId: pending.queueId,
        title: event.title,
        year: pending.triggeredAt.year,
        month: pending.triggeredAt.month,
        impact: choice.impact,
        choiceId: choice.id,
        choiceText: choice.text,
        feedback: `${choice.feedback} ${charismaResultFeedback(charismaResult)}`,
        triggeredAt: { ...pending.triggeredAt },
        resolvedAt,
        operationId: request?.operationId,
        charismaShiftApplied: charismaResult
            ? charismaResult.success && !charismaResult.duplicate
            : undefined,
        charismaHistoryEntryId: charismaHistoryEntry?.id,
    };

    return {
        state: {
            ...changedState,
            events: {
                ...changedState.events,
                history: [...changedState.events.history, historyEntry],
                eventQueue: changedState.events.eventQueue.slice(1),
            },
        },
        event,
        choice,
        durationDays,
        charismaResult,
    };
}

export function checkMonthlyEvent(
    state: GameState,
    random: () => number = Math.random,
): EventCheckResult {
    const eligible = eligibleEvents(state, "monthly");

    if (eligible.length === 0 || random() >= MONTHLY_EVENT_CHANCE) {
        return { state, triggeredEvents: [] };
    }

    const totalWeight = eligible.reduce(
        (sum, event) => sum + calculateEventProbability(state, event),
        0,
    );
    let selection = random() * totalWeight;
    let selected = eligible[eligible.length - 1];

    for (const event of eligible) {
        selection -= calculateEventProbability(state, event);
        if (selection <= 0) {
            selected = event;
            break;
        }
    }

    return {
        state: triggerEvent(state, selected),
        triggeredEvents: [selected],
    };
}

export function checkReleaseEvents(
    state: GameState,
    random: () => number = Math.random,
): EventCheckResult {
    const triggered = eligibleEvents(state, "release")
        .filter((event) => random() < calculateEventProbability(state, event))
        .slice(0, MAX_RELEASE_EVENTS);
    let nextState = state;
    const appliedEvents: GameEvent[] = [];

    for (const event of triggered) {
        nextState = triggerEvent(nextState, event);
        appliedEvents.push(event);
    }

    return { state: nextState, triggeredEvents: appliedEvents };
}

function eventById(eventId: string): GameEvent {
    const event = events.find((item) => item.id === eventId);
    if (!event) throw new Error(`事件定义不存在：${eventId}`);
    return event;
}

export function enqueueComebackIdentityProposal(state: GameState): GameState {
    const event = eventById("comeback_identity_direction");
    const recent = state.projects.comebackHistory.slice(-2);
    const year = state.time.date.year;
    const queueId = `career:${event.id}:${year}`;
    const sameDirection = recent.length === 2 &&
        recent[0].conceptId !== undefined &&
        recent[0].conceptId === recent[1].conceptId;

    if (!sameDirection || !annualFrequencyAvailable(state, event) ||
        state.events.eventQueue.some((pending) => pending.queueId === queueId)) {
        return state;
    }

    return enqueuePendingEvent(state, {
        queueId,
        eventId: event.id,
        kind: "random",
        priority: 0,
        triggeredAt: { ...state.time.date },
        relatedComebackId: recent[1].id,
        year,
    });
}

export function enqueueVarietyContrastEvent(
    state: GameState,
    activityId: string,
    random: () => number = Math.random,
): GameState {
    if (activityId !== "variety_recording") return state;
    const event = eventById("variety_contrast_viral");
    if (!meetsConditions(state, event) || !isOffCooldown(state, event) ||
        !annualFrequencyAvailable(state, event) ||
        random() >= calculateEventProbability(state, event)) {
        return state;
    }

    const queueId = `activity:${event.id}:${state.time.totalDays}`;
    return enqueuePendingEvent(state, {
        queueId,
        eventId: event.id,
        kind: "random",
        priority: 2,
        triggeredAt: { ...state.time.date },
        relatedActivityId: activityId,
        year: state.time.date.year,
    });
}
