import type { GameState } from "../types/game";
import type { MarketTrend } from "../types/world";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";

const MARKET_REFRESH_CHANCE = 0.25;
const MARKET_MAX_CHANGE = 10;

export interface AdvanceMonthOptions {
    applyNaturalRecovery?: boolean;
}

export function refreshMarketTrends(
    trends: MarketTrend,
    random: () => number = Math.random,
): MarketTrend {
    const updatedTrends = { ...trends };

    for (const trend of Object.keys(updatedTrends) as (keyof MarketTrend)[]) {
        const change = (random() * 2 - 1) * MARKET_MAX_CHANGE;
        updatedTrends[trend] = clamp(Math.round(updatedTrends[trend] + change), 0, 100);
    }

    return updatedTrends;
}

export function advanceMonth(
    state: GameState,
    random: () => number = Math.random,
    options: AdvanceMonthOptions = {},
): GameState {
    const crossesYear = state.time.currentMonth === 12;
    const marketChanges = random() < MARKET_REFRESH_CHANCE;
    const applyNaturalRecovery = options.applyNaturalRecovery ?? true;

    return {
        ...state,
        idol: {
            ...state.idol,
            energy: applyNaturalRecovery
                ? modifyStat(state.idol.energy, 15)
                : state.idol.energy,
            stress: applyNaturalRecovery
                ? modifyStat(state.idol.stress, -5)
                : state.idol.stress,
            age: crossesYear ? state.idol.age + 1 : state.idol.age,
            careerYear: crossesYear
                ? state.idol.careerYear + 1
                : state.idol.careerYear,
        },
        world: marketChanges
            ? {
                ...state.world,
                marketTrend: refreshMarketTrends(state.world.marketTrend, random),
            }
            : state.world,
        time: {
            ...state.time,
            currentMonth: crossesYear ? 1 : state.time.currentMonth + 1,
            currentYear: crossesYear
                ? state.time.currentYear + 1
                : state.time.currentYear,
        },
    };
}
