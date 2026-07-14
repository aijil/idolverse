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
        sourceActivityId: "dance_training",
        title: "要分享今天的舞蹈训练吗？",
        description: "练习室留下了一段基础编舞片段，可以让粉丝看到你稳定积累的过程。",
        suggestedContentType: "dance_practice",
        suggestedActionId: "practice",
        suggestedTone: "认真 / 成长记录",
        draftOptions: ["今天也把基本功练扎实了一点。", "重复练习以后，动作终于更顺了。", "练习室的一小段记录，继续进步中。"],
        openLabel: "去SNS发布练习片段",
        declineLabel: "只保存练习记录",
    },
    {
        sourceActivityId: "rap_training",
        title: "要分享今天的Rap练习吗？",
        description: "老师录下了一段节奏练习，可以展示咬字和律动的进步。",
        suggestedContentType: "rap_practice",
        suggestedActionId: "practice",
        suggestedTone: "自信 / 专注",
        draftOptions: ["今天在重新打磨节奏和咬字。", "同一句练很多遍，终于找到更舒服的律动。", "练习片段掉落，下一次会更稳。"],
        openLabel: "去SNS发布Rap片段",
        declineLabel: "继续打磨后再发",
    },
    {
        sourceActivityId: "ballet_training",
        title: "要分享今天的Ballet训练吗？",
        description: "形体训练记录很适合展示线条控制与概念表现力。",
        suggestedContentType: "dance_practice",
        suggestedActionId: "practice",
        suggestedTone: "克制 / 优雅",
        draftOptions: ["今天从最基础的控制重新练起。", "好的线条来自一遍遍重复。", "练习结束，记录一点安静的进步。"],
        openLabel: "去SNS发布形体练习",
        declineLabel: "保留为私人记录",
    },
    {
        sourceActivityId: "jazz_training",
        title: "要分享今天的Jazz训练吗？",
        description: "一段富有律动的练习素材，可以展示更鲜明的舞台表现。",
        suggestedContentType: "dance_practice",
        suggestedActionId: "practice",
        suggestedTone: "鲜明 / 有感染力",
        draftOptions: ["今天的节奏很适合释放一点能量。", "练习室里找到了一点新的舞台感觉。", "这段Jazz越跳越喜欢。"],
        openLabel: "去SNS发布舞蹈片段",
        declineLabel: "留到舞台再公开",
    },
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
        sourceActivityId: "heels_training",
        title: "要分享今天的Heels训练吗？",
        description: "镜头记录下了舞台姿态训练，可以展示自信和控制力。",
        suggestedContentType: "dance_practice",
        suggestedActionId: "practice",
        suggestedTone: "自信 / 舞台感",
        draftOptions: ["今天练习的是控制和自信。", "每一步都在寻找更准确的舞台表达。", "练习室里也要认真对待每一个眼神。"],
        openLabel: "去SNS发布训练片段",
        declineLabel: "留作内部复盘",
    },
    {
        sourceActivityId: "hobby_class",
        title: "要分享今天的兴趣课吗？",
        description: "轻松的学习记录可以展示工作之外的灵感来源。",
        suggestedContentType: "hobby_update",
        suggestedActionId: "daily",
        suggestedTone: "轻松 / 有生活感",
        draftOptions: ["今天学了一点工作之外的新东西。", "换个方向用脑，也会带来新的灵感。", "最近的小爱好，分享给你们。"],
        openLabel: "去SNS分享兴趣日常",
        declineLabel: "享受私人时间",
    },
    {
        sourceActivityId: "beauty_care",
        title: "要分享今天的护理日常吗？",
        description: "可以用轻松方式分享状态管理，但不必透露私人细节。",
        suggestedContentType: "beauty_update",
        suggestedActionId: "daily",
        suggestedTone: "自然 / 状态分享",
        draftOptions: ["今天认真休整了一下，状态慢慢回来啦。", "工作之外也要好好照顾自己。", "充电完成，准备迎接接下来的行程。"],
        openLabel: "去SNS分享状态",
        declineLabel: "保持私人空间",
    },
    {
        sourceActivityId: "travel_rest",
        title: "要分享旅行中的片刻吗？",
        description: "旅途中留下的风景和日常很适合拉近与粉丝的距离。",
        suggestedContentType: "travel_update",
        suggestedActionId: "daily",
        suggestedTone: "放松 / 真诚",
        draftOptions: ["短暂换个地方呼吸，心情也变轻了。", "旅途中看到的风景，想和你们分享。", "好好充电以后再元气见面。"],
        openLabel: "去SNS分享旅行日常",
        declineLabel: "把旅程留给自己",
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
