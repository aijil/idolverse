import type { GameDate } from "./date";

export type SocialSuggestionStatus = "pending" | "opened" | "dismissed" | "published";

export type SuggestedContentType =
    | "training_clip"
    | "vocal_practice"
    | "rap_practice"
    | "dance_practice"
    | "hobby_update"
    | "beauty_update"
    | "travel_update"
    | "magazine_preview"
    | "variety_backstage";

export interface SocialSuggestion {
    id: string;
    sourceActivityId: string;
    sourceActivityName: string;
    title: string;
    description: string;
    suggestedContentType: SuggestedContentType;
    suggestedActionId: string;
    suggestedTone: string;
    draftOptions: string[];
    openLabel: string;
    declineLabel: string;
    createdAt: GameDate;
    status: SocialSuggestionStatus;
    warning?: string;
}
