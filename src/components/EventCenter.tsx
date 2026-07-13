import { useGame } from "../game/GameContext";
import { getPendingEvent } from "../game/systems/eventSystem";

function EventCenter() {
    const { state, resolveEventChoice } = useGame();
    const event = getPendingEvent(state);

    if (!event || !event.choices) {
        return null;
    }

    return (
        <section role="dialog" aria-modal="true" aria-labelledby="event-title">
            <p>突发事件</p>
            <h2 id="event-title">{event.title}</h2>
            <p>{event.description}</p>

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
        </section>
    );
}

export default EventCenter;
