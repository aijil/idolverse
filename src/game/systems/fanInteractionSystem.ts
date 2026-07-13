import type { FanInteraction, FanInteractionResult, FanOption } from "../types/fanInteraction";
import type { GameState } from "../types/game";
import { modifyStat } from "../utils/stat";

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
    const nextFans = {
        ...state.fans,
        coreSatisfaction: modifyStat(
            state.fans.coreSatisfaction,
            option.effects.core,
        ),
        casualSatisfaction: modifyStat(
            state.fans.casualSatisfaction,
            option.effects.casual,
        ),
        talentSatisfaction: modifyStat(
            state.fans.talentSatisfaction,
            option.effects.talent,
        ),
        visualSatisfaction: modifyStat(
            state.fans.visualSatisfaction,
            option.effects.visual,
        ),
        trust: modifyStat(state.fans.trust, option.effects.trust),
    };
    const nextPublic = {
        ...state.public,
        publicReputation: modifyStat(
            state.public.publicReputation,
            option.effects.reputation,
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

    return {
        state: {
            ...state,
            fans: nextFans,
            public: nextPublic,
        },
        result: {
            interactionId: interaction.id,
            selectedText: option.text,
            changes,
            reaction: createReaction(option),
        },
    };
}
