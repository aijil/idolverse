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

    return (
        <section>
            <button type="button" onClick={onBack}>返回经营首页</button>

            <h2>Fan Talk</h2>
            <p>当前粉丝信任：{state.fans.trust}</p>

            <h3>{fanTypeLabels[interaction.fanType]}：</h3>
            <blockquote>“{interaction.question}”</blockquote>

            <h3>请选择你的回应</h3>
            {interaction.options.map((option) => (
                <button
                    type="button"
                    key={option.text}
                    onClick={() => executeFanInteraction(interaction, option)}
                >
                    {option.text}
                </button>
            ))}

            {result && (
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
