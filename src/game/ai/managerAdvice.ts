import type { GameState } from "../types/game";

export interface ManagerAdvice {
    headline: string;
    summary: string;
    priorities: string[];
}

export function generateManagerAdvice(state: GameState): ManagerAdvice {
    const priorities: string[] = [];

    if (state.idol.energy < 35 || state.idol.stress > 70) {
        priorities.push("优先安排休息，避免低体力和高压力削弱训练及舞台表现。 ");
    }

    if (state.fans.trust < 60) {
        priorities.push("增加真诚的粉丝沟通，修复长期信任后再尝试大幅转型。 ");
    }

    if (state.public.mediaAttention > state.public.publicReputation + 15) {
        priorities.push("当前关注度高于口碑，建议用实力内容承接流量。 ");
    }

    if (state.resources.productionQuality < 45) {
        priorities.push("先积累制作资源，避免过早启动下一次回归。 ");
    }

    const latestResult =
        state.projects.activeComeback?.result ??
        state.projects.comebackHistory.at(-1)?.result;

    if (latestResult?.chartPerformance === "hit") {
        priorities.push("延续本次成功的核心辨识度，同时保留小幅创新空间。 ");
    }

    if (priorities.length === 0) {
        priorities.push("当前状态稳定，可以根据市场趋势规划下一阶段的差异化路线。 ");
    }

    const strongestTrend = Object.entries(state.world.marketTrend).reduce(
        (strongest, current) => current[1] > strongest[1] ? current : strongest,
    );

    return {
        headline: "经纪人季度建议",
        summary: `当前人设为 ${state.idol.identity}，市场热度最高的方向是 ${strongestTrend[0]}（${strongestTrend[1]}）。`,
        priorities,
    };
}
