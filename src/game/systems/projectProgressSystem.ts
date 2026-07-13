import type { GameState } from "../types/game";

export function advanceActiveProjectOneDay(state: GameState): GameState {
    const project = state.projects.activeComeback;

    if (project?.status !== "song_mv_production") return state;

    const remainingDays = Math.max(0, (project.remainingDays ?? 0) - 1);

    return {
        ...state,
        projects: {
            ...state.projects,
            activeComeback: {
                ...project,
                status: remainingDays === 0 ? "recording_mv" : project.status,
                remainingDays,
                stageEndsAt: remainingDays === 0 ? undefined : project.stageEndsAt,
            },
        },
    };
}
