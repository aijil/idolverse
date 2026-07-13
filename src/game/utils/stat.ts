import { clamp } from "./clamp";

export function modifyStat(
    current: number,
    change: number,
    min = 0,
    max = 100,
): number {
    return clamp(current + change, min, max);
}
