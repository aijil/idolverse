import type { GrowthStat, IdolState } from "../types/idol";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";
import { applyGrowth, calculateStateEfficiency } from "./growthSystem";

type TrainableAttribute = GrowthStat;

export type TrainingIntensity = "low" | "normal" | "high";

export interface TrainingAction {
    name: string;
    description: string;
    duration: number;
    energyCost: number;
    stressGain: number;
    effects: Partial<Record<TrainableAttribute, number>>;
}

export interface TrainingResult {
    idol: IdolState;
    efficiency: number;
    injuryRisk: number;
    lowEnergyPenalty: boolean;
}

export interface TrainingOptions {
    resourceMultiplier?: number;
}

interface IntensityRules {
    gainMultiplier: number;
    costMultiplier: number;
    riskBonus: number;
}

const intensityRules: Record<TrainingIntensity, IntensityRules> = {
    low: { gainMultiplier: 0.75, costMultiplier: 0.7, riskBonus: 0 },
    normal: { gainMultiplier: 1, costMultiplier: 1, riskBonus: 0 },
    high: { gainMultiplier: 1.35, costMultiplier: 1.5, riskBonus: 15 },
};

export const trainings: TrainingAction[] = [
    {
        name: "Jazz Dance",
        description: "提升身体控制、舞蹈能力和舞台表现力",
        duration: 1,
        energyCost: 10,
        stressGain: 5,
        effects: { dance: 5, stagePerformance: 3 },
    },
    {
        name: "Heels Dance",
        description: "强调力量和线条控制，适合成熟舞台路线",
        duration: 1,
        energyCost: 15,
        stressGain: 8,
        effects: { dance: 6, stagePerformance: 5 },
    },
    {
        name: "Hip-hop",
        description: "强化力量感和个人特色",
        duration: 1,
        energyCost: 12,
        stressGain: 6,
        effects: { dance: 5, rap: 2, stagePerformance: 2 },
    },
    {
        name: "Ballet",
        description: "提升身体线条和优雅气质",
        duration: 1,
        energyCost: 8,
        stressGain: 3,
        effects: { dance: 4, conceptExpression: 5 },
    },
    {
        name: "Vocal Training",
        description: "提升稳定性和演唱能力",
        duration: 1,
        energyCost: 8,
        stressGain: 4,
        effects: { vocal: 6 },
    },
    {
        name: "Rap Training",
        description: "增强节奏感和舞台个性",
        duration: 1,
        energyCost: 8,
        stressGain: 4,
        effects: { rap: 6 },
    },
];

export function calculateTraining(
    idol: IdolState,
    training: TrainingAction,
    intensity: TrainingIntensity = "normal",
    options: TrainingOptions = {},
): TrainingResult {
    let updatedIdol = { ...idol };
    const rules = intensityRules[intensity];
    const lowEnergyPenalty = idol.energy < 30;
    const resourceMultiplier = clamp(options.resourceMultiplier ?? 1, 0.5, 1.2);
    const stateEfficiency = calculateStateEfficiency(idol);
    const efficiency = stateEfficiency * rules.gainMultiplier * resourceMultiplier;

    for (const attribute of Object.keys(training.effects) as TrainableAttribute[]) {
        const baseGain = training.effects[attribute];

        if (baseGain === undefined) {
            continue;
        }

        updatedIdol = applyGrowth(updatedIdol, {
            stat: attribute,
            baseGain: baseGain * rules.gainMultiplier * resourceMultiplier,
        }).idol;
    }

    updatedIdol.energy = modifyStat(
        updatedIdol.energy,
        -training.energyCost * rules.costMultiplier,
    );
    updatedIdol.stress = modifyStat(
        updatedIdol.stress,
        training.stressGain * rules.costMultiplier,
    );

    const injuryRisk = clamp(
        5 + (lowEnergyPenalty ? 25 : 0) + (idol.stress >= 80 ? 20 : 0) + rules.riskBonus,
        0,
        100,
    );

    return { idol: updatedIdol, efficiency, injuryRisk, lowEnergyPenalty };
}

export function applyTraining(
    idol: IdolState,
    training: TrainingAction,
    intensity: TrainingIntensity = "normal",
): IdolState {
    return calculateTraining(idol, training, intensity).idol;
}
