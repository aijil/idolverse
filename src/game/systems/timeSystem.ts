import type { GameState } from "../types/game";
import type { GameDate } from "../types/date";
import type { MarketTrend } from "../types/world";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";
import { advanceActiveProjectOneDay } from "./projectProgressSystem";
import {
    resetMonthlyEngagement,
    settleMonthlyEngagement,
} from "./engagementSystem";
import {
    enqueueDecemberCollaboration,
    enqueueSummerFestivalAtMonthBoundary,
    guaranteeSummerFestivalAtSeasonEnd,
} from "./careerEventSystem";
import { checkMonthlyEvent } from "./eventSystem";

const DAYS_PER_MONTH = 30;
const MONTHS_PER_YEAR = 12;
const MARKET_REFRESH_CHANCE = 0.25;
const MARKET_MAX_CHANGE = 10;

export type MonthlyResetHandler = (state: GameState) => GameState;

export interface AdvanceTimeOptions {
    applyNaturalRecovery?: boolean;
    monthlyReset?: MonthlyResetHandler;
}

// 兼容现有调用方的类型名称。
export type AdvanceMonthOptions = AdvanceTimeOptions;

export function resetMonthlyCounters(state: GameState): GameState {
    return resetMonthlyEngagement(settleMonthlyEngagement(state));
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

function retainRecentProcessedMonths(keys: string[], nextKey: string): string[] {
    return [...new Set([...keys, nextKey])]
        .sort((left, right) => {
            const [leftYear, leftMonth] = left.split("-").map(Number);
            const [rightYear, rightMonth] = right.split("-").map(Number);
            return leftYear * 12 + leftMonth - (rightYear * 12 + rightMonth);
        })
        .slice(-24);
}

function nextDate(date: GameDate): GameDate {
    if (date.day < DAYS_PER_MONTH) {
        return { ...date, day: date.day + 1 };
    }

    if (date.month < MONTHS_PER_YEAR) {
        return { year: date.year, month: date.month + 1, day: 1 };
    }

    return { year: date.year + 1, month: 1, day: 1 };
}

export function processMonthBoundary(
    state: GameState,
    random: () => number,
    options: AdvanceTimeOptions,
): GameState {
    const periodKey = `${state.time.date.year}-${String(state.time.date.month).padStart(2, "0")}`;
    if (state.events.processedMonthKeys.includes(periodKey)) return state;

    const engagementResetState = resetMonthlyCounters(state);
    const resetState = options.monthlyReset
        ? options.monthlyReset(engagementResetState)
        : engagementResetState;
    const marketChanges = random() < MARKET_REFRESH_CHANCE;
    const entersNewYear = resetState.time.date.month === 1;
    const applyNaturalRecovery = options.applyNaturalRecovery ?? true;
    const currentYearComebackCount = resetState.projects.comebackHistory.filter(
        (entry) => entry.releasedAt.year === resetState.time.date.year,
    ).length;

    const settledState: GameState = {
        ...resetState,
        time: {
            ...resetState.time,
            comebackCount: currentYearComebackCount,
        },
        idol: {
            ...resetState.idol,
            energy: applyNaturalRecovery
                ? modifyStat(resetState.idol.energy, 15)
                : resetState.idol.energy,
            stress: applyNaturalRecovery
                ? modifyStat(resetState.idol.stress, -5)
                : resetState.idol.stress,
            age: entersNewYear
                ? resetState.idol.age + 1
                : resetState.idol.age,
            careerYear: entersNewYear
                ? resetState.idol.careerYear + 1
                : resetState.idol.careerYear,
        },
        world: marketChanges
            ? {
                ...resetState.world,
                marketTrend: refreshMarketTrends(resetState.world.marketTrend, random),
            }
            : resetState.world,
    };

    const summerState = enqueueSummerFestivalAtMonthBoundary(settledState, random);
    const guaranteedSummerState = guaranteeSummerFestivalAtSeasonEnd(summerState);
    const seasonalState = enqueueDecemberCollaboration(guaranteedSummerState);
    const randomEventState = checkMonthlyEvent(seasonalState, random).state;

    return {
        ...randomEventState,
        events: {
            ...randomEventState.events,
            processedMonthKeys: retainRecentProcessedMonths(
                randomEventState.events.processedMonthKeys,
                periodKey,
            ),
        },
    };
}

export function advanceDays(
    state: GameState,
    days: number,
    random: () => number = Math.random,
    options: AdvanceTimeOptions = {},
): GameState {
    const elapsedDays = Math.max(0, Math.floor(days));
    let advancedState = state;

    for (let elapsed = 0; elapsed < elapsedDays; elapsed += 1) {
        const date = nextDate(advancedState.time.date);
        const entersNewMonth = date.day === 1;

        advancedState = {
            ...advancedState,
            time: {
                ...advancedState.time,
                currentYear: date.year,
                currentMonth: date.month,
                date,
                totalDays: advancedState.time.totalDays + 1,
            },
        };

        advancedState = advanceActiveProjectOneDay(advancedState);

        if (entersNewMonth) {
            advancedState = processMonthBoundary(advancedState, random, options);
        }
    }

    return advancedState;
}

export function advanceMonth(
    state: GameState,
    random: () => number = Math.random,
    options: AdvanceMonthOptions = {},
): GameState {
    return advanceDays(state, DAYS_PER_MONTH, random, options);
}
