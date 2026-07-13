export interface Song {
    genre: string;
    hook: number;
    emotion: string;
}

export interface Genre {
    name: string;
    description: string;
    hookRange: readonly [number, number];
}

export const genres: Genre[] = [
    {
        name: "Dance Pop",
        description: "强调节奏与大众传播性的舞曲流行风格",
        hookRange: [60, 85],
    },
    {
        name: "R&B",
        description: "重视氛围、音色和情绪表达",
        hookRange: [35, 65],
    },
    {
        name: "Hip-hop",
        description: "突出节奏、态度与成员个性",
        hookRange: [50, 80],
    },
    {
        name: "EDM",
        description: "依靠强烈能量与舞台爆发力推动传播",
        hookRange: [70, 95],
    },
    {
        name: "Experimental",
        description: "结构大胆、追求新鲜感和讨论度",
        hookRange: [20, 60],
    },
];
