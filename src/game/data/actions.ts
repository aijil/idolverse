import type { GameAction } from "../types/action";

export const actions: GameAction[] = [
    {
        id: "training",
        name: "专业训练",
        description: "提升舞台实力，但会消耗体力并增加压力",
        duration: 1,
        requirement: { energy: 10 },
        effects: {},
        system: "training",
    },
    {
        id: "rest",
        name: "休息",
        description: "恢复状态，降低压力",
        duration: 1,
        effects: {
            idol: { energy: 20, stress: -15 },
        },
    },
    {
        id: "sns",
        name: "SNS营业",
        description: "维持粉丝关系，提高曝光",
        duration: 1,
        effects: {
            fans: { casualFans: 1000, coreSatisfaction: 3 },
            public: { mediaAttention: 5 },
        },
    },
    {
        id: "comeback",
        name: "回归准备",
        description: "制作新作品，提高下一次回归质量",
        duration: 1,
        effects: {
            resources: { productionQuality: 5 },
        },
    },
];
