import { events } from "../data/events";
import type { EventHistoryEntry, GameEvent, PendingEvent } from "../types/event";
import type { EventChoice, EventEffects } from "../types/eventChoice";
import type { GameState } from "../types/game";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";
import { updateFanState } from "./fanSystem";
import { updatePublicState } from "./reputationSystem";
import { normalizeResourceState } from "./resourceSystem";
import { isCharismaKey } from "../types/charisma";

const MONTHLY_EVENT_CHANCE = 0.3;
const MAX_RELEASE_EVENTS = 2;

export interface EventCheckResult {
    state: GameState;
    triggeredEvents: GameEvent[];
}

export interface EventChoiceResult {
    state: GameState;
    event: GameEvent;
    choice: EventChoice;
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
        (condition.comebackPerformance !== undefined &&
            (!performance || !condition.comebackPerformance.includes(performance)))
    );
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
        title: event.title,
        year: pending.triggeredAt.year,
        month: pending.triggeredAt.month,
        impact: event.impact,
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
    return enqueuePendingEvent(state, {
        queueId: `random:${event.id}:${state.time.date.year}-${state.time.date.month}`,
        eventId: event.id,
        kind: "random",
        priority: 3,
        triggeredAt: { ...state.time.date },
    });
}

function eligibleEvents(state: GameState, scope: GameEvent["scope"]): GameEvent[] {
    return events.filter(
        (event) =>
            event.scope === scope &&
            meetsConditions(state, event) &&
            isOffCooldown(state, event) &&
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

export function resolveEventChoice(
    state: GameState,
    eventId: string,
    choiceId: string,
): EventChoiceResult {
    const pending = state.events.eventQueue[0];
    const event = events.find((item) => item.id === eventId);
    const choice = event?.choices?.find((item) => item.id === choiceId);

    if (!pending || pending.kind !== "random" || pending.eventId !== eventId || !event || !choice) {
        throw new Error("待处理事件或选项无效");
    }

    const changedState = applyEventEffects(state, choice.effects);
    const historyEntry: EventHistoryEntry = {
        eventId: event.id,
        title: event.title,
        year: pending.triggeredAt.year,
        month: pending.triggeredAt.month,
        impact: choice.impact,
        choiceId: choice.id,
        choiceText: choice.text,
        feedback: choice.feedback,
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
