export type GrowthStat =
    | "visual"
    | "vocal"
    | "dance"
    | "rap"
    | "stagePerformance"
    | "creativity"
    | "elegantExpression";

export interface IdolState {
    sexy: number;
    fresh: number;
    cute: number;
    chic: number;
    elegant: number;
    quirky: number;

    visual: number;
    vocal: number;
    dance: number;
    rap: number;
    stagePerformance: number;
    creativity: number;
    elegantExpression: number;

    visualPotential: number;
    vocalPotential: number;
    dancePotential: number;
    rapPotential: number;

    energy: number;
    stress: number;
    motivation: number;

    age: number;
    careerYear: number;

    identity: string;
    brandIdentity: string;
    creationCompleted: boolean;
}
