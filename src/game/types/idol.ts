import type { IdentityId } from "./identity";

export type GrowthStat =
    | "visual"
    | "vocal"
    | "dance"
    | "rap"
    | "stagePerformance"
    | "creativity"
    | "conceptExpression";

export type CoreAbility = "visual" | "vocal" | "rap" | "dance";
export type SupportAbility = "stagePerformance" | "creativity" | "conceptExpression";
export type IdolAbility = CoreAbility | SupportAbility;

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
    conceptExpression: number;
    /** 旧状态读取兼容；新逻辑不再写入此字段。 */
    elegantExpression?: number;

    initialVisual: number;

    visualPotential: number;
    vocalPotential: number;
    dancePotential: number;
    rapPotential: number;
    stagePerformancePotential: number;
    creativityPotential: number;
    conceptExpressionPotential: number;

    energy: number;
    stress: number;
    motivation: number;

    age: number;
    careerYear: number;

    identity: string;
    identityId?: IdentityId;
    brandIdentity: string;
    creationCompleted: boolean;
}
