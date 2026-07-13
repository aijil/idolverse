import type { CollaborationPartner } from "../types/careerEvent";

export const collaborationPartners: CollaborationPartner[] = [
    {
        id: "nova_rush",
        name: "NOVA RUSH",
        positioning: "强舞台型组合",
        strengths: ["高强度舞蹈", "爆发式舞台表现"],
        partnerVector: { dance: 92, stagePerformance: 94, rap: 78, vocal: 64 },
        desiredPlayerStats: ["vocal", "visual", "conceptExpression"],
        compatibleIdentities: ["Luxury Femme", "Fresh Youth"],
        fitReason: "你的稳定唱功或视觉表达能够补足对方偏重舞蹈的舞台结构。",
    },
    {
        id: "velvet_note",
        name: "VELVET NOTE",
        positioning: "强唱功型组合",
        strengths: ["稳定现场", "层次丰富的和声"],
        partnerVector: { vocal: 94, conceptExpression: 84, stagePerformance: 72 },
        desiredPlayerStats: ["dance", "rap", "stagePerformance"],
        compatibleIdentities: ["Performance Idol", "Cyber Fantasy"],
        fitReason: "你的律动与舞台能量能为对方的唱功舞台增加视觉爆发点。",
    },
    {
        id: "prism_lab",
        name: "PRISM LAB",
        positioning: "概念创意型组合",
        strengths: ["实验性概念", "强视觉叙事"],
        partnerVector: { creativity: 95, visual: 88, quirky: 90, chic: 80 },
        desiredPlayerStats: ["visual", "creativity", "quirky"],
        compatibleIdentities: ["Cyber Fantasy", "Luxury Femme"],
        fitReason: "你的视觉、创意或特殊人设能与对方共同完成更完整的概念叙事。",
    },
];
