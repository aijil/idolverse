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
    maximumPermanentGain: 10,
    limitFeedback:
        "日常护理已经达到初始颜值上方10点的永久提升上限，进一步明显改变需要更长期的选择。",
} as const;

export const ABILITY_PURPOSES: Record<IdolAbility, string> = {
    visual: "影响作品视觉完成度、Dance Pop与R&B表现，以及部分品牌机会。",
    vocal: "影响现场稳定度、R&B表现、录音质量和部分职业事件。",
    rap: "影响Hip-hop说服力，并参与Experimental等曲风的作品质量。",
    dance: "影响编舞完成度、舞台冲击力和舞蹈类职业机会。",
    stagePerformance: "影响舞台感染力、直拍传播与公开舞台反馈。",
    creativity: "影响作品创意、Experimental表现和概念统一性。",
    conceptExpression: "影响概念驾驭、Experimental表现和品牌适配。",
};

export function getAbilityPotential(idol: IdolState, ability: IdolAbility): number {
    switch (ability) {
        case "visual": return idol.visualPotential;
        case "vocal": return idol.vocalPotential;
        case "rap": return idol.rapPotential;
        case "dance": return idol.dancePotential;
        case "stagePerformance": return idol.stagePerformancePotential;
        case "creativity": return idol.creativityPotential;
        case "conceptExpression": return idol.conceptExpressionPotential;
    }
}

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
