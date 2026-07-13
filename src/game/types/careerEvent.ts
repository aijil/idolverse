import type { GameState } from "./game";
import type { GrowthStat } from "./idol";

export type CollaborationStat = GrowthStat | "sexy" | "fresh" | "cute" | "chic" | "elegant" | "quirky";

export interface CollaborationPartner {
    id: string;
    name: string;
    positioning: string;
    strengths: string[];
    partnerVector: Partial<Record<CollaborationStat, number>>;
    desiredPlayerStats: CollaborationStat[];
    compatibleIdentities: string[];
    fitReason: string;
}

export interface CollaborationFit {
    fitScore: number;
    fitLabel: "高度契合" | "良好契合" | "普通契合" | "需要磨合";
    reason: string;
}

export interface CareerEventResolution {
    state: GameState;
    durationDays: number;
    feedback: string;
}
