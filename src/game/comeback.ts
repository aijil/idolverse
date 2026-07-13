import type { MarketTrend } from "./types/world";
import type { ConceptId } from "./types/identity";

export interface Concept {
    id: ConceptId;
    name: string;
    description: string;

    // 六维魅力需求
    style: {
        sexy: number;
        fresh: number;
        cute: number;
        chic: number;
        elegant: number;
        quirky: number;
    };

    // 粉丝倾向
    audience: {
        core: number;
        casual: number;
        visual: number;
        talent: number;
    };

    // 大众接受度
    accessibility: number;
    coreTraits: string[];
    suitableGenres: string[];
    suitableVisuals: string[];
    marketTrend: keyof MarketTrend;
}

export const concepts: Concept[] = [
    {
        id: "luxury_femme",
        name: "Luxury Femme",
        description: "高级、自信、女性魅力路线",
        style: {
            sexy: 40,
            fresh: 0,
            cute: 0,
            chic: 20,
            elegant: 50,
            quirky: 0,
        },
        audience: {
            core: 20,
            casual: 10,
            visual: 30,
            talent: 10,
        },
        accessibility: 70,
        coreTraits: ["高级", "成熟", "自信"],
        suitableGenres: ["R&B", "Dance Pop"],
        suitableVisuals: ["luxury", "vintage"],
        marketTrend: "Luxury",
    },
    {
        id: "y2k_youth",
        name: "Y2K Youth",
        description: "自然青春、复古少女感",
        style: {
            sexy: 0,
            fresh: 40,
            cute: 40,
            chic: 0,
            elegant: 0,
            quirky: 20,
        },
        audience: {
            core: 15,
            casual: 30,
            visual: 15,
            talent: 5,
        },
        accessibility: 90,
        coreTraits: ["青春", "自然", "复古"],
        suitableGenres: ["Dance Pop", "Hip-hop"],
        suitableVisuals: ["school", "vintage"],
        marketTrend: "Y2K",
    },
    {
        id: "cyber_fantasy",
        name: "Cyber Fantasy",
        description: "未来科技、强世界观路线",
        style: {
            sexy: 10,
            fresh: 0,
            cute: 0,
            chic: 30,
            elegant: 20,
            quirky: 50,
        },
        audience: {
            core: 30,
            casual: 5,
            visual: 20,
            talent: 20,
        },
        accessibility: 50,
        coreTraits: ["未来", "实验", "世界观"],
        suitableGenres: ["EDM", "Experimental"],
        suitableVisuals: ["cyber", "dark_fantasy"],
        marketTrend: "Cyber",
    },
];
