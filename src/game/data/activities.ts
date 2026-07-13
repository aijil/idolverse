import type { Activity } from "../types/activity";

export const activities: Activity[] = [
    {
        id: "dance_training",
        name: "舞蹈训练",
        description: "进行一天专业舞蹈训练，提升舞蹈与舞台表现。",
        durationDays: 1,
        energyCost: 10,
        stressChange: 5,
        motivationChange: -1,
        effects: { dance: 5, stagePerformance: 3 },
    },
    {
        id: "vocal_training",
        name: "声乐训练",
        description: "进行一天声乐训练，提升演唱能力。",
        durationDays: 1,
        energyCost: 8,
        stressChange: 3,
        motivationChange: 0,
        effects: { vocal: 5 },
    },
    {
        id: "rap_training",
        name: "Rap训练",
        description: "进行一天节奏与表达训练，提升说唱能力。",
        durationDays: 1,
        energyCost: 8,
        stressChange: 3,
        motivationChange: 0,
        effects: { rap: 5 },
    },
    {
        id: "rest",
        name: "休息调整",
        description: "暂停工作七天，恢复体力、压力和行动动力。",
        durationDays: 7,
        energyCost: -25,
        stressChange: -15,
        motivationChange: 10,
        effects: {},
    },
];
