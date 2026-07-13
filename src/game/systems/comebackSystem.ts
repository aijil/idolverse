import type { Concept } from "../comeback";
import type { Genre } from "../song";
import type { ComebackState, VisualConcept } from "../types/comeback";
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

export interface ComebackPlanningResult {
    state: GameState;
    comeback: ComebackState;
    evaluation: ComebackPlanEvaluation;
}

function calculateConceptFit(state: GameState, concept: Concept): number {
    const weightedScore =
        state.idol.sexy * concept.style.sexy +
        state.idol.fresh * concept.style.fresh +
        state.idol.cute * concept.style.cute +
        state.idol.chic * concept.style.chic +
        state.idol.elegant * concept.style.elegant +
        state.idol.quirky * concept.style.quirky;
    const totalWeight = Object.values(concept.style).reduce((sum, value) => sum + value, 0);

    return totalWeight === 0 ? 0 : clamp(Math.round(weightedScore / totalWeight), 0, 100);
}

function calculateHookFit(hookStrength: number, range: readonly [number, number]): number {
    const [minimum, maximum] = range;

    if (hookStrength >= minimum && hookStrength <= maximum) {
        return 100;
    }

    const distance = hookStrength < minimum
        ? minimum - hookStrength
        : hookStrength - maximum;

    return clamp(100 - distance * 3, 0, 100);
}

export function evaluateComebackPlan(
    state: GameState,
    selection: ComebackPlanSelection,
): ComebackPlanEvaluation {
    const conceptFit = calculateConceptFit(state, selection.concept);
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
    const notes: string[] = [];

    notes.push(
        genreFit === 100
            ? "歌曲类型与 Concept 高度一致。"
            : "歌曲类型带来新鲜感，但存在风格割裂风险。",
    );
    notes.push(
        hookFit === 100
            ? "Hook 位于该曲风的最佳区间。"
            : "Hook 偏离最佳区间，可能影响完整听感。",
    );
    notes.push(
        visualFit === 100
            ? "视觉方案能够强化本次 Concept。"
            : "视觉与音乐定位尚未完全统一。",
    );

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

export function planComeback(
    state: GameState,
    selection: ComebackPlanSelection,
): ComebackPlanningResult {
    const evaluation = evaluateComebackPlan(state, selection);
    const comeback: ComebackState = {
        status: "planning",
        concept: selection.concept.name,
        genre: selection.genre.name,
        hookStrength: clamp(selection.hookStrength, 0, 100),
        visualConcept: selection.visualConcept.name,
        productionQuality: state.resources.productionQuality,
        marketingBudget: Math.max(0, selection.marketingBudget),
        expectedScore: evaluation.expectedScore,
    };

    return {
        state: { ...state, comeback },
        comeback,
        evaluation,
    };
}
