import type { ComebackResult } from "./comeback";
import type { GameDate } from "./date";

export type ComebackProjectStatus =
    | "concept_planning"
    | "song_mv_production"
    | "recording_mv"
    | "final_preparation"
    | "ready_to_release"
    | "promotion";

export interface ComebackPerformanceSnapshot {
    vocal: number;
    dance: number;
    rap: number;
    stagePerformance: number;
    productionQuality: number;
    recordingQuality: number;
}

export interface ComebackProject {
    id: string;
    status: ComebackProjectStatus;
    concept: string;
    genre: string;
    hookStrength: number;
    visualConcept: string;
    productionQuality: number;
    marketingBudget: number;
    reservedMarketingBudget: number;
    expectedScore: number;
    startedAt: GameDate;
    stageEndsAt?: GameDate;
    remainingDays?: number;
    releasedAt?: GameDate;
    promotionStartedAt?: GameDate;
    promotionEndsAt?: GameDate;
    performance?: ComebackPerformanceSnapshot;
    result?: ComebackResult;
}

export interface ComebackHistoryEntry {
    id: string;
    concept: string;
    genre: string;
    visualConcept: string;
    startedAt: GameDate;
    releasedAt: GameDate;
    completedAt: GameDate;
    promotionStartedAt: GameDate;
    promotionEndsAt: GameDate;
    performance?: ComebackPerformanceSnapshot;
    result: ComebackResult;
    festivalInvitationRolled?: boolean;
    festivalInvitationReceived?: boolean;
    festivalEventResolved?: boolean;
}

export interface ProjectState {
    activeComeback?: ComebackProject;
    comebackHistory: ComebackHistoryEntry[];
}
