import type { GrowthStat, IdolState } from "../types/idol";
import { DEFAULT_SUPPORT_POTENTIALS, getConceptExpression } from "../data/abilityConfig";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";

export interface GrowthInput {
    stat: GrowthStat;
    baseGain: number;
    maximumValue?: number;
}

export interface GrowthResult {
    idol: IdolState;
    stat: GrowthStat;
    baseGain: number;
    potentialMultiplier: number;
    stateEfficiency: number;
    finalGain: number;
}

function potentialMultiplier(idol: IdolState, stat: GrowthStat): number {
    switch (stat) {
        case "visual":
            return idol.visualPotential / 100;
        case "vocal":
            return idol.vocalPotential / 100;
        case "dance":
            return idol.dancePotential / 100;
        case "rap":
            return idol.rapPotential / 100;
        case "stagePerformance":
            return (idol.stagePerformancePotential ??
                DEFAULT_SUPPORT_POTENTIALS.stagePerformancePotential) / 100;
        case "creativity":
            return (idol.creativityPotential ??
                DEFAULT_SUPPORT_POTENTIALS.creativityPotential) / 100;
        case "conceptExpression":
            return (idol.conceptExpressionPotential ??
                DEFAULT_SUPPORT_POTENTIALS.conceptExpressionPotential) / 100;
    }
}

export function calculateStateEfficiency(idol: IdolState): number {
    const energyScore = clamp(idol.energy, 0, 100) / 100;
    const motivationScore = clamp(idol.motivation, 0, 100) / 100;
    const stressRecoveryScore = (100 - clamp(idol.stress, 0, 100)) / 100;

    return clamp(
        energyScore * 0.4 +
        motivationScore * 0.4 +
        stressRecoveryScore * 0.2,
        0.4,
        1,
    );
}

export function applyGrowth(
    idol: IdolState,
    input: GrowthInput,
): GrowthResult {
    const baseGain = Math.max(0, input.baseGain);
    const potential = potentialMultiplier(idol, input.stat);
    const stateEfficiency = calculateStateEfficiency(idol);
    const calculatedGain = baseGain * potential * stateEfficiency;
    const before = input.stat === "conceptExpression"
        ? getConceptExpression(idol)
        : idol[input.stat];
    const maximumValue = Math.max(before, input.maximumValue ?? 100);
    const after = modifyStat(before, calculatedGain, 0, maximumValue);

    return {
        idol: {
            ...idol,
            [input.stat]: after,
        },
        stat: input.stat,
        baseGain,
        potentialMultiplier: potential,
        stateEfficiency,
        finalGain: after - before,
    };
}
