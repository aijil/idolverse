import { useState } from "react";
import { actions } from "../game/data/actions";
import { useGame } from "../game/GameContext";
import SocialStudio from "./SocialStudio";
import FanTalk from "./FanTalk";
import ComebackStudio from "./ComebackStudio";
import EventCenter from "./EventCenter";
import ActivityStudio from "./ActivityStudio";
import {
    canStartComeback,
    getComebackLifecycleStatus,
    getCurrentYearComebackCount,
} from "../game/systems/projectSystem";
import { getAvailableFunds } from "../game/systems/resourceSystem";
import ReleaseResult from "./ReleaseResult";
import {
    ABILITY_PURPOSES,
    ABILITY_LABELS,
    BEAUTY_CARE_RULES,
    CORE_ABILITIES,
    SUPPORT_ABILITIES,
    abilityLevel,
    getAbilityPotential,
} from "../game/data/abilityConfig";
import { getAbilityGrowthMultiplier } from "../game/systems/growthSystem";
import { getIdentityProfile } from "../game/data/identityProfiles";
import {
    calculateIdentityAnalysis,
    getIdentityCooldownRemainingDays,
} from "../game/systems/identitySystem";
import { CHARISMA_KEYS } from "../game/types/charisma";

const CHARISMA_LABELS = {
    sexy: "性感",
    fresh: "清新",
    cute: "可爱",
    chic: "都市",
    elegant: "典雅",
    quirky: "独特",
} as const;

const DEV_MODE = false;

function GameDashboard() {
    const {
        state,
        executeAction,
        lastActionResult,
        recordComeback,
        finishComebackPreparation,
        releaseComeback,
        completePromotion,
        lastProjectMessage,
        lastCareerEventMessage,
    } = useGame();
    const [showSocialStudio, setShowSocialStudio] = useState(false);
    const [showFanTalk, setShowFanTalk] = useState(false);
    const [showComebackStudio, setShowComebackStudio] = useState(false);
    const [showActivityStudio, setShowActivityStudio] = useState(false);
    const [socialReturnTarget, setSocialReturnTarget] = useState<"dashboard" | "activity">("dashboard");
    const { idol, fans, resources, time, world } = state;
    const activeComeback = state.projects.activeComeback;
    const comebackAvailability = canStartComeback(state);
    const comebackStatus = getComebackLifecycleStatus(state);
    const promotionLocked = activeComeback?.status === "promotion";
    const identityAnalysis = calculateIdentityAnalysis(idol);
    const identityCandidate = getIdentityProfile(identityAnalysis.leadingIdentityId);
    const identityCooldown = getIdentityCooldownRemainingDays(state.charisma, time.date);
    const allAbilities = [...CORE_ABILITIES, ...SUPPORT_ABILITIES];
    const totalFans = fans.coreFans + fans.casualFans + fans.talentFans + fans.visualFans;
    const fanGroups = [
        { label: "核心粉", count: fans.coreFans, satisfaction: fans.coreSatisfaction },
        { label: "路人粉", count: fans.casualFans, satisfaction: fans.casualSatisfaction },
        { label: "实力粉", count: fans.talentFans, satisfaction: fans.talentSatisfaction },
        { label: "视觉粉", count: fans.visualFans, satisfaction: fans.visualSatisfaction },
    ];
    const primaryFanGroup = fanGroups.reduce(
        (leading, group) => group.count > leading.count ? group : leading,
        fanGroups[0],
    );
    const visualCareLimit = Math.min(
        100,
        (idol.initialVisual ?? idol.visual) + BEAUTY_CARE_RULES.maximumPermanentGain,
    );

    if (state.events.eventQueue.length > 0) {
        return <EventCenter />;
    }

    if (showSocialStudio) {
        return (
            <SocialStudio
                onBack={() => {
                    setShowSocialStudio(false);
                    if (socialReturnTarget === "activity") setShowActivityStudio(true);
                }}
            />
        );
    }

    if (showActivityStudio) {
        return (
            <ActivityStudio
                onBack={() => setShowActivityStudio(false)}
                onOpenSocialSuggestion={() => {
                    setSocialReturnTarget("activity");
                    setShowActivityStudio(false);
                    setShowSocialStudio(true);
                }}
            />
        );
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
            <p>当前回归阶段：{comebackStatus}</p>
            <p>
                本年度已发行：{getCurrentYearComebackCount(state)} / 3
            </p>

            <h3>你的偶像</h3>
            <p>正式定位：{idol.identity}</p>
            <p>
                当前最高候选：{identityCandidate.displayName}
                {identityAnalysis.leadingIdentityId === identityAnalysis.currentIdentityId
                    ? "（与正式定位一致）"
                    : `（领先正式定位 ${identityAnalysis.scoreGap.toFixed(2)} 分）`}
            </p>
            <p>
                当前魅力倾向：{identityAnalysis.charismaTendencies[0].label}
                {" / "}{identityAnalysis.charismaTendencies[1].label}
            </p>
            {state.charisma.currentTrend && (
                <p>
                    形象趋势：{getIdentityProfile(
                        state.charisma.currentTrend.candidateIdentityId,
                    ).displayName}{" "}
                    {state.charisma.currentTrend.majorSignals} / 2次重大信号
                </p>
            )}
            {identityCooldown > 0 && <p>距离允许再次正式切换还有 {identityCooldown} 天。</p>}

            <h4>六维魅力</h4>
            {CHARISMA_KEYS.map((key) => (
                <p key={key}>{CHARISMA_LABELS[key]}：{idol[key].toFixed(2)}</p>
            ))}

            <h4>基础能力</h4>
            {CORE_ABILITIES.map((ability) => (
                <p key={ability}>
                    {ABILITY_LABELS[ability]}：{Math.round(idol[ability])} · {abilityLevel(idol[ability])}
                </p>
            ))}

            <h4>辅助能力</h4>
            {SUPPORT_ABILITIES.map((ability) => (
                <p key={ability}>
                    {ABILITY_LABELS[ability]}：{Math.round(idol[ability])} · {abilityLevel(idol[ability])}
                </p>
            ))}

            <details>
                <summary>查看完整角色档案</summary>
                <p>六维魅力用于人设与Concept匹配；七项能力用于训练、作品质量和职业机会。</p>
                {allAbilities.map((ability) => {
                    const value = idol[ability];
                    const multiplier = getAbilityGrowthMultiplier(value);
                    const atLimit = ability === "visual"
                        ? value >= visualCareLimit
                        : value >= 100;
                    return (
                        <article key={ability}>
                            <strong>{ABILITY_LABELS[ability]}：{value.toFixed(2)}</strong>
                            <p>潜力：{getAbilityPotential(idol, ability)}</p>
                            <p>当前成长倍率：{Math.round(multiplier * 100)}%</p>
                            <p>{atLimit ? "已接近或达到当前可用上限。" : ABILITY_PURPOSES[ability]}</p>
                            {ability === "visual" && (
                                <p>
                                    初始颜值 {idol.initialVisual ?? idol.visual} · 日常美容上限 {visualCareLimit} ·
                                    剩余 {Math.max(0, visualCareLimit - value).toFixed(2)}
                                </p>
                            )}
                        </article>
                    );
                })}
            </details>

            <h4>当前状态</h4>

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
            <p>总粉丝：{totalFans.toLocaleString()}</p>
            {fanGroups.map((group) => (
                <p key={group.label}>{group.label}：{group.count.toLocaleString()}</p>
            ))}
            <p>核心粉满意度：{Math.round(fans.coreSatisfaction)}</p>
            <p>核心粉信任度：{Math.round(fans.trust)}</p>
            <details>
                <summary>查看粉丝构成与关系</summary>
                <p>当前主要粉丝构成：{totalFans > 0 ? primaryFanGroup.label : "暂无粉丝"}</p>
                {fanGroups.map((group) => (
                    <article key={group.label}>
                        <strong>{group.label}</strong>
                        <p>
                            {group.count.toLocaleString()}人 ·
                            占比 {totalFans > 0 ? (group.count / totalFans * 100).toFixed(1) : "0.0"}% ·
                            满意度 {Math.round(group.satisfaction)}
                        </p>
                    </article>
                ))}
                <p>核心粉信任度：{Math.round(fans.trust)}</p>
            </details>

            <h3>公司资源</h3>
            <p>资金：{Math.round(resources.money).toLocaleString()}</p>
            <p>冻结资金：{Math.round(resources.reservedFunds).toLocaleString()}</p>
            <p>可用资金：{Math.round(getAvailableFunds(resources)).toLocaleString()}</p>
            <p>训练资源：{Math.round(resources.trainingResource)}</p>
            <p>制作质量：{Math.round(resources.productionQuality)}</p>
            <p>公司支持：{Math.round(resources.companySupport)}</p>
            <p>商业价值：{Math.round(resources.brandValue)}</p>

            <h3>市场趋势</h3>
            <p>Y2K：{world.marketTrend.Y2K}</p>
            <p>Luxury：{world.marketTrend.Luxury}</p>

            <h3>最近世界事件</h3>
            {lastCareerEventMessage && <p aria-live="polite">{lastCareerEventMessage}</p>}
            {state.events.careerHistory.slice(-2).reverse().map((event) => (
                <article key={`${event.eventType}-${event.year}-${event.relatedComebackId ?? event.partnerId ?? event.choice}`}>
                    <strong>{event.year}年 · {event.eventType === "festival" ? "夏日音乐节" : "年末合作舞台"}</strong>
                    <p>{event.result}</p>
                </article>
            ))}
            {state.events.history.length === 0 && state.events.careerHistory.length === 0 ? (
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

            <h3>日常活动</h3>
            <p>
                {promotionLocked
                    ? "打歌宣传期正在进行，普通活动暂时锁定。"
                    : "进入活动中心安排训练、休息或公开行程。"}
            </p>
            <button
                type="button"
                onClick={() => setShowActivityStudio(true)}
                disabled={promotionLocked}
            >
                进入活动中心
            </button>

            <hr />

            <h3>经营入口</h3>
            <p>SNS：{state.engagement.socialPostsThisMonth} / 7</p>
            <p>粉丝互动：{state.engagement.fanInteractionsThisMonth} 次</p>
            <button
                type="button"
                onClick={() => {
                    setSocialReturnTarget("dashboard");
                    setShowSocialStudio(true);
                }}
                disabled={promotionLocked}
            >
                SNS营业
            </button>

            <h3>回归项目</h3>
            {!activeComeback && (
                <>
                    <p>{comebackAvailability.reason}</p>
                    <button
                        type="button"
                        onClick={() => setShowComebackStudio(true)}
                        disabled={!comebackAvailability.allowed}
                    >
                        开始新回归企划
                    </button>
                </>
            )}

            {activeComeback?.status === "song_mv_production" && (
                <section>
                    <p>歌曲与 MV 正在后台制作。</p>
                    <p>剩余时间：{activeComeback.remainingDays} 天</p>
                    {activeComeback.stageEndsAt && (
                        <p>
                            预计完成：{activeComeback.stageEndsAt.year}年
                            {activeComeback.stageEndsAt.month}月
                            {activeComeback.stageEndsAt.day}日
                        </p>
                    )}
                </section>
            )}

            {activeComeback?.status === "recording_mv" && (
                <button type="button" onClick={recordComeback}>
                    进行歌曲录制与 MV 拍摄（5天）
                </button>
            )}

            {activeComeback?.status === "final_preparation" && (
                <button type="button" onClick={finishComebackPreparation}>
                    完成回归收尾（7天）
                </button>
            )}

            {activeComeback?.status === "ready_to_release" && (
                <button type="button" onClick={releaseComeback}>
                    正式发行
                </button>
            )}

            {activeComeback?.status === "promotion" && (
                <section>
                    <p>作品已发行，开始并完成固定 30 天打歌宣传期。</p>
                    <button type="button" onClick={completePromotion}>
                        完成打歌宣传期（30天）
                    </button>
                </section>
            )}

            {lastProjectMessage && <p aria-live="polite">{lastProjectMessage}</p>}

            {state.projects.comebackHistory.length > 0 && (
                <section>
                    <ReleaseResult />
                </section>
            )}

            {DEV_MODE && (
                <section>
                    <h3>旧月度行动（开发兼容）</h3>
                    {actions
                        .filter((action) => action.id !== "sns" && action.id !== "comeback")
                        .map((action) => (
                            <button
                                type="button"
                                key={action.id}
                                onClick={() => executeAction(action)}
                            >
                                {action.name}
                            </button>
                        ))}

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
            )}

            <h3>关系互动</h3>
            <p>粉丝互动不会消耗本月行动。</p>
            <button
                type="button"
                onClick={() => setShowFanTalk(true)}
                disabled={promotionLocked}
            >
                粉丝互动
            </button>

        </section>
    );
}

export default GameDashboard;
