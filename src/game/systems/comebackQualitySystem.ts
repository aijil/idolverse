import { ABILITY_LABELS } from "../data/abilityConfig";
import { getGenreAbilityProfile } from "../data/genreAbilityProfiles";
import { COMEBACK_QUALITY_WEIGHTS } from "../data/comebackQualityConfig";
import type { ComebackQualityBreakdown } from "../types/comeback";
import type { IdolAbility } from "../types/idol";
import type { ComebackPerformanceSnapshot } from "../types/project";
import type { GenreId } from "../song";
import { clamp } from "../utils/clamp";

export interface ComebackQualityInput {
    genreId: GenreId;
    snapshot: ComebackPerformanceSnapshot;
    conceptFit: number;
}

function roundScore(value: number): number {
    return Math.round(value * 10) / 10;
}

function numericOrDefault(value: number | undefined, fallback = 50): number {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function calculateRecordingReadiness(
    snapshot: Pick<ComebackPerformanceSnapshot, "energy" | "motivation" | "stress">,
): number {
    return roundScore(clamp(
        numericOrDefault(snapshot.energy) * 0.4 +
        numericOrDefault(snapshot.motivation) * 0.4 +
        (100 - numericOrDefault(snapshot.stress)) * 0.2,
        0,
        100,
    ));
}

export function snapshotAbilityValue(
    snapshot: ComebackPerformanceSnapshot,
    ability: IdolAbility,
): number {
    return clamp(numericOrDefault(snapshot[ability]), 0, 100);
}

function createFeedback(
    genreName: string,
    genreAbilityScore: number,
    contributions: ComebackQualityBreakdown["focusAbilities"],
): string {
    const weakest = [...contributions].sort((left, right) => left.value - right.value)[0];
    const strongest = [...contributions].sort((left, right) => right.value - left.value)[0];

    if (genreAbilityScore >= 80) {
        return `${strongest.label}与其余重点能力很好地支撑了这次${genreName}方向。`;
    }

    const weaknessFeedback: Record<IdolAbility, string> = {
        visual: "视觉完成度不足，概念造型的说服力没有完全释放。",
        vocal: "歌唱稳定性不足，限制了作品氛围和现场评价。",
        rap: "Rap表达仍显薄弱，曲风需要的节奏与态度不够鲜明。",
        dance: "舞蹈完成度不足，编舞冲击力没有完全释放。",
        stagePerformance: "舞台表现不足，使重点段落缺少出圈瞬间。",
        creativity: "创造力不足，作品结构和记忆点显得较为保守。",
        conceptExpression: "概念表现力不足，音乐与视觉表达仍有割裂感。",
    };

    return weaknessFeedback[weakest.ability];
}

export function calculateComebackQuality(
    input: ComebackQualityInput,
): ComebackQualityBreakdown {
    const profile = getGenreAbilityProfile(input.genreId);
    const rawContributions: number[] = [];
    const focusAbilities = profile.primaryAbilities.map((focus) => {
        const value = snapshotAbilityValue(input.snapshot, focus.ability);
        const contribution = value * focus.weight;
        rawContributions.push(contribution);
        return {
            ability: focus.ability,
            label: ABILITY_LABELS[focus.ability],
            value: roundScore(value),
            weight: focus.weight,
            contribution: roundScore(contribution),
            reason: focus.reason,
        };
    });
    const genreAbilityScore = roundScore(
        rawContributions.reduce((sum, contribution) => sum + contribution, 0),
    );
    const conceptFit = roundScore(clamp(input.conceptFit, 0, 100));
    const productionQuality = roundScore(clamp(input.snapshot.productionQuality, 0, 100));
    const recordingReadiness = calculateRecordingReadiness(input.snapshot);
    const comebackQuality = roundScore(clamp(
        genreAbilityScore * COMEBACK_QUALITY_WEIGHTS.genreAbilityScore +
        conceptFit * COMEBACK_QUALITY_WEIGHTS.conceptFit +
        productionQuality * COMEBACK_QUALITY_WEIGHTS.productionQuality +
        recordingReadiness * COMEBACK_QUALITY_WEIGHTS.recordingReadiness,
        0,
        100,
    ));

    return {
        comebackQuality,
        genreAbilityScore,
        conceptFit,
        productionQuality,
        recordingReadiness,
        focusAbilities,
        feedback: createFeedback(profile.displayName, genreAbilityScore, focusAbilities),
    };
}
