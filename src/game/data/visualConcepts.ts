import type { VisualConcept } from "../types/comeback";

export const visualConcepts: VisualConcept[] = [
    {
        id: "luxury",
        name: "Luxury",
        description: "黑金、极简与奢华质感",
        suitableConcepts: ["Luxury Femme"],
        style: { sexy: 35, fresh: 0, cute: 0, chic: 20, elegant: 45, quirky: 0 },
    },
    {
        id: "school",
        name: "School",
        description: "清新校园与甜美青春感",
        suitableConcepts: ["Y2K Youth"],
        style: { sexy: 0, fresh: 50, cute: 40, chic: 0, elegant: 0, quirky: 10 },
    },
    {
        id: "dark_fantasy",
        name: "Dark Fantasy",
        description: "暗黑叙事、戏剧感与奇幻世界观",
        suitableConcepts: ["Cyber Fantasy"],
        style: { sexy: 10, fresh: 0, cute: 0, chic: 35, elegant: 15, quirky: 40 },
    },
    {
        id: "cyber",
        name: "Cyber",
        description: "未来科技、霓虹与数字世界",
        suitableConcepts: ["Cyber Fantasy"],
        style: { sexy: 10, fresh: 0, cute: 0, chic: 40, elegant: 0, quirky: 50 },
    },
    {
        id: "vintage",
        name: "Vintage",
        description: "复古色彩、柔和质感与经典造型",
        suitableConcepts: ["Y2K Youth", "Luxury Femme"],
        style: { sexy: 5, fresh: 40, cute: 10, chic: 0, elegant: 40, quirky: 5 },
    },
];
