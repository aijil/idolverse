import { concepts } from "../comeback";
import { visualConcepts } from "../data/visualConcepts";
import { genres } from "../song";
import type { ComebackResult } from "../types/comeback";
import type { FanState } from "../types/fan";
import type { GameState } from "../types/game";
import { clamp } from "../utils/clamp";
import { modifyStat } from "../utils/stat";
import { settleReservedFunds } from "./resourceSystem";
import { evaluateComebackPlan } from "./comebackSystem";
import { calculateComebackQuality } from "./comebackQualitySystem";
import { isIdentityCompatibleWithConcept } from "../data/identityCompatibility";
import { getConceptExpression } from "../data/abilityConfig";
import { resolveGenreId } from "../song";
import type { ComebackPerformanceSnapshot } from "../types/project";
import { ensureComebackCharismaSnapshot } from "./comebackSnapshotSystem";
import {
    HIT_PROBABILITY_WEIGHTS,
    MARKETING_BUDGET_FOR_MAXIMUM_REACH,
    RELEASE_SCORE_WEIGHTS,
} from "../data/comebackQualityConfig";

export interface ReleaseExecution {
    state: GameState;
    result: ComebackResult;
}

export interface PromotionSettlement {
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

    const snapshot = state.projects.activeComeback?.performance;
    const dance = snapshot?.dance ?? state.idol.dance;
    const vocal = snapshot?.vocal ?? state.idol.vocal;
    const visual = snapshot?.visual ?? state.idol.visual;

    if (dance >= 70) {
        attention = modifyStat(attention, 8);
        fans.casualFans += 3000;
        events.push("第1周：首秀舞台表现亮眼，舞蹈片段开始传播。");
    } else if (vocal < 50) {
        reputation = modifyStat(reputation, -5);
        controversy = modifyStat(controversy, 8);
        events.push("第1周：现场状态不稳，引发唱功讨论。");
    } else {
        attention = modifyStat(attention, 3);
        events.push("第1周：首秀舞台稳定完成。");
    }

    if (visual >= 70) {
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

function currentPerformanceSnapshot(state: GameState): ComebackPerformanceSnapshot {
    return {
        visual: state.idol.visual,
        vocal: state.idol.vocal,
        rap: state.idol.rap,
        dance: state.idol.dance,
        stagePerformance: state.idol.stagePerformance,
        creativity: state.idol.creativity,
        conceptExpression: getConceptExpression(state.idol),
        energy: state.idol.energy,
        stress: state.idol.stress,
        motivation: state.idol.motivation,
        productionQuality: state.resources.productionQuality,
    };
}

export function releaseComeback(state: GameState): ReleaseExecution {
    const activeProject = state.projects.activeComeback;

    if (activeProject?.status !== "ready_to_release") {
        throw new Error("只有完成全部制作任务的回归企划可以发行");
    }
    const project = ensureComebackCharismaSnapshot(state, activeProject);
    const charismaSnapshot = project.charismaSnapshot;

    if (!charismaSnapshot) {
        throw new Error("回归企划魅力快照生成失败");
    }

    const concept = concepts.find((item) =>
        charismaSnapshot.conceptId
            ? item.id === charismaSnapshot.conceptId
            : item.name === charismaSnapshot.conceptName
    );
    const genre = genres.find((item) =>
        project.genreId ? item.id === project.genreId : item.name === project.genre
    );
    const visualConcept = visualConcepts.find(
        (item) => item.name === project.visualConcept,
    );

    if (!concept || !genre || !visualConcept) {
        throw new Error("回归企划数据不完整，无法发行");
    }

    const evaluation = evaluateComebackPlan(state, {
        concept,
        genre,
        hookStrength: project.hookStrength,
        visualConcept,
        marketingBudget: project.marketingBudget,
    }, charismaSnapshot.conceptFit);
    const fanExpectation = (state.fans.coreSatisfaction + state.fans.trust) / 2;
    const publicReach = (state.public.publicReputation + state.public.mediaAttention) / 2;
    const marketingReach = clamp(
        project.marketingBudget / MARKETING_BUDGET_FOR_MAXIMUM_REACH * 100,
        0,
        100,
    );
    const quality = calculateComebackQuality({
        genreId: project.genreId ?? resolveGenreId(project.genre),
        snapshot: project.performance ?? currentPerformanceSnapshot(state),
        conceptFit: evaluation.conceptFit,
    });
    const musicScore = Math.round(
        quality.comebackQuality * RELEASE_SCORE_WEIGHTS.music.quality +
        evaluation.marketFit * RELEASE_SCORE_WEIGHTS.music.market +
        concept.accessibility * RELEASE_SCORE_WEIGHTS.music.accessibility,
    );
    const salesScore = Math.round(
        fanExpectation * RELEASE_SCORE_WEIGHTS.sales.fanExpectation +
        quality.comebackQuality * RELEASE_SCORE_WEIGHTS.sales.quality +
        state.resources.companySupport * RELEASE_SCORE_WEIGHTS.sales.companySupport,
    );
    const publicScore = Math.round(
        publicReach * RELEASE_SCORE_WEIGHTS.public.publicReach +
        quality.comebackQuality * RELEASE_SCORE_WEIGHTS.public.quality +
        concept.accessibility * RELEASE_SCORE_WEIGHTS.public.accessibility +
        marketingReach * RELEASE_SCORE_WEIGHTS.public.marketing,
    );
    const hitProbability = clamp(Math.round(
        quality.comebackQuality * HIT_PROBABILITY_WEIGHTS.comebackQuality +
        evaluation.marketFit * HIT_PROBABILITY_WEIGHTS.marketFit +
        fanExpectation * HIT_PROBABILITY_WEIGHTS.fanExpectation +
        publicReach * HIT_PROBABILITY_WEIGHTS.publicReach +
        marketingReach * HIT_PROBABILITY_WEIGHTS.marketingReach,
    ), 0, 100);
    const chartPerformance = classify(hitProbability);
    const reactions = createReactions(chartPerformance);
    const rates = growthRates[chartPerformance];
    const identityConflict = !isIdentityCompatibleWithConcept(
        {
            identity: charismaSnapshot.identityName,
            identityId: charismaSnapshot.identityId,
        },
        concept.id,
    );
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
    const publicChange =
        chartPerformance === "hit" ? 10 :
        chartPerformance === "success" ? 6 :
        chartPerformance === "average" ? 2 : -5;
    const supportChange =
        chartPerformance === "hit" ? 8 : chartPerformance === "flop" ? -5 : 2;
    const settledResources = settleReservedFunds(
        state.resources,
        project.reservedMarketingBudget,
    );
    const result: ComebackResult = {
        musicScore,
        salesScore,
        publicScore,
        hitProbability,
        fanReaction: reactions.fan,
        mediaReaction: reactions.media,
        chartPerformance,
        promotionEvents: [],
        quality,
    };

    return {
        state: {
            ...state,
            fans: fansAfterRelease,
            public: {
                publicReputation: modifyStat(state.public.publicReputation, publicChange),
                mediaAttention: modifyStat(
                    state.public.mediaAttention,
                    hitProbability >= 70 ? 10 : 4,
                ),
                controversy: state.public.controversy,
            },
            resources: {
                ...settledResources,
                money: settledResources.money,
                productionQuality: modifyStat(state.resources.productionQuality, -10),
                companySupport: modifyStat(state.resources.companySupport, supportChange),
            },
            projects: {
                ...state.projects,
                activeComeback: {
                    ...project,
                    status: "promotion",
                    releasedAt: { ...state.time.date },
                    promotionStartedAt: { ...state.time.date },
                    reservedMarketingBudget: 0,
                    result,
                },
            },
        },
        result,
    };
}

export function settlePromotionPeriod(state: GameState): PromotionSettlement {
    const project = state.projects.activeComeback;

    if (project?.status !== "promotion" || !project.result) {
        throw new Error("当前没有可以结算的打歌宣传期");
    }

    const promotion = applyPromotionPeriod(state, project.result.hitProbability);
    const result: ComebackResult = {
        ...project.result,
        promotionEvents: promotion.events,
    };

    return {
        state: {
            ...state,
            fans: promotion.fans,
            public: {
                publicReputation: promotion.reputation,
                mediaAttention: promotion.attention,
                controversy: promotion.controversy,
            },
            resources: {
                ...state.resources,
                money: state.resources.money + Math.round(project.result.salesScore * 1000),
            },
            projects: {
                ...state.projects,
                activeComeback: { ...project, result },
            },
        },
        result,
    };
}
