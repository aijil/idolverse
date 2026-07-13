import type { FanInteraction } from "../types/fanInteraction";

export const fanInteractions: FanInteraction[] = [
    {
        id: "style_change",
        question: "这次回归风格变化很大，是为什么呢？",
        fanType: "core",
        options: [
            {
                text: "想挑战新的自己，希望大家陪我成长",
                effects: {
                    core: 8,
                    casual: 5,
                    talent: 5,
                    visual: 0,
                    trust: 10,
                    reputation: 3,
                },
            },
            {
                text: "这是公司安排的，希望大家理解",
                effects: {
                    core: -3,
                    casual: 2,
                    talent: 5,
                    visual: 0,
                    trust: -5,
                    reputation: 0,
                },
            },
            {
                text: "不要问啦，看舞台就知道啦",
                effects: {
                    core: 2,
                    casual: 8,
                    talent: 0,
                    visual: 3,
                    trust: 0,
                    reputation: 0,
                },
            },
        ],
    },
];
