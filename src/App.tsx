import CharacterCreation from "./components/CharacterCreation";
import GameDashboard from "./components/GameDashboard";
import { useGame } from "./game/GameContext";

function App() {
    const { state } = useGame();

    return (
        <main>
            <h1>IDOLVERSE</h1>
            {state.idol.creationCompleted
                ? <GameDashboard />
                : <CharacterCreation />}
        </main>
    );
}

export default App;
