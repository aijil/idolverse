import type { ConceptId, IdentityId } from "../types/identity";
import type { IdolState } from "../types/idol";

const IDENTITY_NAME_TO_ID: Record<string, IdentityId> = {
    "Luxury Femme": "luxury_femme",
    "Fresh Youth": "fresh_youth",
    "Performance Idol": "performance_idol",
};

export const IDENTITY_CONCEPT_COMPATIBILITY: Record<IdentityId, readonly ConceptId[]> = {
    luxury_femme: ["luxury_femme"],
    fresh_youth: ["y2k_youth"],
    performance_idol: ["cyber_fantasy"],
};

export function resolveIdentityId(
    idol: Pick<IdolState, "identity" | "identityId">,
): IdentityId | undefined {
    return idol.identityId ?? IDENTITY_NAME_TO_ID[idol.identity];
}

export function isIdentityCompatibleWithConcept(
    idol: Pick<IdolState, "identity" | "identityId">,
    conceptId: ConceptId,
): boolean {
    const identityId = resolveIdentityId(idol);
    return identityId
        ? IDENTITY_CONCEPT_COMPATIBILITY[identityId].includes(conceptId)
        : false;
}
