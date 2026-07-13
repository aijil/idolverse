import CharacterCreation from "./components/CharacterCreation";
import Training from "./components/Training";
import { useGame } from "./game/GameContext";
import ComebackStudio from "./components/ComebackStudio";
import GameDashboard from "./components/GameDashboard";

const DEV_MODE = false;

function App(){

const { idol, state } = useGame();

return (

<div>

<h1>IDOLVERSE</h1>

<GameDashboard/>

{state.events.eventQueue.length === 0 && <>

<hr/>

<h2>当前偶像状态</h2>

<p>性感: {idol.sexy}</p>

<p>舞蹈: {idol.dance}</p>

<p>体力: {idol.energy}</p>

<CharacterCreation/>

<hr/>

{DEV_MODE && <Training/>}

<hr/>

{DEV_MODE && <ComebackStudio/>}

</>}

</div>

)

}


export default App;
