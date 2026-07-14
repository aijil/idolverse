import type { GameDate } from "./date";
import type {
    IdentityHistoryEntry,
    IdentityTransitionRecommendation,
    IdentityTrend,
} from "./identity";

export const CHARISMA_KEYS = [
    "sexy",
    "fresh",
    "cute",
    "chic",
    "elegant",
    "quirky",
] as const;

export type CharismaKey = typeof CHARISMA_KEYS[number];
export type CharismaVector = Record<CharismaKey, number>;

export type CharismaShiftSource =
    | "event"
    | "career"
    | "comeback"
    | "brand"
    | "system";

export interface CharismaShiftRequest {
    operationId: string;
    source: CharismaShiftSource;
    reason: string;
    changes: Partial<CharismaVector>;
    allowNetGrowth: boolean;
    majorChange: boolean;
    relatedEventId?: string;
    relatedComebackId?: string;
    occurredAt: GameDate;
}

export interface CharismaShiftResult {
    success: boolean;
    duplicate: boolean;
    before: CharismaVector;
    requestedChanges: Partial<CharismaVector>;
    appliedChanges: CharismaVector;
    unappliedChanges: Partial<CharismaVector>;
    after: CharismaVector;
    totalIncrease: number;
    totalDecrease: number;
    netChange: number;
    reachedLimits: CharismaKey[];
    feedback: string[];
    identityRecommendation?: IdentityTransitionRecommendation;
    error?: string;
}

export interface CharismaHistoryEntry {
    id: string;
    operationId: string;
    source: CharismaShiftSource;
    reason: string;
    occurredAt: GameDate;
    before: CharismaVector;
    requestedChanges: Partial<CharismaVector>;
    appliedChanges: CharismaVector;
    unappliedChanges: Partial<CharismaVector>;
    after: CharismaVector;
    netChange: number;
    identityBefore?: string;
    identityAfter?: string;
    relatedEventId?: string;
    relatedComebackId?: string;
}

export interface CharismaState {
    initialTotal: number;
    lifetimeNetGrowth: number;
    history: CharismaHistoryEntry[];
    currentTrend?: IdentityTrend;
    lastIdentityChangedAt?: GameDate;
    identityHistory: IdentityHistoryEntry[];
}

export function isCharismaKey(value: string): value is CharismaKey {
    return (CHARISMA_KEYS as readonly string[]).includes(value);
}
