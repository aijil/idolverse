import type { GameDate } from "./date";
import type { SocialSuggestion } from "./socialSuggestion";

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
    socialSuggestionsShownThisMonth: number;
    suggestionCountsByActivity: Record<string, number>;
    magazineShootsThisMonth: number;
    varietyRecordingsThisMonth: number;
    pendingSocialSuggestion?: SocialSuggestion;
}
