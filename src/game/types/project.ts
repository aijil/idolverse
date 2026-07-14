import type { ComebackResult } from "./comeback";
import type { CharismaVector } from "./charisma";
import type { GameDate } from "./date";
import type { ConceptId, IdentityId } from "./identity";
import type { GenreId } from "../song";

export type ComebackProjectStatus =
    | "concept_planning"
    | "song_mv_production"
    | "recording_mv"
    | "final_preparation"
    | "ready_to_release"
    | "promotion";

export interface ComebackPerformanceSnapshot {
    visual: number;
    vocal: number;
    rap: number;
    dance: number;
    stagePerformance: number;
    creativity: number;
    conceptExpression: number;
    energy: number;
    stress: number;
    motivation: number;
    productionQuality: number;
    /** 旧运行态兼容；新质量系统不再读取此字段。 */
    recordingQuality?: number;
}

export interface ComebackCharismaSnapshot {
    charisma: CharismaVector;
    identityId?: IdentityId;
    identityName: string;
    brandIdentity?: string;
    conceptId?: ConceptId;
    conceptName: string;
    conceptFit: number;
    capturedAt: GameDate;
    source: "plan_confirmation";
    fallbackUsed?: boolean;
    compatibilityWarnings?: string[];
}

export interface ComebackProject {
    id: string;
    status: ComebackProjectStatus;
    concept: string;
    conceptId?: ConceptId;
    genre: string;
    genreId?: GenreId;
    hookStrength: number;
    visualConcept: string;
    productionQuality: number;
    marketingBudget: number;
    reservedMarketingBudget: number;
    expectedScore: number;
    /** 旧运行态兼容；新企划与发行统一读取 charismaSnapshot。 */
    conceptFit?: number;
    charismaSnapshot?: ComebackCharismaSnapshot;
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
    conceptId?: ConceptId;
    genre: string;
    genreId?: GenreId;
    visualConcept: string;
    startedAt: GameDate;
    releasedAt: GameDate;
    completedAt: GameDate;
    promotionStartedAt: GameDate;
    promotionEndsAt: GameDate;
    performance?: ComebackPerformanceSnapshot;
    charismaSnapshot?: ComebackCharismaSnapshot;
    result: ComebackResult;
    festivalInvitationRolled?: boolean;
    festivalInvitationReceived?: boolean;
    festivalEventResolved?: boolean;
}

export interface ProjectState {
    activeComeback?: ComebackProject;
    comebackHistory: ComebackHistoryEntry[];
}
