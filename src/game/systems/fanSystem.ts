import type { FanState } from "../types/fan";
import { clamp } from "../utils/clamp";

export type FanStateChanges = Partial<FanState>;

export function updateFanState(fans: FanState, changes: FanStateChanges): FanState {
    const nextFans = { ...fans, ...changes };

    return {
        coreFans: Math.max(0, nextFans.coreFans),
        casualFans: Math.max(0, nextFans.casualFans),
        talentFans: Math.max(0, nextFans.talentFans),
        visualFans: Math.max(0, nextFans.visualFans),
        coreSatisfaction: clamp(nextFans.coreSatisfaction, 0, 100),
        casualSatisfaction: clamp(nextFans.casualSatisfaction, 0, 100),
        talentSatisfaction: clamp(nextFans.talentSatisfaction, 0, 100),
        visualSatisfaction: clamp(nextFans.visualSatisfaction, 0, 100),
        trust: clamp(nextFans.trust, 0, 100),
    };
}
