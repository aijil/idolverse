import { events } from "../data/events";
import type { EventHistoryEntry, GameEvent } from "../types/event";
import type { EventChoice, EventEffects } from "../types/eventChoice";
import type { GameState } from "../types/game";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";
import { updateFanState } from "./fanSystem";
import { updatePublicState } from "./reputationSystem";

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

function applyEffects(state: GameState, effects: EventEffects): GameState {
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
        idol: applyNumberChanges(state.idol, effects.idol, 100),
        fans: updateFanState(state.fans, rawFans),
        public: updatePublicState(state.public, rawPublic),
        resources: {
            money: Math.max(0, rawResources.money),
            trainingResource: clamp(rawResources.trainingResource, 0, 100),
            productionQuality: clamp(rawResources.productionQuality, 0, 100),
            companySupport: clamp(rawResources.companySupport, 0, 100),
            brandValue: clamp(rawResources.brandValue, 0, 100),
        },
    };
}

function completePassiveEvent(state: GameState, event: GameEvent): GameState {
    const changedState = applyEffects(state, event.effects);
    const historyEntry: EventHistoryEntry = {
        eventId: event.id,
        title: event.title,
        year: state.time.currentYear,
        month: state.time.currentMonth,
        impact: event.impact,
    };

    return {
        ...changedState,
        events: {
            history: [...state.events.history, historyEntry],
        },
    };
}

function triggerEvent(state: GameState, event: GameEvent): GameState {
    if (event.interaction === "choice") {
        return {
            ...state,
            events: {
                ...state.events,
                pendingEvent: {
                    eventId: event.id,
                    triggeredAt: {
                        year: state.time.currentYear,
                        month: state.time.currentMonth,
                    },
                },
            },
        };
    }

    return completePassiveEvent(state, event);
}

function eligibleEvents(state: GameState, scope: GameEvent["scope"]): GameEvent[] {
    if (state.events.pendingEvent) return [];

    return events.filter(
        (event) =>
            event.scope === scope &&
            meetsConditions(state, event) &&
            isOffCooldown(state, event),
    );
}

export function getPendingEvent(state: GameState): GameEvent | null {
    const pending = state.events.pendingEvent;
    return pending ? events.find((event) => event.id === pending.eventId) ?? null : null;
}

export function resolveEventChoice(
    state: GameState,
    eventId: string,
    choiceId: string,
): EventChoiceResult {
    const pending = state.events.pendingEvent;
    const event = events.find((item) => item.id === eventId);
    const choice = event?.choices?.find((item) => item.id === choiceId);

    if (!pending || pending.eventId !== eventId || !event || !choice) {
        throw new Error("待处理事件或选项无效");
    }

    const changedState = applyEffects(state, choice.effects);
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
                history: [...state.events.history, historyEntry],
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
        if (event.interaction === "choice" && nextState.events.pendingEvent) continue;
        nextState = triggerEvent(nextState, event);
        appliedEvents.push(event);
    }

    return { state: nextState, triggeredEvents: appliedEvents };
}
