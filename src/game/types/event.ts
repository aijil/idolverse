import type { ComebackResult } from "./comeback";
import type { GameDate } from "./date";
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
    minCompletedComebacks?: number;
    minVarietyRecordingsThisMonth?: number;
}

export interface GameEvent {
    id: string;
    title: string;
    description: string;
    type: "positive" | "negative" | "neutral";
    scope: "monthly" | "release" | "career" | "activity";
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
    eventInstanceId?: string;
    title: string;
    year: number;
    month: number;
    impact: string;
    choiceId?: string;
    choiceText?: string;
    feedback?: string;
    triggeredAt?: GameDate;
    resolvedAt?: GameDate;
    operationId?: string;
    charismaShiftApplied?: boolean;
    charismaHistoryEntryId?: string;
}

export interface PendingEvent {
    queueId: string;
    eventId: string;
    kind: "random" | "festival" | "collaboration";
    priority: number;
    triggeredAt: GameDate;
    relatedComebackId?: string;
    relatedActivityId?: string;
    year?: number;
}

export interface CareerEventHistoryEntry {
    eventId: string;
    eventType: "festival" | "collaboration";
    year: number;
    triggeredAt: GameDate;
    resolvedAt: GameDate;
    choice: string;
    result: string;
    relatedComebackId?: string;
    partnerId?: string;
}

export interface EventState {
    history: EventHistoryEntry[];
    eventQueue: PendingEvent[];
    careerHistory: CareerEventHistoryEntry[];
    processedMonthKeys: string[];
    deferredCollaborationYears: number[];
}
