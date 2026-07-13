import { applyTraining, trainings } from "../game/systems/trainingSystem";
import { useGame } from "../game/GameContext";

function Training() {
    const { idol, updateIdol } = useGame();

    return (
        <div>
            <h2>训练室</h2>

            {trainings.map((item) => (
                <div key={item.name}>
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                    <button
                        type="button"
                        onClick={() => {
                            const newIdol = applyTraining(idol, item);
                            updateIdol(newIdol);
                        }}
                    >
                        开始训练
                    </button>
                </div>
            ))}
        </div>
    );
}

export default Training;
