import { useState } from "react";
import { actions } from "../game/data/actions";
import { useGame } from "../game/GameContext";
import SocialStudio from "./SocialStudio";
import FanTalk from "./FanTalk";
import ComebackStudio from "./ComebackStudio";
import EventCenter from "./EventCenter";
import { activities } from "../game/data/activities";

function GameDashboard() {
    const {
        state,
        executeAction,
        lastActionResult,
        executeActivity,
        lastActivityResult,
    } = useGame();
    const [showSocialStudio, setShowSocialStudio] = useState(false);
    const [showFanTalk, setShowFanTalk] = useState(false);
    const [showComebackStudio, setShowComebackStudio] = useState(false);
    const { idol, fans, resources, time, world } = state;

    if (state.events.pendingEvent) {
        return <EventCenter />;
    }

    if (showSocialStudio) {
        return <SocialStudio onBack={() => setShowSocialStudio(false)} />;
    }

    if (showFanTalk) {
        return <FanTalk onBack={() => setShowFanTalk(false)} />;
    }

    if (showComebackStudio) {
        return <ComebackStudio onBack={() => setShowComebackStudio(false)} />;
    }

    return (
        <section>
            <h2>
                {time.date.year}年 {time.date.month}月 {time.date.day}日
            </h2>
            <p>生涯第 {idol.careerYear} 年</p>
            <p>当前回归阶段：{state.comeback.status}</p>

            <h3>你的偶像</h3>
            <p>定位：{idol.identity}</p>

            <label>
                体力：{Math.round(idol.energy)}
                <progress max="100" value={idol.energy} />
            </label>
            <br />
            <label>
                压力：{Math.round(idol.stress)}
                <progress max="100" value={idol.stress} />
            </label>
            <br />
            <label>
                动力：{Math.round(idol.motivation)}
                <progress max="100" value={idol.motivation} />
            </label>

            <h3>粉丝</h3>
            <p>核心粉：{fans.coreFans.toLocaleString()}</p>
            <p>路人粉：{fans.casualFans.toLocaleString()}</p>
            <p>粉丝信任：{Math.round(fans.trust)}</p>

            <h3>公司资源</h3>
            <p>资金：{Math.round(resources.money).toLocaleString()}</p>
            <p>训练资源：{Math.round(resources.trainingResource)}</p>
            <p>制作质量：{Math.round(resources.productionQuality)}</p>
            <p>公司支持：{Math.round(resources.companySupport)}</p>
            <p>商业价值：{Math.round(resources.brandValue)}</p>

            <h3>市场趋势</h3>
            <p>Y2K：{world.marketTrend.Y2K}</p>
            <p>Luxury：{world.marketTrend.Luxury}</p>

            <h3>最近世界事件</h3>
            {state.events.history.length === 0 ? (
                <p>目前没有特别事件。</p>
            ) : (
                state.events.history.slice(-3).reverse().map((event) => (
                    <article key={`${event.eventId}-${event.year}-${event.month}`}>
                        <strong>{event.year}年{event.month}月 · {event.title}</strong>
                        <p>{event.impact}</p>
                        {event.choiceText && <p>你的选择：{event.choiceText}</p>}
                        {event.feedback && <p>结果：{event.feedback}</p>}
                    </article>
                ))
            )}

            <hr />

            <h3>日级活动（迁移试运行）</h3>
            {activities.map((activity) => (
                <button
                    type="button"
                    key={activity.id}
                    onClick={() => executeActivity(activity)}
                >
                    {activity.name}（{activity.durationDays}天）
                </button>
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

            <hr />

            <h3>本月行动</h3>
            {actions.map((action) => (
                <button
                    type="button"
                    key={action.id}
                    onClick={() => {
                        if (action.id === "sns") {
                            setShowSocialStudio(true);
                            return;
                        }

                        if (action.id === "comeback") {
                            setShowComebackStudio(true);
                            return;
                        }

                        executeAction(action);
                    }}
                >
                    {action.name}
                </button>
            ))}

            <h3>关系互动</h3>
            <p>粉丝互动不会消耗本月行动。</p>
            <button type="button" onClick={() => setShowFanTalk(true)}>
                粉丝互动
            </button>

            {lastActionResult && (
                <section aria-live="polite">
                    <h3>{lastActionResult.title}</h3>
                    {lastActionResult.changes.map((change) => (
                        <p key={change}>{change}</p>
                    ))}
                    <p>制作人评价：“{lastActionResult.feedback}”</p>
                </section>
            )}
        </section>
    );
}

export default GameDashboard;
