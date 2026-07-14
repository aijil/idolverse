import { collaborationPartners } from "../game/data/collaborationPartners";
import { useGame } from "../game/GameContext";
import { calculateCollaborationFit } from "../game/systems/careerEventSystem";
import {
    getAvailableEventChoices,
    getPendingEvent,
    getPendingEventEntry,
    previewEventCharismaShift,
} from "../game/systems/eventSystem";
import { CHARISMA_KEYS } from "../game/types/charisma";

const CHARISMA_LABELS = {
    sexy: "Sexy",
    fresh: "Fresh",
    cute: "Cute",
    chic: "Chic",
    elegant: "Elegant",
    quirky: "Quirky",
} as const;

function EventCenter() {
    const {
        state,
        resolveEventChoice,
        acknowledgeEvent,
        resolveCareerEvent,
    } = useGame();
    const pending = getPendingEventEntry(state);
    const event = getPendingEvent(state);

    if (!pending) return null;

    if (pending.kind === "festival") {
        return (
            <section role="dialog" aria-modal="true" aria-labelledby="festival-title">
                <p>季节职业事件</p>
                <h2 id="festival-title">夏日音乐节邀请</h2>
                <p>最近的回归舞台表现获得音乐节主办方关注，团队收到演出邀请。</p>
                <p>资格来源：宣传期与 6–8 月夏季档期重叠。</p>
                <button type="button" onClick={() => resolveCareerEvent("accept")}>
                    接受邀请（3天）
                </button>
                <button type="button" onClick={() => resolveCareerEvent("decline")}>
                    婉拒邀请
                </button>
            </section>
        );
    }

    if (pending.kind === "collaboration") {
        return (
            <section role="dialog" aria-modal="true" aria-labelledby="collaboration-title">
                <p>年末职业事件</p>
                <h2 id="collaboration-title">年末合作舞台邀请</h2>
                <p>请选择合作对象。匹配同时考虑能力互补、概念协调、核心能力与人设适配。</p>
                {collaborationPartners.map((partner) => {
                    const fit = calculateCollaborationFit(state, partner);
                    return (
                        <article key={partner.id}>
                            <h3>{partner.name} · {partner.positioning}</h3>
                            <p>主要优势：{partner.strengths.join("、")}</p>
                            <p>匹配等级：{fit.fitLabel}</p>
                            <p>{fit.reason}</p>
                            <button
                                type="button"
                                onClick={() => resolveCareerEvent(partner.id)}
                            >
                                选择 {partner.name}（3天）
                            </button>
                        </article>
                    );
                })}
                <button type="button" onClick={() => resolveCareerEvent("decline")}>
                    拒绝合作
                </button>
            </section>
        );
    }

    if (!event) return null;
    const availableChoices = getAvailableEventChoices(state, event);

    return (
        <section role="dialog" aria-modal="true" aria-labelledby="event-title">
            <p>突发事件</p>
            <h2 id="event-title">{event.title}</h2>
            <p>{event.description}</p>

            {event.interaction === "choice" && availableChoices.length > 0 ? (
                <>
                    <h3>你准备如何回应？</h3>
                    {availableChoices.map((choice) => {
                        const preview = previewEventCharismaShift(state, pending, choice);
                        const requestedChanges = preview
                            ? CHARISMA_KEYS.filter((key) =>
                                (preview.requestedChanges[key] ?? 0) !== 0
                            )
                            : [];

                        return (
                            <article key={choice.id}>
                                <button
                                    type="button"
                                    onClick={() => resolveEventChoice(event.id, choice.id)}
                                >
                                    {choice.text}
                                </button>
                                {choice.durationDays ? <p>占用时间：{choice.durationDays}天</p> : null}
                                {preview && (
                                    <>
                                        <p>
                                            形象变化：{requestedChanges.map((key) => {
                                                const value = preview.requestedChanges[key] ?? 0;
                                                return `${CHARISMA_LABELS[key]} ${value > 0 ? "+" : ""}${value}`;
                                            }).join(" / ")}
                                        </p>
                                        <p>
                                            预计规则：{choice.charismaShift?.majorChange
                                                ? "重大形象转型，可能影响正式Identity"
                                                : "普通形象调整，不累计重大Identity信号"}
                                            ；总量重新分配
                                        </p>
                                    </>
                                )}
                            </article>
                        );
                    })}
                    <p>已经确认或发行的作品不会因本次形象变化而改变。</p>
                </>
            ) : (
                <button type="button" onClick={() => acknowledgeEvent(event.id)}>
                    确认
                </button>
            )}
        </section>
    );
}

export default EventCenter;
