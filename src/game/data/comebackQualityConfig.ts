export const COMEBACK_QUALITY_WEIGHTS = {
    genreAbilityScore: 0.55,
    conceptFit: 0.2,
    productionQuality: 0.15,
    recordingReadiness: 0.1,
} as const;

export const HIT_PROBABILITY_WEIGHTS = {
    comebackQuality: 0.45,
    marketFit: 0.2,
    fanExpectation: 0.15,
    publicReach: 0.1,
    marketingReach: 0.1,
} as const;

export const MARKETING_BUDGET_FOR_MAXIMUM_REACH = 50_000;

export const RELEASE_SCORE_WEIGHTS = {
    music: { quality: 0.7, market: 0.15, accessibility: 0.15 },
    sales: { fanExpectation: 0.45, quality: 0.35, companySupport: 0.2 },
    public: { publicReach: 0.4, quality: 0.25, accessibility: 0.15, marketing: 0.2 },
} as const;
