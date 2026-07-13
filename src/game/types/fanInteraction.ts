export interface FanOption {
    text: string;
    effects: {
        core: number;
        casual: number;
        talent: number;
        visual: number;
        trust: number;
        reputation: number;
    };
}

export interface FanInteraction {
    id: string;
    question: string;
    fanType: "core" | "casual" | "talent" | "visual";
    options: FanOption[];
}

export interface FanInteractionResult {
    success: boolean;
    interactionId: string;
    selectedText: string;
    changes: string[];
    reaction: string;
    rewardMultiplier: number;
}
