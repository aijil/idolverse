import { useRef, useState } from "react";
import { socialActions } from "../game/data/socialActions";
import { useGame } from "../game/GameContext";
import { previewSocialAction } from "../game/systems/socialSystem";
import { MAX_SOCIAL_POSTS_PER_MONTH } from "../game/systems/engagementSystem";

interface SocialStudioProps {
    onBack: () => void;
}

function signed(value: number): string {
    return `${value > 0 ? "+" : ""}${value}`;
}

function SocialStudio({ onBack }: SocialStudioProps) {
    const {
        state,
        executeSocialAction,
        lastSocialResult,
        dismissSocialSuggestion,
    } = useGame();
    const suggestion = state.engagement.pendingSocialSuggestion;
    const activeSuggestion = suggestion &&
        (suggestion.status === "pending" || suggestion.status === "opened")
        ? suggestion
        : undefined;
    const recommendedAction = socialActions.find(
        (action) => action.id === activeSuggestion?.suggestedActionId,
    ) ?? socialActions[0];
    const [selectedAction, setSelectedAction] = useState(recommendedAction);
    const [draftText, setDraftText] = useState(activeSuggestion?.draftOptions[0] ?? "");
    const [submitted, setSubmitted] = useState(false);
    const submittedRef = useRef(false);
    const preview = previewSocialAction(state, selectedAction);
    const publishedResult = lastSocialResult?.actionId === selectedAction.id
        ? lastSocialResult
        : null;

    return (
        <section>
            <button type="button" onClick={onBack}>返回经营首页</button>

            <h2>SNS Studio</h2>
            <p>当前人设：{state.idol.identity}</p>
            <p>
                本月SNS营业：{state.engagement.socialPostsThisMonth} / {MAX_SOCIAL_POSTS_PER_MONTH}
            </p>

            {activeSuggestion && (
                <section>
                    <h3>活动素材</h3>
                    <p>素材来源：今日{activeSuggestion.sourceActivityName}</p>
                    <p>推荐内容：{activeSuggestion.suggestedContentType}</p>
                    <p>推荐语气：{activeSuggestion.suggestedTone}</p>
                    {activeSuggestion.warning && <p>{activeSuggestion.warning}</p>}

                    <h4>推荐文案</h4>
                    {activeSuggestion.draftOptions.map((draft) => (
                        <button
                            type="button"
                            key={draft}
                            onClick={() => {
                                setDraftText(draft);
                                setSubmitted(false);
                                submittedRef.current = false;
                            }}
                        >
                            {draft}
                        </button>
                    ))}
                    <label>
                        发布文案
                        <textarea
                            value={draftText}
                            onChange={(event) => {
                                setDraftText(event.target.value);
                                setSubmitted(false);
                                submittedRef.current = false;
                            }}
                        />
                    </label>
                </section>
            )}

            <h3>请选择营业方式</h3>
            {socialActions.map((action) => (
                <button
                    type="button"
                    key={action.id}
                    onClick={() => {
                        setSelectedAction(action);
                        setSubmitted(false);
                        submittedRef.current = false;
                    }}
                >
                    {action.name}
                </button>
            ))}

            <h3>{selectedAction.name}</h3>
            <p>{selectedAction.description}</p>
            <p>
                人设匹配：{preview.identityMatched ? "适合" : "存在偏差"}
                （×{preview.multiplier}）
            </p>

            <h3>预计反馈</h3>
            <p>核心粉：{signed(preview.fanChanges.core)}</p>
            <p>路人粉：{signed(preview.fanChanges.casual)}</p>
            <p>视觉粉：{signed(preview.fanChanges.visual)}</p>
            <p>实力粉：{signed(preview.fanChanges.talent)}</p>
            <p>公众评价：{signed(preview.publicChanges.reputation)}</p>
            <p>媒体关注：{signed(preview.publicChanges.attention)}</p>
            <p>争议：{signed(preview.publicChanges.controversy)}</p>
            <p>体力消耗：-{selectedAction.cost.energy}</p>
            <p>压力增加：+{selectedAction.cost.stress}</p>

            <button
                type="button"
                disabled={!preview.success || submitted}
                onClick={() => {
                    if (submittedRef.current) return;
                    submittedRef.current = true;
                    executeSocialAction(selectedAction);
                    setSubmitted(true);
                }}
            >
                {submitted ? "已发布" : "发布"}
            </button>

            {activeSuggestion && (
                <button
                    type="button"
                    onClick={() => {
                        dismissSocialSuggestion();
                        onBack();
                    }}
                >
                    放弃这次活动发布
                </button>
            )}

            {!preview.success && preview.feedback.map((message) => (
                <p key={message}>{message}</p>
            ))}

            {publishedResult && (
                <section aria-live="polite">
                    <h3>{publishedResult.title}</h3>
                    {publishedResult.feedback.map((message) => (
                        <p key={message}>{message}</p>
                    ))}
                </section>
            )}
        </section>
    );
}

export default SocialStudio;
