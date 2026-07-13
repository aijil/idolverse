import type { GrowthStat, IdolState } from "../types/idol";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";

export interface GrowthInput {
    stat: GrowthStat;
    baseGain: number;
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
        case "creativity":
        case "elegantExpression":
            return 1;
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
    const before = idol[input.stat];
    const after = modifyStat(before, calculatedGain);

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
