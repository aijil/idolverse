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
];
