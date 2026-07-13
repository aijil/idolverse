import { concepts } from "../comeback";
import { visualConcepts } from "../data/visualConcepts";
import { genres } from "../song";
import type { ComebackResult } from "../types/comeback";
import type { FanState } from "../types/fan";
import type { GameState } from "../types/game";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";
import { evaluateComebackPlan } from "./comebackSystem";

export interface ReleaseExecution {
    state: GameState;
    result: ComebackResult;
}

const growthRates = {
    hit: { core: 0.1, casual: 0.3, talent: 0.15, visual: 0.2 },
    success: { core: 0.06, casual: 0.15, talent: 0.1, visual: 0.12 },
    average: { core: 0.03, casual: 0.06, talent: 0.04, visual: 0.05 },
    flop: { core: -0.02, casual: 0.01, talent: 0, visual: 0 },
} as const;

function classify(score: number): ComebackResult["chartPerformance"] {
    if (score >= 85) return "hit";
    if (score >= 70) return "success";
    if (score >= 50) return "average";
    return "flop";
}

function createReactions(performance: ComebackResult["chartPerformance"]) {
    switch (performance) {
        case "hit":
            return {
                fan: "这次回归终于找到了只有她能做到的方向！",
                media: "音源席卷榜单，舞台与概念引发广泛讨论。",
            };
        case "success":
            return {
                fan: "完成度很高，值得反复观看舞台。",
                media: "概念清晰，取得了稳定而亮眼的成绩。",
            };
        case "average":
            return {
                fan: "整体发挥稳定，但还缺少一个真正出圈的瞬间。",
                media: "核心粉反响积极，大众传播表现一般。",
            };
        case "flop":
            return {
                fan: "这次方向有些模糊，希望下一次更适合她。",
                media: "作品完成度与市场期待存在差距。",
            };
    }
}

function applyPromotionPeriod(
    state: GameState,
    hitProbability: number,
): { fans: FanState; reputation: number; attention: number; controversy: number; events: string[] } {
    const fans = { ...state.fans };
    let reputation = state.public.publicReputation;
    let attention = state.public.mediaAttention;
    let controversy = state.public.controversy;
    const events: string[] = [];

    if (state.idol.dance >= 70) {
        attention = modifyStat(attention, 8);
        fans.casualFans += 3000;
        events.push("第1周：首秀舞台表现亮眼，舞蹈片段开始传播。");
    } else if (state.idol.vocal < 50) {
        reputation = modifyStat(reputation, -5);
        controversy = modifyStat(controversy, 8);
        events.push("第1周：现场状态不稳，引发唱功讨论。");
    } else {
        attention = modifyStat(attention, 3);
        events.push("第1周：首秀舞台稳定完成。");
    }

    if (state.idol.visual >= 70) {
        fans.visualFans += 5000;
        attention = modifyStat(attention, 5);
        events.push("第2周：舞台直拍出圈，视觉粉快速增长。");
    } else {
        events.push("第2周：打歌造型获得核心粉稳定支持。");
    }

    if (attention >= 60) {
        fans.casualFans += 2500;
        events.push("第3周：媒体关注带来综艺邀约和新路人。");
    } else {
        fans.coreFans += 1000;
        events.push("第3周：核心粉组织应援，维持回归热度。");
    }

    if (hitProbability >= 70) {
        fans.talentFans += 3000;
        reputation = modifyStat(reputation, 3);
        events.push("第4周：安可舞台获得好评，实力讨论上升。");
    } else {
        events.push("第4周：打歌期平稳结束，团队开始复盘方向。");
    }

    return { fans, reputation, attention, controversy, events };
}

export function releaseComeback(state: GameState): ReleaseExecution {
    if (state.comeback.status !== "planning") {
        throw new Error("只有处于 planning 阶段的回归企划可以发行");
    }

    const concept = concepts.find((item) => item.name === state.comeback.concept);
    const genre = genres.find((item) => item.name === state.comeback.genre);
    const visualConcept = visualConcepts.find(
        (item) => item.name === state.comeback.visualConcept,
    );

    if (!concept || !genre || !visualConcept) {
        throw new Error("回归企划数据不完整，无法发行");
    }

    const evaluation = evaluateComebackPlan(state, {
        concept,
        genre,
        hookStrength: state.comeback.hookStrength,
        visualConcept,
        marketingBudget: state.comeback.marketingBudget,
    });
    const fanExpectation = (state.fans.coreSatisfaction + state.fans.trust) / 2;
    const publicReach = (state.public.publicReputation + state.public.mediaAttention) / 2;
    const songQuality = (evaluation.hookFit + state.comeback.productionQuality) / 2;
    const budgetScore = clamp(state.comeback.marketingBudget / 500, 0, 100);
    const musicScore = Math.round(
        songQuality * 0.45 + evaluation.marketFit * 0.25 + concept.accessibility * 0.3,
    );
    const salesScore = Math.round(
        fanExpectation * 0.5 + evaluation.expectedScore * 0.3 + state.resources.companySupport * 0.2,
    );
    const publicScore = Math.round(
        publicReach * 0.4 + concept.accessibility * 0.25 + budgetScore * 0.2 + evaluation.visualFit * 0.15,
    );
    const hitProbability = clamp(Math.round(
        evaluation.conceptFit * 0.15 +
        evaluation.marketFit * 0.15 +
        songQuality * 0.25 +
        fanExpectation * 0.2 +
        publicScore * 0.15 +
        evaluation.genreFit * 0.1,
    ), 0, 100);
    const chartPerformance = classify(hitProbability);
    const reactions = createReactions(chartPerformance);
    const rates = growthRates[chartPerformance];
    const identityConflict = concept.name !== state.idol.identity;
    const fansAfterRelease: FanState = {
        ...state.fans,
        coreFans: Math.max(0, Math.round(state.fans.coreFans * (1 + rates.core))),
        casualFans: Math.max(0, Math.round(state.fans.casualFans * (1 + rates.casual))),
        talentFans: Math.max(0, Math.round(state.fans.talentFans * (1 + rates.talent))),
        visualFans: Math.max(0, Math.round(state.fans.visualFans * (1 + rates.visual))),
        coreSatisfaction: modifyStat(
            state.fans.coreSatisfaction,
            (chartPerformance === "hit" ? 8 : chartPerformance === "flop" ? -8 : 3) -
                (identityConflict ? 5 : 0),
        ),
        casualSatisfaction: modifyStat(
            state.fans.casualSatisfaction,
            chartPerformance === "hit" ? 10 : chartPerformance === "flop" ? -3 : 3,
        ),
        talentSatisfaction: modifyStat(
            state.fans.talentSatisfaction,
            musicScore >= 70 ? 7 : -3,
        ),
        visualSatisfaction: modifyStat(
            state.fans.visualSatisfaction,
            evaluation.visualFit === 100 ? 7 : -3,
        ),
    };
    const promotion = applyPromotionPeriod(
        { ...state, fans: fansAfterRelease },
        hitProbability,
    );
    const publicChange =
        chartPerformance === "hit" ? 10 :
        chartPerformance === "success" ? 6 :
        chartPerformance === "average" ? 2 : -5;
    const supportChange =
        chartPerformance === "hit" ? 8 : chartPerformance === "flop" ? -5 : 2;
    const revenue = Math.round(salesScore * 1000);
    const result: ComebackResult = {
        musicScore,
        salesScore,
        publicScore,
        hitProbability,
        fanReaction: reactions.fan,
        mediaReaction: reactions.media,
        chartPerformance,
        promotionEvents: promotion.events,
    };

    return {
        state: {
            ...state,
            fans: promotion.fans,
            public: {
                publicReputation: modifyStat(promotion.reputation, publicChange),
                mediaAttention: modifyStat(promotion.attention, hitProbability >= 70 ? 10 : 4),
                controversy: promotion.controversy,
            },
            resources: {
                ...state.resources,
                money: Math.max(
                    0,
                    state.resources.money - state.comeback.marketingBudget + revenue,
                ),
                productionQuality: modifyStat(state.resources.productionQuality, -10),
                companySupport: modifyStat(state.resources.companySupport, supportChange),
            },
            time: {
                ...state.time,
                comebackCount: state.time.comebackCount + 1,
            },
            comeback: {
                ...state.comeback,
                status: "released",
                result,
            },
        },
        result,
    };
}
