import { useState } from "react";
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
    const { state, executeSocialAction, lastSocialResult } = useGame();
    const [selectedAction, setSelectedAction] = useState(socialActions[0]);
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

            <h3>请选择营业方式</h3>
            {socialActions.map((action) => (
                <button
                    type="button"
                    key={action.id}
                    onClick={() => setSelectedAction(action)}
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
                disabled={!preview.success}
                onClick={() => executeSocialAction(selectedAction)}
            >
                发布
            </button>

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
