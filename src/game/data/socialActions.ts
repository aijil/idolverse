import type { SocialAction } from "../types/social";

export const socialActions: SocialAction[] = [
    {
        id: "practice",
        name: "公开练习室视频",
        description: "展示训练成果和努力过程",
        suitableIdentity: ["Performance Idol", "Girl Crush"],
        fanEffect: { core: 5, casual: 3, visual: 0, talent: 10 },
        publicEffect: { reputation: 5, attention: 5, controversy: 0 },
        cost: { energy: 5, stress: 3 },
    },
    {
        id: "photoshoot",
        name: "发布高级写真",
        description: "强化个人魅力和时尚形象",
        suitableIdentity: ["Luxury Femme", "Dark Elegant"],
        fanEffect: { core: 5, casual: 5, visual: 15, talent: 0 },
        publicEffect: { reputation: 8, attention: 8, controversy: 1 },
        cost: { energy: 3, stress: 2 },
    },
    {
        id: "daily",
        name: "分享生活日常",
        description: "拉近与粉丝的距离",
        suitableIdentity: ["Fresh Youth", "Y2K Youth", "Healing"],
        fanEffect: { core: 8, casual: 10, visual: 2, talent: 0 },
        publicEffect: { reputation: 3, attention: 5, controversy: 0 },
        cost: { energy: 2, stress: 0 },
    },
    {
        id: "controversial",
        name: "大胆表达观点",
        description: "提高讨论度，但可能引发争议",
        suitableIdentity: ["Girl Crush", "Experimental"],
        fanEffect: { core: 5, casual: 5, visual: 0, talent: 5 },
        publicEffect: { reputation: -2, attention: 20, controversy: 15 },
        cost: { energy: 2, stress: 8 },
    },
    {
        id: "chaotic",
        name: "搞怪直播互动",
        description: "用玩梗和即兴互动吸引年轻路人",
        suitableIdentity: ["Fresh Youth", "Performance Idol", "Experimental"],
        fanEffect: { core: 2, casual: 20, visual: -5, talent: 1 },
        publicEffect: { reputation: -1, attention: 12, controversy: 4 },
        cost: { energy: 4, stress: 4 },
    },
];
