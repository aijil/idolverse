import type { CharismaKey } from "./charisma";
import type { GameDate } from "./date";

export type IdentityId = "luxury_femme" | "fresh_youth" | "performance_idol";

export type ConceptId = "luxury_femme" | "y2k_youth" | "cyber_fantasy";

export type IdentityChangeType = "immediate" | "accumulated_trend";

export type IdentityScores = Record<IdentityId, number>;

export interface IdentityTrend {
    candidateIdentityId: IdentityId;
    majorSignals: number;
    firstSignaledAt: GameDate;
    lastSignaledAt: GameDate;
}

export interface IdentityHistoryEntry {
    id: string;
    fromIdentityId: IdentityId;
    toIdentityId: IdentityId;
    changedAt: GameDate;
    reason: string;
    triggeringOperationId: string;
    scoreBefore: number;
    scoreAfter: number;
    changeType: IdentityChangeType;
}

export interface CharismaTendency {
    key: CharismaKey;
    label: string;
    value: number;
}

export interface IdentityAnalysis {
    scores: IdentityScores;
    currentIdentityId: IdentityId;
    currentScore: number;
    leadingIdentityId: IdentityId;
    leadingScore: number;
    scoreGap: number;
    charismaTendencies: readonly [CharismaTendency, CharismaTendency];
}

export interface IdentityTransitionRecommendation {
    status: "stable" | "trend" | "cooldown" | "switched";
    currentIdentityId: IdentityId;
    candidateIdentityId?: IdentityId;
    currentScore: number;
    candidateScore: number;
    scoreGap: number;
    majorSignals: number;
    cooldownRemainingDays: number;
    switched: boolean;
    changeType?: IdentityChangeType;
    feedback: string;
}
