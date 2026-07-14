/* oxlint-disable react/only-export-components -- Provider 与配套 Hook 共同构成游戏状态 API。 */
import { createContext, useContext, useRef, useState } from "react";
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
import { advanceDays, advanceMonth } from "./systems/timeSystem";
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
import type { ComebackResult } from "./types/comeback";
import {
    checkReleaseEvents,
    resolvePassiveEvent as applyPassiveEvent,
    resolveEventChoice as applyEventChoice,
} from "./systems/eventSystem";
import { resolveCareerEvent as applyCareerEvent } from "./systems/careerEventSystem";
import type { Activity, ActivityResult } from "./types/activity";
import { executeActivity as runActivity } from "./systems/activitySystem";
import {
    executeFinalPreparation as runFinalPreparation,
    executePromotion as runPromotion,
    executeRecordingMv as runRecordingMv,
    executeRelease as runRelease,
    startComebackProject,
} from "./systems/projectSystem";
import {
    clearPublishedSocialSuggestion,
    dismissSocialSuggestion as applyDismissSocialSuggestion,
    openSocialSuggestion as applyOpenSocialSuggestion,
} from "./systems/activitySocialSystem";
import type { CharismaShiftRequest, CharismaShiftResult } from "./types/charisma";
import {
    applyCharismaShift as runCharismaShift,
    previewCharismaShift as runCharismaPreview,
    protectCompletedIdolCharisma,
} from "./systems/charismaSystem";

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
    lastProjectMessage: string | null;
    recordComeback: () => void;
    finishComebackPreparation: () => void;
    releaseComeback: () => void;
    completePromotion: () => void;
    lastReleaseResult: ComebackResult | null;
    resolveEventChoice: (eventId: string, choiceId: string) => void;
    acknowledgeEvent: (eventId: string) => void;
    resolveCareerEvent: (choiceId: string) => void;
    lastCareerEventMessage: string | null;
    executeActivity: (activity: Activity) => void;
    lastActivityResult: ActivityResult | null;
    openSocialSuggestion: () => void;
    dismissSocialSuggestion: () => void;
    previewCharismaShift: (request: CharismaShiftRequest) => CharismaShiftResult;
    applyCharismaShift: (request: CharismaShiftRequest) => CharismaShiftResult;
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<GameState>(initialGameState);
    const stateRef = useRef(state);
    stateRef.current = state;
    const [lastActionResult, setLastActionResult] = useState<ActionResult | null>(null);
    const [lastSocialResult, setLastSocialResult] = useState<SocialResult | null>(null);
    const [lastFanInteractionResult, setLastFanInteractionResult] =
        useState<FanInteractionResult | null>(null);
    const [lastComebackPlan, setLastComebackPlan] =
        useState<ComebackPlanEvaluation | null>(null);
    const [lastReleaseResult, setLastReleaseResult] =
        useState<ComebackResult | null>(null);
    const [lastProjectMessage, setLastProjectMessage] = useState<string | null>(null);
    const [lastActivityResult, setLastActivityResult] =
        useState<ActivityResult | null>(null);
    const [lastCareerEventMessage, setLastCareerEventMessage] =
        useState<string | null>(null);

    function updateState(nextState: SetStateAction<GameState>) {
        setState((currentState) => {
            const candidate = typeof nextState === "function"
                ? nextState(currentState)
                : nextState;

            if (!currentState.idol.creationCompleted) return candidate;
            return {
                ...candidate,
                idol: protectCompletedIdolCharisma(currentState.idol, candidate.idol),
                charisma: currentState.charisma,
            };
        });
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

    const updateIdol = (nextIdol: SetStateAction<IdolState>) => {
        setState((currentState) => {
            const candidate = typeof nextIdol === "function"
                ? nextIdol(currentState.idol)
                : nextIdol;
            return {
                ...currentState,
                idol: protectCompletedIdolCharisma(currentState.idol, candidate),
            };
        });
    };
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
        if (state.events.eventQueue.length > 0) return;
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
        }

        setState(advancedState);
    }

    function executeSocialAction(action: SocialAction) {
        const execution = runSocialAction(state, action);
        setLastSocialResult(execution.result);

        if (!execution.result.success) {
            return;
        }

        setState(clearPublishedSocialSuggestion(execution.state));
    }

    function executeFanInteraction(interaction: FanInteraction, option: FanOption) {
        const execution = runFanInteraction(state, interaction, option);
        setState(execution.state);
        setLastFanInteractionResult(execution.result);
    }

    function planComeback(selection: ComebackPlanSelection) {
        const execution = startComebackProject(state, selection);
        setLastProjectMessage(execution.message);
        if (!execution.success) return;
        setLastComebackPlan(execution.evaluation ?? null);
        setState(execution.state);
    }

    function recordComeback() {
        const execution = runRecordingMv(state);
        setLastProjectMessage(execution.message);
        if (execution.success) setState(execution.state);
    }

    function finishComebackPreparation() {
        const execution = runFinalPreparation(state);
        setLastProjectMessage(execution.message);
        if (execution.success) setState(execution.state);
    }

    function releaseComeback() {
        const execution = runRelease(state);
        setLastProjectMessage(execution.message);
        if (!execution.success || !execution.result) return;
        setLastReleaseResult(execution.result);
        setState(checkReleaseEvents(execution.state).state);
    }

    function completePromotion() {
        const execution = runPromotion(state);
        setLastProjectMessage(execution.message);
        if (!execution.success || !execution.result) return;
        setLastReleaseResult(execution.result);
        setState(execution.state);
    }

    function resolveEventChoice(eventId: string, choiceId: string) {
        const resolution = applyEventChoice(state, eventId, choiceId);
        const nextState = resolution.durationDays > 0
            ? advanceDays(resolution.state, resolution.durationDays, Math.random, {
                applyNaturalRecovery: false,
            })
            : resolution.state;
        setState(nextState);
    }

    function acknowledgeEvent(eventId: string) {
        setState(applyPassiveEvent(state, eventId));
    }

    function resolveCareerEvent(choiceId: string) {
        const resolution = applyCareerEvent(state, choiceId);
        const nextState = resolution.durationDays > 0
            ? advanceDays(resolution.state, resolution.durationDays, Math.random, {
                applyNaturalRecovery: false,
            })
            : resolution.state;
        setLastCareerEventMessage(resolution.feedback);
        setState(nextState);
    }

    function executeActivity(activity: Activity) {
        if (state.events.eventQueue.length > 0) return;

        const execution = runActivity(state, activity);
        setLastActivityResult(execution.result);

        if (!execution.result.success) return;

        setState(execution.state);
    }

    function openSocialSuggestion() {
        setState((currentState) => applyOpenSocialSuggestion(currentState));
    }

    function dismissSocialSuggestion() {
        setState((currentState) => applyDismissSocialSuggestion(currentState));
    }

    function previewCharismaShift(request: CharismaShiftRequest): CharismaShiftResult {
        return runCharismaPreview(stateRef.current, request);
    }

    function applyCharismaShift(request: CharismaShiftRequest): CharismaShiftResult {
        const execution = runCharismaShift(stateRef.current, request);
        if (execution.result.success && !execution.result.duplicate) {
            stateRef.current = execution.state;
            setState(execution.state);
        }
        return execution.result;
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
                lastProjectMessage,
                recordComeback,
                finishComebackPreparation,
                releaseComeback,
                completePromotion,
                lastReleaseResult,
                resolveEventChoice,
                acknowledgeEvent,
                resolveCareerEvent,
                lastCareerEventMessage,
                executeActivity,
                lastActivityResult,
                openSocialSuggestion,
                dismissSocialSuggestion,
                previewCharismaShift,
                applyCharismaShift,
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
