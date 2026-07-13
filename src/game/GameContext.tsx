/* oxlint-disable react/only-export-components -- Provider 与配套 Hook 共同构成游戏状态 API。 */
import { createContext, useContext, useState } from "react";
import type { ReactNode, SetStateAction } from "react";
import { initialGameState } from "./state/initialState";
import type { FanState } from "./types/fan";
import type { GameState } from "./types/game";
import type { IdolState } from "./types/idol";
import type { PublicState } from "./types/public";
import type { ResourceState } from "./types/resource";
import type { TimeState } from "./types/time";
import type { WorldState } from "./types/world";
import type { ActionResult, GameAction } from "./types/action";
import { executeActionWithResult } from "./systems/actionSystem";
import { advanceMonth } from "./systems/timeSystem";
import type { SocialAction, SocialResult } from "./types/social";
import { executeSocialAction as runSocialAction } from "./systems/socialSystem";
import type {
    FanInteraction,
    FanInteractionResult,
    FanOption,
} from "./types/fanInteraction";
import { executeFanInteraction as runFanInteraction } from "./systems/fanInteractionSystem";
import type {
    ComebackPlanEvaluation,
    ComebackPlanSelection,
} from "./systems/comebackSystem";
import { planComeback as createComebackPlan } from "./systems/comebackSystem";
import type { ComebackResult } from "./types/comeback";
import { releaseComeback as calculateRelease } from "./systems/releaseSystem";
import {
    checkMonthlyEvent,
    checkReleaseEvents,
    resolveEventChoice as applyEventChoice,
} from "./systems/eventSystem";
import type { Activity, ActivityResult } from "./types/activity";
import { executeActivity as runActivity } from "./systems/activitySystem";

interface GameContextType {
    state: GameState;
    updateState: (nextState: SetStateAction<GameState>) => void;
    // 兼容现有页面；新模块应优先通过 state.idol 读取。
    idol: IdolState;
    updateIdol: (nextIdol: SetStateAction<IdolState>) => void;
    updateFans: (nextFans: SetStateAction<FanState>) => void;
    updatePublic: (nextPublic: SetStateAction<PublicState>) => void;
    updateResources: (nextResources: SetStateAction<ResourceState>) => void;
    updateWorld: (nextWorld: SetStateAction<WorldState>) => void;
    updateTime: (nextTime: SetStateAction<TimeState>) => void;
    executeAction: (action: GameAction) => void;
    lastActionResult: ActionResult | null;
    executeSocialAction: (action: SocialAction) => void;
    lastSocialResult: SocialResult | null;
    executeFanInteraction: (interaction: FanInteraction, option: FanOption) => void;
    lastFanInteractionResult: FanInteractionResult | null;
    planComeback: (selection: ComebackPlanSelection) => void;
    lastComebackPlan: ComebackPlanEvaluation | null;
    releaseComeback: () => void;
    lastReleaseResult: ComebackResult | null;
    resolveEventChoice: (eventId: string, choiceId: string) => void;
    executeActivity: (activity: Activity) => void;
    lastActivityResult: ActivityResult | null;
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<GameState>(initialGameState);
    const [lastActionResult, setLastActionResult] = useState<ActionResult | null>(null);
    const [lastSocialResult, setLastSocialResult] = useState<SocialResult | null>(null);
    const [lastFanInteractionResult, setLastFanInteractionResult] =
        useState<FanInteractionResult | null>(null);
    const [lastComebackPlan, setLastComebackPlan] =
        useState<ComebackPlanEvaluation | null>(null);
    const [lastReleaseResult, setLastReleaseResult] =
        useState<ComebackResult | null>(null);
    const [lastActivityResult, setLastActivityResult] =
        useState<ActivityResult | null>(null);

    function updateState(nextState: SetStateAction<GameState>) {
        setState(nextState);
    }

    function updateSlice<Key extends keyof GameState>(
        key: Key,
        nextSlice: SetStateAction<GameState[Key]>,
    ) {
        setState((currentState) => ({
            ...currentState,
            [key]: typeof nextSlice === "function"
                ? nextSlice(currentState[key])
                : nextSlice,
        }));
    }

    const updateIdol = (nextIdol: SetStateAction<IdolState>) =>
        updateSlice("idol", nextIdol);
    const updateFans = (nextFans: SetStateAction<FanState>) =>
        updateSlice("fans", nextFans);
    const updatePublic = (nextPublic: SetStateAction<PublicState>) =>
        updateSlice("public", nextPublic);
    const updateResources = (nextResources: SetStateAction<ResourceState>) =>
        updateSlice("resources", nextResources);
    const updateWorld = (nextWorld: SetStateAction<WorldState>) =>
        updateSlice("world", nextWorld);
    const updateTime = (nextTime: SetStateAction<TimeState>) =>
        updateSlice("time", nextTime);

    function executeAction(action: GameAction) {
        if (state.events.pendingEvent) return;
        const execution = executeActionWithResult(state, action);
        setLastActionResult(execution.result);

        if (!execution.result.success) {
            return;
        }

        let advancedState = execution.state;
        const duration = Math.max(1, Math.floor(action.duration));

        for (let month = 0; month < duration; month += 1) {
            advancedState = advanceMonth(advancedState, Math.random, {
                // 行动本身已经结算本月体力与压力，避免重复恢复。
                applyNaturalRecovery: false,
            });
            advancedState = checkMonthlyEvent(advancedState).state;
        }

        setState(advancedState);
    }

    function executeSocialAction(action: SocialAction) {
        if (state.events.pendingEvent) return;
        const execution = runSocialAction(state, action);
        setLastSocialResult(execution.result);

        if (!execution.result.success) {
            return;
        }

        const advancedState = advanceMonth(execution.state, Math.random, {
            applyNaturalRecovery: false,
        });
        setState(checkMonthlyEvent(advancedState).state);
    }

    function executeFanInteraction(interaction: FanInteraction, option: FanOption) {
        if (state.events.pendingEvent) return;
        const execution = runFanInteraction(state, interaction, option);
        setState(execution.state);
        setLastFanInteractionResult(execution.result);
    }

    function planComeback(selection: ComebackPlanSelection) {
        if (state.events.pendingEvent) return;
        const planning = createComebackPlan(state, selection);
        setLastComebackPlan(planning.evaluation);
        const advancedState = advanceMonth(planning.state, Math.random, {
            applyNaturalRecovery: false,
        });
        setState(checkMonthlyEvent(advancedState).state);
    }

    function releaseComeback() {
        if (state.events.pendingEvent) return;
        if (state.comeback.status !== "planning") {
            return;
        }

        const release = calculateRelease(state);
        setLastReleaseResult(release.result);
        const releaseEvents = checkReleaseEvents(release.state);
        const advancedState = advanceMonth(releaseEvents.state, Math.random, {
            // 四周打歌期已经完成本月结算。
            applyNaturalRecovery: false,
        });
        setState(checkMonthlyEvent(advancedState).state);
    }

    function resolveEventChoice(eventId: string, choiceId: string) {
        const resolution = applyEventChoice(state, eventId, choiceId);
        setState(resolution.state);
    }

    function executeActivity(activity: Activity) {
        if (state.events.pendingEvent) return;

        const execution = runActivity(state, activity);
        setLastActivityResult(execution.result);

        if (!execution.result.success) return;

        const crossedMonth =
            execution.state.time.currentYear !== state.time.currentYear ||
            execution.state.time.currentMonth !== state.time.currentMonth;
        setState(
            crossedMonth
                ? checkMonthlyEvent(execution.state).state
                : execution.state,
        );
    }

    return (
        <GameContext.Provider
            value={{
                state,
                updateState,
                idol: state.idol,
                updateIdol,
                updateFans,
                updatePublic,
                updateResources,
                updateWorld,
                updateTime,
                executeAction,
                lastActionResult,
                executeSocialAction,
                lastSocialResult,
                executeFanInteraction,
                lastFanInteractionResult,
                planComeback,
                lastComebackPlan,
                releaseComeback,
                lastReleaseResult,
                resolveEventChoice,
                executeActivity,
                lastActivityResult,
            }}
        >
            {children}
        </GameContext.Provider>
    );
}

export function useGame() {
    const context = useContext(GameContext);

    if (!context) {
        throw new Error("useGame必须在GameProvider中使用");
    }

    return context;
}
