import type { PublicState } from "../types/public";
import { clamp } from "../utils/clamp";

export type PublicStateChanges = Partial<PublicState>;

export function updatePublicState(
    publicState: PublicState,
    changes: PublicStateChanges,
): PublicState {
    const nextPublicState = { ...publicState, ...changes };

    return {
        publicReputation: clamp(nextPublicState.publicReputation, 0, 100),
        mediaAttention: clamp(nextPublicState.mediaAttention, 0, 100),
        controversy: clamp(nextPublicState.controversy, 0, 100),
    };
}
