import { useState } from "react";
import { concepts } from "../game/comeback";
import { visualConcepts } from "../game/data/visualConcepts";
import { useGame } from "../game/GameContext";
import { canStartComeback } from "../game/systems/projectSystem";
import { getAvailableFunds } from "../game/systems/resourceSystem";
import { genres } from "../game/song";
import { getGenreAbilityProfile } from "../game/data/genreAbilityProfiles";
import { ABILITY_LABELS } from "../game/data/abilityConfig";
import { activities } from "../game/data/activities";

interface ComebackStudioProps {
    onBack?: () => void;
}

function ComebackStudio({ onBack }: ComebackStudioProps) {
    const {
        state,
        planComeback,
        lastComebackPlan,
        lastProjectMessage,
    } = useGame();
    const [selectedConcept, setSelectedConcept] = useState(concepts[0]);
    const [selectedGenre, setSelectedGenre] = useState(genres[0]);
    const [selectedVisual, setSelectedVisual] = useState(visualConcepts[0]);
    const [hookStrength, setHookStrength] = useState(50);
    const [marketingBudget, setMarketingBudget] = useState(
        Math.min(20000, getAvailableFunds(state.resources)),
    );
    const availability = canStartComeback(state);
    const selectedGenreProfile = getGenreAbilityProfile(selectedGenre.id);

    function confirmPlan() {
        planComeback({
            concept: selectedConcept,
            genre: selectedGenre,
            hookStrength,
            visualConcept: selectedVisual,
            marketingBudget,
        });
    }

    return (
        <section>
            {onBack && <button type="button" onClick={onBack}>返回经营首页</button>}

            <h2>回归企划室</h2>
            {!availability.allowed && <p>{availability.reason}</p>}

            <h3>1. 选择 Concept</h3>
            {concepts.map((concept) => (
                <button
                    type="button"
                    key={concept.name}
                    onClick={() => setSelectedConcept(concept)}
                >
                    {concept.name}
                </button>
            ))}
            <p>{selectedConcept.description}</p>
            <p>核心气质：{selectedConcept.coreTraits.join(" / ")}</p>
            <p>
                当前市场趋势：{selectedConcept.marketTrend}{" "}
                {state.world.marketTrend[selectedConcept.marketTrend]}
            </p>

            <h3>2. 选择歌曲类型</h3>
            {genres.map((genre) => (
                <button
                    type="button"
                    key={genre.name}
                    onClick={() => setSelectedGenre(genre)}
                >
                    {genre.name}
                </button>
            ))}
            <p>{selectedGenre.description}</p>
            <p>最佳 Hook：{selectedGenre.hookRange[0]}–{selectedGenre.hookRange[1]}</p>
            <p>本曲风重点能力：</p>
            {selectedGenreProfile.primaryAbilities.map((focus) => (
                <p key={focus.ability}>
                    {ABILITY_LABELS[focus.ability]} {Math.round(focus.weight * 100)}%：{focus.reason}
                </p>
            ))}
            <p>
                推荐培养：{selectedGenreProfile.recommendedActivityIds
                    .map((activityId) => activities.find((activity) => activity.id === activityId)?.name)
                    .filter((name): name is string => Boolean(name))
                    .join("、")}
            </p>

            <h3>3. 设置 Hook：{hookStrength}</h3>
            <input
                type="range"
                min="0"
                max="100"
                value={hookStrength}
                onChange={(event) => setHookStrength(Number(event.target.value))}
            />

            <h3>4. 选择视觉方案</h3>
            {visualConcepts.map((visual) => (
                <button
                    type="button"
                    key={visual.id}
                    onClick={() => setSelectedVisual(visual)}
                >
                    {visual.name}
                </button>
            ))}
            <p>{selectedVisual.description}</p>

            <h3>5. 营销预算：{marketingBudget.toLocaleString()}</h3>
            <input
                type="range"
                min="0"
                max={getAvailableFunds(state.resources)}
                step="5000"
                value={marketingBudget}
                onChange={(event) => setMarketingBudget(Number(event.target.value))}
            />

            <p>确认企划将消耗 7 天，并进入 30 天后台制作。</p>
            <button
                type="button"
                onClick={confirmPlan}
                disabled={!availability.allowed}
            >
                确认回归企划
            </button>

            {lastProjectMessage && <p aria-live="polite">{lastProjectMessage}</p>}
            {lastComebackPlan && (
                <section>
                    <h3>最近企划评估</h3>
                    <p>Concept匹配：{lastComebackPlan.conceptFit}</p>
                    <p>市场趋势：{lastComebackPlan.marketFit}</p>
                    <p>歌曲适配：{lastComebackPlan.genreFit}</p>
                    <p>Hook适配：{lastComebackPlan.hookFit}</p>
                    <p>视觉统一：{lastComebackPlan.visualFit}</p>
                    <p>预期分：{lastComebackPlan.expectedScore}</p>
                </section>
            )}
        </section>
    );
}

export default ComebackStudio;
