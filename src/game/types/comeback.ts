export interface ComebackResult {
    musicScore: number;
    salesScore: number;
    publicScore: number;
    hitProbability: number;
    fanReaction: string;
    mediaReaction: string;
    chartPerformance: "flop" | "average" | "success" | "hit";
    promotionEvents: string[];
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
