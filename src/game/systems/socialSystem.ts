import type { GameState } from "../types/game";
import type { SocialAction, SocialResult } from "../types/social";
import { modifyStat } from "../utils/stat";
import {
    canPublishSocialPost,
    recordSocialPost,
} from "./engagementSystem";

const MATCH_MULTIPLIER = 1.5;
const CONFLICT_MULTIPLIER = 0.7;
const FANS_PER_EFFECT_POINT = 100;

export interface SocialExecution {
    state: GameState;
    result: SocialResult;
}

function scaled(value: number, multiplier: number): number {
    return Math.round(value * multiplier);
}

function satisfactionChange(effect: number, multiplier: number): number {
    if (effect === 0) {
        return 0;
    }

    return effect > 0 ? multiplier : -multiplier;
}

export function previewSocialAction(
    state: GameState,
    action: SocialAction,
): SocialResult {
    const availability = canPublishSocialPost(state);
    const identityMatched = action.suitableIdentity.includes(state.idol.identity);
    const multiplier = identityMatched ? MATCH_MULTIPLIER : CONFLICT_MULTIPLIER;
    const fanChanges = {
        core: scaled(action.fanEffect.core * FANS_PER_EFFECT_POINT, multiplier),
        casual: scaled(action.fanEffect.casual * FANS_PER_EFFECT_POINT, multiplier),
        visual: scaled(action.fanEffect.visual * FANS_PER_EFFECT_POINT, multiplier),
        talent: scaled(action.fanEffect.talent * FANS_PER_EFFECT_POINT, multiplier),
    };
    const publicChanges = {
        reputation: scaled(action.publicEffect.reputation, multiplier),
        attention: scaled(action.publicEffect.attention, multiplier),
        controversy: scaled(action.publicEffect.controversy, multiplier),
    };

    const feedback = identityMatched
        ? ["内容与当前人设高度一致，营业效果获得加成。"]
        : ["内容与当前人设存在偏差，部分粉丝对品牌一致性产生疑问。"];

    if (action.id === "photoshoot" && identityMatched) {
        feedback.push("高级形象得到强化，视觉粉与品牌感明显提升。");
    }

    if (action.id === "chaotic") {
        feedback.push(
            identityMatched
                ? "轻松互动吸引了大量年轻路人。"
                : "路人讨论增加，但部分视觉粉认为风格偏离原有定位。",
        );
    }

    if (action.id === "controversial") {
        feedback.push("讨论度快速上升，同时需要留意争议继续扩散。 ");
    }

    const hasEnergy = state.idol.energy >= action.cost.energy;
    const success = availability.allowed && hasEnergy;

    return {
        success,
        actionId: action.id,
        title: success
            ? `${action.name}预计反馈`
            : `${action.name}无法发布`,
        identityMatched,
        multiplier,
        fanChanges,
        publicChanges,
        feedback: !availability.allowed
            ? [availability.reason]
            : hasEnergy
                ? feedback
                : ["当前体力不足，请先安排休息。"],
    };
}

export function executeSocialAction(
    state: GameState,
    action: SocialAction,
): SocialExecution {
    const result = previewSocialAction(state, action);

    if (!result.success) {
        return { state, result };
    }

    const changedState: GameState = {
            ...state,
            idol: {
                ...state.idol,
                energy: modifyStat(state.idol.energy, -action.cost.energy),
                stress: modifyStat(state.idol.stress, action.cost.stress),
            },
            fans: {
                ...state.fans,
                coreFans: Math.max(0, state.fans.coreFans + result.fanChanges.core),
                casualFans: Math.max(0, state.fans.casualFans + result.fanChanges.casual),
                visualFans: Math.max(0, state.fans.visualFans + result.fanChanges.visual),
                talentFans: Math.max(0, state.fans.talentFans + result.fanChanges.talent),
                coreSatisfaction: modifyStat(
                    state.fans.coreSatisfaction,
                    satisfactionChange(action.fanEffect.core, result.multiplier),
                ),
                casualSatisfaction: modifyStat(
                    state.fans.casualSatisfaction,
                    satisfactionChange(action.fanEffect.casual, result.multiplier),
                ),
                visualSatisfaction: modifyStat(
                    state.fans.visualSatisfaction,
                    satisfactionChange(action.fanEffect.visual, result.multiplier),
                ),
                talentSatisfaction: modifyStat(
                    state.fans.talentSatisfaction,
                    satisfactionChange(action.fanEffect.talent, result.multiplier),
                ),
            },
            public: {
                publicReputation: modifyStat(
                    state.public.publicReputation,
                    result.publicChanges.reputation,
                ),
                mediaAttention: modifyStat(
                    state.public.mediaAttention,
                    result.publicChanges.attention,
                ),
                controversy: modifyStat(
                    state.public.controversy,
                    result.publicChanges.controversy,
                ),
            },
        };

    return {
        state: recordSocialPost(changedState),
        result: {
            ...result,
            title: `${action.name}发布完成`,
        },
    };
}
