import type { FanInteraction, FanInteractionResult, FanOption } from "../types/fanInteraction";
import type { GameState } from "../types/game";
import { modifyStat } from "../utils/stat";
import {
    getFanInteractionRewardMultiplier,
    recordFanInteraction,
} from "./engagementSystem";

export interface FanInteractionExecution {
    state: GameState;
    result: FanInteractionResult;
}

function formatChange(label: string, before: number, after: number): string | null {
    const difference = after - before;

    if (difference === 0) {
        return null;
    }

    return `${label} ${difference > 0 ? "+" : ""}${difference}`;
}

function createReaction(option: FanOption): string {
    if (option.effects.trust >= 5) {
        return "听完你的解释，粉丝觉得你很认真，也愿意陪你一起成长。";
    }

    if (option.effects.trust < 0) {
        return "部分粉丝能够理解，但也有人觉得你没有说出真正的想法。";
    }

    return "粉丝被你的回答勾起了好奇心，开始期待接下来的舞台。";
}

export function executeFanInteraction(
    state: GameState,
    interaction: FanInteraction,
    option: FanOption,
): FanInteractionExecution {
    if (state.events.eventQueue.length > 0 || state.projects.activeComeback?.status === "promotion") {
        return {
            state,
            result: {
                success: false,
                interactionId: interaction.id,
                selectedText: option.text,
                changes: [],
                reaction: state.events.eventQueue.length > 0
                    ? "请先处理当前突发事件。"
                    : "打歌宣传期内暂时无法进行粉丝聊天。",
                rewardMultiplier: 0,
            },
        };
    }

    const rewardMultiplier = getFanInteractionRewardMultiplier(state.engagement);
    const scaled = (value: number) => value > 0 ? value * rewardMultiplier : value;
    const nextFans = {
        ...state.fans,
        coreSatisfaction: modifyStat(
            state.fans.coreSatisfaction,
            scaled(option.effects.core),
        ),
        casualSatisfaction: modifyStat(
            state.fans.casualSatisfaction,
            scaled(option.effects.casual),
        ),
        talentSatisfaction: modifyStat(
            state.fans.talentSatisfaction,
            scaled(option.effects.talent),
        ),
        visualSatisfaction: modifyStat(
            state.fans.visualSatisfaction,
            scaled(option.effects.visual),
        ),
        trust: modifyStat(state.fans.trust, scaled(option.effects.trust)),
    };
    const nextPublic = {
        ...state.public,
        publicReputation: modifyStat(
            state.public.publicReputation,
            scaled(option.effects.reputation),
        ),
    };
    const changes = [
        formatChange("核心粉满意度", state.fans.coreSatisfaction, nextFans.coreSatisfaction),
        formatChange("路人粉满意度", state.fans.casualSatisfaction, nextFans.casualSatisfaction),
        formatChange("实力粉满意度", state.fans.talentSatisfaction, nextFans.talentSatisfaction),
        formatChange("视觉粉满意度", state.fans.visualSatisfaction, nextFans.visualSatisfaction),
        formatChange("粉丝信任", state.fans.trust, nextFans.trust),
        formatChange("公众评价", state.public.publicReputation, nextPublic.publicReputation),
    ].filter((change): change is string => change !== null);

    const changedState: GameState = {
            ...state,
            fans: nextFans,
            public: nextPublic,
        };

    return {
        state: recordFanInteraction(changedState),
        result: {
            success: true,
            interactionId: interaction.id,
            selectedText: option.text,
            changes,
            reaction: rewardMultiplier === 0
                ? `${createReaction(option)} 本月频繁互动后，数值收益已进入递减阶段。`
                : createReaction(option),
            rewardMultiplier,
        },
    };
}
