import type { GameDate } from "./date";

export interface MonthlyInteractionRecord {
    year: number;
    month: number;
    socialPostCount: number;
    fanInteractionCount: number;
    fanStickinessChange: {
        coreSatisfaction: number;
        trust: number;
    };
}

export interface EngagementState {
    socialPostsThisMonth: number;
    totalSocialPosts: number;
    fanInteractionsThisMonth: number;
    totalFanInteractions: number;
    lastFanInteractionDate?: GameDate;
    monthlyInteractionHistory: MonthlyInteractionRecord[];
    periodKey: string;
}
