import { fanInteractions } from "../game/data/fanInteractions";
import { useGame } from "../game/GameContext";

interface FanTalkProps {
    onBack: () => void;
}

const fanTypeLabels = {
    core: "🐰 核心粉",
    casual: "路人粉",
    talent: "实力粉",
    visual: "视觉粉",
};

function FanTalk({ onBack }: FanTalkProps) {
    const {
        state,
        executeFanInteraction,
        lastFanInteractionResult,
    } = useGame();
    const interaction = fanInteractions[0];
    const result = lastFanInteractionResult?.interactionId === interaction.id
        ? lastFanInteractionResult
        : null;
    const interactionLocked =
            state.events.eventQueue.length > 0 ||
        state.projects.activeComeback?.status === "promotion";

    return (
        <section>
            <button type="button" onClick={onBack}>返回经营首页</button>

            <h2>Fan Talk</h2>
            <p>当前粉丝信任：{state.fans.trust}</p>
            <p>本月互动：{state.engagement.fanInteractionsThisMonth} 次</p>
            <p>累计互动：{state.engagement.totalFanInteractions} 次</p>
            {state.engagement.lastFanInteractionDate && (
                <p>
                    最近互动：{state.engagement.lastFanInteractionDate.year}年
                    {state.engagement.lastFanInteractionDate.month}月
                    {state.engagement.lastFanInteractionDate.day}日
                </p>
            )}
            {interactionLocked && <p>当前阶段暂时无法进行粉丝互动。</p>}

            <h3>{fanTypeLabels[interaction.fanType]}：</h3>
            <blockquote>“{interaction.question}”</blockquote>

            <h3>请选择你的回应</h3>
            {interaction.options.map((option) => (
                <button
                    type="button"
                    key={option.text}
                    onClick={() => executeFanInteraction(interaction, option)}
                    disabled={interactionLocked}
                >
                    {option.text}
                </button>
            ))}

            {result && result.success && (
                <section aria-live="polite">
                    <h3>粉丝反馈</h3>
                    <p>“{result.reaction}”</p>
                    {result.changes.map((change) => (
                        <p key={change}>{change}</p>
                    ))}
                </section>
            )}
        </section>
    );
}

export default FanTalk;
