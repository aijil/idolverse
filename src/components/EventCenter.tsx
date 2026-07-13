import { collaborationPartners } from "../game/data/collaborationPartners";
import { useGame } from "../game/GameContext";
import { calculateCollaborationFit } from "../game/systems/careerEventSystem";
import {
    getPendingEvent,
    getPendingEventEntry,
} from "../game/systems/eventSystem";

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

    return (
        <section role="dialog" aria-modal="true" aria-labelledby="event-title">
            <p>突发事件</p>
            <h2 id="event-title">{event.title}</h2>
            <p>{event.description}</p>

            {event.interaction === "choice" && event.choices ? (
                <>
                    <h3>你准备如何回应？</h3>
                    {event.choices.map((choice) => (
                        <button
                            type="button"
                            key={choice.id}
                            onClick={() => resolveEventChoice(event.id, choice.id)}
                        >
                            {choice.text}
                        </button>
                    ))}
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
