import type { CharismaKey } from "../types/charisma";
import type { IdentityId } from "../types/identity";

export interface IdentityProfile {
    id: IdentityId;
    displayName: string;
    description: string;
    charismaWeights: Partial<Record<CharismaKey, number>>;
    resources: {
        brandChance: number;
        varietyChance: number;
        globalChance: number;
    };
    fanBonus: {
        core: number;
        casual: number;
        visual: number;
        talent: number;
    };
}

export const IDENTITY_ORDER: readonly IdentityId[] = [
    "luxury_femme",
    "fresh_youth",
    "performance_idol",
];

export const identityProfiles: Record<IdentityId, IdentityProfile> = {
    luxury_femme: {
        id: "luxury_femme",
        displayName: "Luxury Femme",
        description: "高级感与女性魅力并存的偶像路线",
        charismaWeights: { elegant: 0.6, sexy: 0.4 },
        resources: { brandChance: 20, varietyChance: 5, globalChance: 10 },
        fanBonus: { core: 10, casual: 5, visual: 20, talent: 5 },
    },
    fresh_youth: {
        id: "fresh_youth",
        displayName: "Fresh Youth",
        description: "青春自然、具有亲和力的大众偶像路线",
        charismaWeights: { fresh: 0.6, cute: 0.4 },
        resources: { brandChance: 5, varietyChance: 20, globalChance: 10 },
        fanBonus: { core: 10, casual: 20, visual: 10, talent: 5 },
    },
    performance_idol: {
        id: "performance_idol",
        displayName: "Performance Idol",
        description: "依靠鲜明台风与独特气质获得认可的表演型偶像",
        charismaWeights: { chic: 0.5, quirky: 0.5 },
        resources: { brandChance: 5, varietyChance: 5, globalChance: 20 },
        fanBonus: { core: 15, casual: 10, visual: 5, talent: 20 },
    },
};

export function getIdentityProfile(identityId: IdentityId): IdentityProfile {
    return identityProfiles[identityId];
}
