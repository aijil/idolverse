import type { IdolState } from "../types/idol";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";

type TrainableAttribute =
    | "sexy"
    | "fresh"
    | "cute"
    | "chic"
    | "elegant"
    | "quirky"
    | "visual"
    | "vocal"
    | "dance"
    | "rap";

type SkillAttribute = "visual" | "vocal" | "dance" | "rap";
type PotentialAttribute =
    | "visualPotential"
    | "vocalPotential"
    | "dancePotential"
    | "rapPotential";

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

const potentialBySkill: Record<SkillAttribute, PotentialAttribute> = {
    visual: "visualPotential",
    vocal: "vocalPotential",
    dance: "dancePotential",
    rap: "rapPotential",
};

function isSkillAttribute(attribute: TrainableAttribute): attribute is SkillAttribute {
    return attribute in potentialBySkill;
}

export const trainings: TrainingAction[] = [
    {
        name: "Jazz Dance",
        description: "提升身体控制和舞台表现力，增强性感与艺术感",
        duration: 1,
        energyCost: 10,
        stressGain: 5,
        effects: { sexy: 3, elegant: 2, quirky: 2, dance: 5 },
    },
    {
        name: "Heels Dance",
        description: "强调力量和线条控制，适合成熟舞台路线",
        duration: 1,
        energyCost: 15,
        stressGain: 8,
        effects: { sexy: 5, chic: 2, elegant: 2, dance: 6 },
    },
    {
        name: "Hip-hop",
        description: "强化力量感和个人特色",
        duration: 1,
        energyCost: 12,
        stressGain: 6,
        effects: { chic: 4, quirky: 3, sexy: 2, dance: 5 },
    },
    {
        name: "Ballet",
        description: "提升身体线条和优雅气质",
        duration: 1,
        energyCost: 8,
        stressGain: 3,
        effects: { elegant: 5, fresh: 2, sexy: 1, dance: 4 },
    },
    {
        name: "Vocal Training",
        description: "提升稳定性和演唱能力",
        duration: 1,
        energyCost: 8,
        stressGain: 4,
        effects: { vocal: 6, fresh: 2, elegant: 2 },
    },
    {
        name: "Rap Training",
        description: "增强节奏感和舞台个性",
        duration: 1,
        energyCost: 8,
        stressGain: 4,
        effects: { rap: 6, chic: 3, quirky: 3 },
    },
];

export function calculateTraining(
    idol: IdolState,
    training: TrainingAction,
    intensity: TrainingIntensity = "normal",
    options: TrainingOptions = {},
): TrainingResult {
    const updatedIdol = { ...idol };
    const rules = intensityRules[intensity];
    const lowEnergyPenalty = idol.energy < 30;
    const efficiency = lowEnergyPenalty ? 0.5 : 1;
    const resourceMultiplier = clamp(options.resourceMultiplier ?? 1, 0.5, 1.2);

    for (const attribute of Object.keys(training.effects) as TrainableAttribute[]) {
        const baseGain = training.effects[attribute];

        if (baseGain === undefined) {
            continue;
        }

        const potentialMultiplier = isSkillAttribute(attribute)
            ? idol[potentialBySkill[attribute]] / 100
            : 1;
        const gain =
            baseGain *
            potentialMultiplier *
            efficiency *
            rules.gainMultiplier *
            resourceMultiplier;
        updatedIdol[attribute] = modifyStat(updatedIdol[attribute], gain);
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
