import type { IdolAbility } from "../types/idol";
import type { GenreId } from "../song";

export interface GenreAbilityFocus {
    ability: IdolAbility;
    weight: number;
    reason: string;
}

export interface GenreAbilityProfile {
    genreId: GenreId;
    displayName: string;
    primaryAbilities: readonly [GenreAbilityFocus, GenreAbilityFocus, GenreAbilityFocus];
    description: string;
    recommendedActivityIds: readonly string[];
}

export const genreAbilityProfiles: Record<GenreId, GenreAbilityProfile> = {
    dance_pop: {
        genreId: "dance_pop",
        displayName: "Dance Pop",
        primaryAbilities: [
            { ability: "dance", weight: 0.45, reason: "高完成度编舞是舞曲流行的核心。" },
            { ability: "stagePerformance", weight: 0.35, reason: "舞台感染力决定副歌传播。" },
            { ability: "visual", weight: 0.2, reason: "鲜明视觉帮助大众快速记住作品。" },
        ],
        description: "强调编舞、舞台感染力和视觉记忆点。",
        recommendedActivityIds: ["dance_training", "jazz_training", "heels_training", "beauty_care"],
    },
    rnb: {
        genreId: "rnb",
        displayName: "R&B",
        primaryAbilities: [
            { ability: "vocal", weight: 0.5, reason: "音色与稳定演唱支撑歌曲氛围。" },
            { ability: "conceptExpression", weight: 0.3, reason: "细腻表达决定情绪说服力。" },
            { ability: "visual", weight: 0.2, reason: "视觉质感强化成熟氛围。" },
        ],
        description: "强调歌唱、情绪表达和视觉质感。",
        recommendedActivityIds: ["vocal_training", "ballet_training", "magazine_shoot", "beauty_care"],
    },
    hip_hop: {
        genreId: "hip_hop",
        displayName: "Hip-hop",
        primaryAbilities: [
            { ability: "rap", weight: 0.5, reason: "节奏、咬字与态度决定说服力。" },
            { ability: "dance", weight: 0.3, reason: "律动完成度支撑整体表演。" },
            { ability: "stagePerformance", weight: 0.2, reason: "台风放大个人特色。" },
        ],
        description: "强调Rap表达、律动和台风。",
        recommendedActivityIds: ["rap_training", "hiphop_training", "jazz_training", "heels_training"],
    },
    edm: {
        genreId: "edm",
        displayName: "EDM",
        primaryAbilities: [
            { ability: "dance", weight: 0.4, reason: "强节拍需要稳定的高强度舞蹈。" },
            { ability: "stagePerformance", weight: 0.35, reason: "爆发式台风驱动现场能量。" },
            { ability: "creativity", weight: 0.25, reason: "创意帮助电子舞台形成记忆点。" },
        ],
        description: "强调舞蹈爆发、舞台能量和创意设计。",
        recommendedActivityIds: ["dance_training", "jazz_training", "heels_training", "hobby_class"],
    },
    experimental: {
        genreId: "experimental",
        displayName: "Experimental",
        primaryAbilities: [
            { ability: "creativity", weight: 0.45, reason: "新结构需要足够创意完成统一表达。" },
            { ability: "conceptExpression", weight: 0.3, reason: "概念表现力降低实验作品的割裂感。" },
            { ability: "rap", weight: 0.25, reason: "节奏表达帮助非常规段落建立重心。" },
        ],
        description: "强调创意、概念表达和节奏个性。",
        recommendedActivityIds: ["hobby_class", "ballet_training", "heels_training", "magazine_shoot", "rap_training"],
    },
};

export function getGenreAbilityProfile(genreId: GenreId): GenreAbilityProfile {
    return genreAbilityProfiles[genreId];
}

export function getGenreNamesForActivity(activityId: string): string[] {
    return Object.values(genreAbilityProfiles)
        .filter((profile) => profile.recommendedActivityIds.includes(activityId))
        .map((profile) => profile.displayName);
}
