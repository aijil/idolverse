import type { SuggestedContentType } from "../types/socialSuggestion";

export interface ActivitySocialSuggestionTemplate {
    sourceActivityId: string;
    title: string;
    description: string;
    suggestedContentType: SuggestedContentType;
    suggestedActionId: string;
    suggestedTone: string;
    draftOptions: string[];
    openLabel: string;
    declineLabel: string;
}

export const activitySocialSuggestionTemplates: ActivitySocialSuggestionTemplate[] = [
    {
        sourceActivityId: "hiphop_training",
        title: "要分享今天的Hip-hop训练吗？",
        description: "工作人员记录下了一段练习室片段。发布后可以展现你的舞台反差，也可能让粉丝开始猜测新的音乐方向。",
        suggestedContentType: "training_clip",
        suggestedActionId: "practice",
        suggestedTone: "努力感 / 神秘预告",
        draftOptions: [
            "今天也在练习室里一点点进步。这个节奏真的很上头。",
            "新的挑战正在解锁中。你们觉得这个风格适合我吗？",
            "最近常常听到这样的节拍。其他的先保密。",
        ],
        openLabel: "去SNS发布",
        declineLabel: "只保存，不公开",
    },
    {
        sourceActivityId: "vocal_training",
        title: "要让粉丝听一小段吗？",
        description: "老师保存了一小段练习录音。分享后可以展示你的进步，但公开练习状态也可能引发不同评价。",
        suggestedContentType: "vocal_practice",
        suggestedActionId: "practice",
        suggestedTone: "真诚 / 轻松分享",
        draftOptions: [
            "今天练习的一小段。还有很多需要进步的地方。",
            "最近很喜欢这段旋律，偷偷唱几句给你们听。",
            "今天也有认真练习。慢慢找到更稳定的声音。",
        ],
        openLabel: "去SNS发布清唱片段",
        declineLabel: "继续练习后再发",
    },
    {
        sourceActivityId: "magazine_shoot",
        title: "要发布杂志拍摄的幕后预告吗？",
        description: "今天的拍摄已经结束，摄影团队允许你提前分享一张不涉及正式造型的幕后照片，为正式刊登预热。",
        suggestedContentType: "magazine_preview",
        suggestedActionId: "photoshoot",
        suggestedTone: "专业 / 克制预告",
        draftOptions: [
            "今天完成了一次很有趣的拍摄。现场的大家都辛苦了。",
            "尝试了和平时不太一样的造型，正式照片公开时见。",
            "镜头之外，也在寻找新的表达方式。",
        ],
        openLabel: "去SNS发布幕后预告",
        declineLabel: "等杂志正式公开",
    },
    {
        sourceActivityId: "variety_recording",
        title: "要分享今天的节目录制吗？",
        description: "节目录制已经结束，你可以发布一张后台照片，但不能提前透露节目内容。",
        suggestedContentType: "variety_backstage",
        suggestedActionId: "daily",
        suggestedTone: "轻松 / 不剧透",
        draftOptions: [
            "今天录制得很开心，也认识了很多有趣的人。节目播出时见。",
            "笑了一整天的一次录制。不能剧透，但可以期待一下。",
            "今天的工作充满惊喜，剩下的等播出时再告诉大家。",
        ],
        openLabel: "去SNS发布后台照片",
        declineLabel: "等节目播出再说",
    },
];
