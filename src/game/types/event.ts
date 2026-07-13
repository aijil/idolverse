import type { ComebackResult } from "./comeback";
import type { EventChoice, EventEffects } from "./eventChoice";

export interface EventCondition {
    minReputation?: number;
    minMediaAttention?: number;
    minStress?: number;
    maxStress?: number;
    minFans?: number;
    minDance?: number;
    minLuxuryTrend?: number;
    comebackPerformance?: ComebackResult["chartPerformance"][];
}

export interface GameEvent {
    id: string;
    title: string;
    description: string;
    type: "positive" | "negative" | "neutral";
    scope: "monthly" | "release";
    condition: EventCondition;
    probability: number;
    cooldown: number;
    repeatable: boolean;
    interaction: "passive" | "choice";
    effects: EventEffects;
    choices?: EventChoice[];
    impact: string;
}

export interface EventHistoryEntry {
    eventId: string;
    title: string;
    year: number;
    month: number;
    impact: string;
    choiceId?: string;
    choiceText?: string;
    feedback?: string;
}

export interface PendingEvent {
    eventId: string;
    triggeredAt: {
        year: number;
        month: number;
    };
}

export interface EventState {
    history: EventHistoryEntry[];
    pendingEvent?: PendingEvent;
}
