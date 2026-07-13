import { useState } from "react";
import { concepts } from "../game/comeback";
import { visualConcepts } from "../game/data/visualConcepts";
import { useGame } from "../game/GameContext";
import { genres } from "../game/song";
import ReleaseResult from "./ReleaseResult";

interface ComebackStudioProps {
    onBack?: () => void;
}

function ComebackStudio({ onBack }: ComebackStudioProps) {
    const {
        state,
        planComeback,
        lastComebackPlan,
        releaseComeback,
        lastReleaseResult,
    } = useGame();
    const [selectedConcept, setSelectedConcept] = useState(concepts[0]);
    const [selectedGenre, setSelectedGenre] = useState(genres[0]);
    const [selectedVisual, setSelectedVisual] = useState(visualConcepts[0]);
    const [hookStrength, setHookStrength] = useState(50);
    const [marketingBudget, setMarketingBudget] = useState(
        Math.min(20000, state.resources.money),
    );
    const [hasPlanned, setHasPlanned] = useState(false);

    function generatePlan() {
        planComeback({
            concept: selectedConcept,
            genre: selectedGenre,
            hookStrength,
            visualConcept: selectedVisual,
            marketingBudget,
        });
        setHasPlanned(true);
    }

    return (
        <section>
            {onBack && <button type="button" onClick={onBack}>返回经营首页</button>}

            <h2>回归企划室 2.0</h2>
            <p>当前阶段：{state.comeback.status}</p>

            <h3>1. 选择 Concept</h3>
            {concepts.map((concept) => (
                <button
                    type="button"
                    key={concept.name}
                    onClick={() => {
                        setSelectedConcept(concept);
                        setHasPlanned(false);
                    }}
                >
                    {concept.name}
                </button>
            ))}
            <p>{selectedConcept.description}</p>
            <p>核心气质：{selectedConcept.coreTraits.join(" / ")}</p>
            <p>
                当前市场趋势：{selectedConcept.marketTrend} {state.world.marketTrend[selectedConcept.marketTrend]}
            </p>

            <h3>2. 选择歌曲类型</h3>
            {genres.map((genre) => (
                <button
                    type="button"
                    key={genre.name}
                    onClick={() => {
                        setSelectedGenre(genre);
                        setHasPlanned(false);
                    }}
                >
                    {genre.name}
                </button>
            ))}
            <p>{selectedGenre.description}</p>
            <p>最佳 Hook：{selectedGenre.hookRange[0]}–{selectedGenre.hookRange[1]}</p>

            <h3>3. 设置 Hook：{hookStrength}</h3>
            <input
                type="range"
                min="0"
                max="100"
                value={hookStrength}
                onChange={(event) => {
                    setHookStrength(Number(event.target.value));
                    setHasPlanned(false);
                }}
            />

            <h3>4. 选择视觉方案</h3>
            {visualConcepts.map((visual) => (
                <button
                    type="button"
                    key={visual.id}
                    onClick={() => {
                        setSelectedVisual(visual);
                        setHasPlanned(false);
                    }}
                >
                    {visual.name}
                </button>
            ))}
            <p>{selectedVisual.description}</p>

            <h3>5. 预留营销预算：{marketingBudget.toLocaleString()}</h3>
            <input
                type="range"
                min="0"
                max={state.resources.money}
                step="5000"
                value={marketingBudget}
                onChange={(event) => {
                    setMarketingBudget(Number(event.target.value));
                    setHasPlanned(false);
                }}
            />

            <br />
            <button type="button" onClick={generatePlan}>生成回归方案</button>

            {hasPlanned && lastComebackPlan && (
                <section aria-live="polite">
                    <h2>企划评估</h2>
                    <p>偶像与 Concept：{lastComebackPlan.conceptFit}</p>
                    <p>市场趋势：{lastComebackPlan.marketFit}</p>
                    <p>Concept-Song Fit：{lastComebackPlan.genreFit}</p>
                    <p>Hook 适配：{lastComebackPlan.hookFit}</p>
                    <p>视觉统一度：{lastComebackPlan.visualFit}</p>
                    <p>当前制作质量：{lastComebackPlan.productionScore}</p>
                    <h3>企划预期分：{lastComebackPlan.expectedScore}</h3>
                    {lastComebackPlan.notes.map((note) => <p key={note}>{note}</p>)}
                    <p>企划已保存；发行结算将在 Phase 6B 实现。</p>
                </section>
            )}

            {state.comeback.status === "planning" && (
                <section>
                    <h2>已保存的回归企划</h2>
                    <p>Concept：{state.comeback.concept}</p>
                    <p>Genre：{state.comeback.genre}</p>
                    <p>视觉：{state.comeback.visualConcept}</p>
                    <p>Hook：{state.comeback.hookStrength}</p>
                    <p>预期分：{state.comeback.expectedScore}</p>
                    <p>规划月份已经完成，发行后将进入四周打歌期。</p>
                    <button type="button" onClick={releaseComeback}>正式发行</button>
                </section>
            )}

            {state.comeback.status === "released" &&
                state.comeback.result &&
                lastReleaseResult && (
                    <ReleaseResult
                        concept={state.comeback.concept ?? "未定义"}
                        genre={state.comeback.genre ?? "未定义"}
                        result={lastReleaseResult}
                    />
                )}
        </section>
    );
}

export default ComebackStudio;
