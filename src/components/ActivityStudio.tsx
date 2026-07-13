import { activities } from "../game/data/activities";
import { useGame } from "../game/GameContext";
import { getGenreNamesForActivity } from "../game/data/genreAbilityProfiles";
import {
    getPublicActivityCount,
    getPublicActivityRewardMultiplier,
    isPublicActivity,
} from "../game/systems/activityExposureSystem";

interface ActivityStudioProps {
    onBack: () => void;
    onOpenSocialSuggestion: () => void;
}

function ActivityStudio({ onBack, onOpenSocialSuggestion }: ActivityStudioProps) {
    const {
        state,
        executeActivity,
        lastActivityResult,
        openSocialSuggestion,
        dismissSocialSuggestion,
    } = useGame();
    const { date } = state.time;
    const suggestion = state.engagement.pendingSocialSuggestion;
    const showSuggestion = suggestion &&
        (suggestion.status === "pending" || suggestion.status === "opened") &&
        suggestion.sourceActivityId === lastActivityResult?.activityId;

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

            {activities.map((activity) => {
                const suitableGenres = getGenreNamesForActivity(activity.id);
                const publicActivityId = isPublicActivity(activity.id) ? activity.id : undefined;
                const publicActivityCount = publicActivityId
                    ? getPublicActivityCount(state.engagement, publicActivityId)
                    : 0;
                const rewardMultiplier = publicActivityId
                    ? getPublicActivityRewardMultiplier(state.engagement, publicActivityId)
                    : 1;

                return <article key={activity.id}>
                    <h3>{activity.name}</h3>
                    <p>{activity.description}</p>
                    {suitableGenres.length > 0 && <p>适合：{suitableGenres.join(" / ")}</p>}
                    {publicActivityCount > 0 && (
                        <p>
                            本月已安排 {publicActivityCount} 次；本次外部收益为 {Math.round(rewardMultiplier * 100)}%。
                            {rewardMultiplier < 1 && " 新增曝光的边际效果正在下降。"}
                        </p>
                    )}
                    <button
                        type="button"
                        onClick={() => executeActivity(activity)}
                        disabled={activity.energyCost > state.idol.energy}
                    >
                        安排活动（{activity.durationDays}天）
                    </button>
                </article>;
            })}

            {lastActivityResult && (
                <section aria-live="polite">
                    <h3>{lastActivityResult.title}</h3>
                    {lastActivityResult.changes.map((change) => (
                        <p key={change}>{change}</p>
                    ))}
                    <p>{lastActivityResult.feedback}</p>
                    {lastActivityResult.socialSuggestionNotice && (
                        <p>{lastActivityResult.socialSuggestionNotice}</p>
                    )}
                </section>
            )}

            {showSuggestion && (
                <section aria-labelledby="activity-social-title">
                    <h3 id="activity-social-title">{suggestion.title}</h3>
                    <p>{suggestion.description}</p>
                    {suggestion.warning && <p>{suggestion.warning}</p>}
                    <button
                        type="button"
                        onClick={() => {
                            openSocialSuggestion();
                            onOpenSocialSuggestion();
                        }}
                    >
                        {suggestion.openLabel}
                    </button>
                    <button type="button" onClick={dismissSocialSuggestion}>
                        {suggestion.declineLabel}
                    </button>
                </section>
            )}
        </section>
    );
}

export default ActivityStudio;
