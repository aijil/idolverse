import { activities } from "../game/data/activities";
import { useGame } from "../game/GameContext";

interface ActivityStudioProps {
    onBack: () => void;
}

function ActivityStudio({ onBack }: ActivityStudioProps) {
    const { state, executeActivity, lastActivityResult } = useGame();
    const { date } = state.time;

    return (
        <section>
            <button type="button" onClick={onBack}>
                返回经营首页
            </button>

            <h2>活动中心</h2>
            <p>
                当前日期：{date.year}年{date.month}月{date.day}日
            </p>
            <p>
                体力 {Math.round(state.idol.energy)} · 压力 {Math.round(state.idol.stress)} ·
                动力 {Math.round(state.idol.motivation)}
            </p>
            <p>选择训练、休息或公开行程；完成后日期会推进相应天数。</p>

            {activities.map((activity) => (
                <article key={activity.id}>
                    <h3>{activity.name}</h3>
                    <p>{activity.description}</p>
                    <button
                        type="button"
                        onClick={() => executeActivity(activity)}
                        disabled={activity.energyCost > state.idol.energy}
                    >
                        安排活动（{activity.durationDays}天）
                    </button>
                </article>
            ))}

            {lastActivityResult && (
                <section aria-live="polite">
                    <h3>{lastActivityResult.title}</h3>
                    {lastActivityResult.changes.map((change) => (
                        <p key={change}>{change}</p>
                    ))}
                    <p>{lastActivityResult.feedback}</p>
                </section>
            )}
        </section>
    );
}

export default ActivityStudio;
