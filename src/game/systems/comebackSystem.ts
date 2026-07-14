import type { Concept } from "../comeback";
import type { Genre } from "../song";
import type { CharismaVector } from "../types/charisma";
import type { VisualConcept } from "../types/comeback";
import type { GameState } from "../types/game";
import { clamp } from "../utils/clamp";

export interface ComebackPlanSelection {
    concept: Concept;
    genre: Genre;
    hookStrength: number;
    visualConcept: VisualConcept;
    marketingBudget: number;
}

export interface ComebackPlanEvaluation {
    conceptFit: number;
    marketFit: number;
    genreFit: number;
    hookFit: number;
    visualFit: number;
    productionScore: number;
    expectedScore: number;
    notes: string[];
}

export function calculateConceptFit(
    charisma: Pick<CharismaVector, keyof CharismaVector>,
    concept: Concept,
): number {
    const weightedScore =
        charisma.sexy * concept.style.sexy +
        charisma.fresh * concept.style.fresh +
        charisma.cute * concept.style.cute +
        charisma.chic * concept.style.chic +
        charisma.elegant * concept.style.elegant +
        charisma.quirky * concept.style.quirky;
    const totalWeight = Object.values(concept.style).reduce((sum, value) => sum + value, 0);

    return totalWeight === 0 ? 0 : clamp(Math.round(weightedScore / totalWeight), 0, 100);
}

function calculateHookFit(hookStrength: number, range: readonly [number, number]): number {
    const [minimum, maximum] = range;

    if (hookStrength >= minimum && hookStrength <= maximum) return 100;

    const distance = hookStrength < minimum
        ? minimum - hookStrength
        : hookStrength - maximum;

    return clamp(100 - distance * 3, 0, 100);
}

export function evaluateComebackPlan(
    state: GameState,
    selection: ComebackPlanSelection,
    conceptFitOverride?: number,
): ComebackPlanEvaluation {
    const conceptFit = conceptFitOverride === undefined
        ? calculateConceptFit(state.idol, selection.concept)
        : clamp(conceptFitOverride, 0, 100);
    const marketFit = state.world.marketTrend[selection.concept.marketTrend];
    const genreFit = selection.concept.suitableGenres.includes(selection.genre.name) ? 100 : 55;
    const hookFit = calculateHookFit(selection.hookStrength, selection.genre.hookRange);
    const visualFit =
        selection.concept.suitableVisuals.includes(selection.visualConcept.id) &&
        selection.visualConcept.suitableConcepts.includes(selection.concept.name)
            ? 100
            : 55;
    const productionScore = state.resources.productionQuality;
    const expectedScore = Math.round(
        conceptFit * 0.25 +
        marketFit * 0.2 +
        genreFit * 0.15 +
        hookFit * 0.2 +
        visualFit * 0.1 +
        productionScore * 0.1,
    );
    const notes = [
        genreFit === 100
            ? "歌曲类型与 Concept 高度一致。"
            : "歌曲类型带来新鲜感，但存在风格割裂风险。",
        hookFit === 100
            ? "Hook 位于该曲风的最佳区间。"
            : "Hook 偏离最佳区间，可能影响完整听感。",
        visualFit === 100
            ? "视觉方案能够强化本次 Concept。"
            : "视觉与音乐定位尚未完全统一。",
    ];

    return {
        conceptFit,
        marketFit,
        genreFit,
        hookFit,
        visualFit,
        productionScore,
        expectedScore,
        notes,
    };
}
