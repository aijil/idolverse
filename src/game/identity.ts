import { getIdentityProfile } from "./data/identityProfiles";
import { getLeadingIdentity } from "./systems/identitySystem";
import type { IdolState } from "./types/idol";
import type { IdentityId } from "./types/identity";

export interface IdolIdentity {
    id: IdentityId;
    name: string;
    description: string;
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

export function generateIdentity(idol: IdolState): IdolIdentity {
    const leading = getLeadingIdentity(idol);
    const profile = getIdentityProfile(leading.identityId);

    return {
        id: profile.id,
        name: profile.displayName,
        description: profile.description,
        resources: { ...profile.resources },
        fanBonus: { ...profile.fanBonus },
    };
}
