import type { IdolAbility, IdolState } from "../types/idol";

export const ABILITY_LABELS: Record<IdolAbility, string> = {
    visual: "颜值",
    vocal: "歌唱",
    rap: "Rap",
    dance: "舞蹈",
    stagePerformance: "舞台表现",
    creativity: "创造力",
    conceptExpression: "概念表现力",
};

export const CORE_ABILITIES = ["visual", "vocal", "rap", "dance"] as const;
export const SUPPORT_ABILITIES = [
    "stagePerformance",
    "creativity",
    "conceptExpression",
] as const;

export const DEFAULT_SUPPORT_POTENTIALS = {
    stagePerformancePotential: 64,
    creativityPotential: 64,
    conceptExpressionPotential: 64,
} as const;

export const BEAUTY_CARE_RULES = {
    baseGain: 0.5,
    maximumPermanentGain: 5,
    limitFeedback:
        "日常护理已经将当前外形状态维持在较高水平，进一步明显改变需要更长期的选择。",
} as const;

export function getConceptExpression(
    idol: Pick<IdolState, "conceptExpression" | "elegantExpression">,
): number {
    return idol.conceptExpression ?? idol.elegantExpression ?? 50;
}

export function abilityLevel(value: number): string {
    if (value >= 90) return "顶尖";
    if (value >= 75) return "优秀";
    if (value >= 60) return "稳定";
    if (value >= 40) return "发展中";
    return "基础薄弱";
}
