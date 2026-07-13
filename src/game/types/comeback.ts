import type { IdolAbility } from "./idol";

export interface AbilityScoreContribution {
    ability: IdolAbility;
    label: string;
    value: number;
    weight: number;
    contribution: number;
    reason: string;
}

export interface ComebackQualityBreakdown {
    comebackQuality: number;
    genreAbilityScore: number;
    conceptFit: number;
    productionQuality: number;
    recordingReadiness: number;
    focusAbilities: AbilityScoreContribution[];
    feedback: string;
}

export interface ComebackResult {
    musicScore: number;
    salesScore: number;
    publicScore: number;
    hitProbability: number;
    fanReaction: string;
    mediaReaction: string;
    chartPerformance: "flop" | "average" | "success" | "hit";
    promotionEvents: string[];
    quality?: ComebackQualityBreakdown;
}

export interface VisualConcept {
    id: string;
    name: string;
    description: string;
    suitableConcepts: string[];
    style: {
        sexy: number;
        fresh: number;
        cute: number;
        chic: number;
        elegant: number;
        quirky: number;
    };
}
