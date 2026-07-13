export interface SocialAction {
    id: string;
    name: string;
    description: string;
    suitableIdentity: string[];
    fanEffect: {
        core: number;
        casual: number;
        visual: number;
        talent: number;
    };
    publicEffect: {
        reputation: number;
        attention: number;
        controversy: number;
    };
    cost: {
        energy: number;
        stress: number;
    };
}

export interface SocialResult {
    success: boolean;
    actionId: string;
    title: string;
    identityMatched: boolean;
    multiplier: number;
    fanChanges: {
        core: number;
        casual: number;
        visual: number;
        talent: number;
    };
    publicChanges: {
        reputation: number;
        attention: number;
        controversy: number;
    };
    feedback: string[];
}
