import type { ComebackResult } from "../game/types/comeback";
import { generateFanComments } from "../game/ai/fanCommentGenerator";
import { useGame } from "../game/GameContext";

interface ReleaseResultProps {
    concept?: string;
    genre?: string;
    result?: ComebackResult;
}

const performanceLabels = {
    flop: "市场失利",
    average: "稳定发挥",
    success: "成功回归",
    hit: "爆款回归",
};

function ReleaseResult({ concept, genre, result }: ReleaseResultProps) {
    const { state } = useGame();
    const latest = state.projects.comebackHistory.at(-1);
    const resolvedResult = result ?? latest?.result;
    const resolvedConcept = concept ?? latest?.concept ?? "未定义";
    const resolvedGenre = genre ?? latest?.genre ?? "未定义";
    const planningSnapshot = latest?.charismaSnapshot;

    if (!resolvedResult) return null;

    const comments = generateFanComments(state, resolvedResult);

    return (
        <section aria-live="polite">
            <h2>回归报告</h2>
            <p>Concept：{resolvedConcept}</p>
            <p>Genre：{resolvedGenre}</p>
            {planningSnapshot && (
                <section>
                    <p>企划时Identity：{planningSnapshot.identityName}</p>
                    <p>企划时Concept：{planningSnapshot.conceptName}</p>
                    <p>企划时Concept Fit：{planningSnapshot.conceptFit}</p>
                    <p>Concept Fit来源：企划确认快照</p>
                    <p>发行后当前Identity：{state.idol.identity}</p>
                </section>
            )}
            <h3>{performanceLabels[resolvedResult.chartPerformance]}</h3>
            <p>爆款概率：{resolvedResult.hitProbability}%</p>

            <h3>首周成绩</h3>
            <p>音源：{resolvedResult.musicScore}</p>
            <p>销量：{resolvedResult.salesScore}</p>
            <p>话题度：{resolvedResult.publicScore}</p>

            {resolvedResult.quality && (
                <section>
                    <h3>作品质量拆分</h3>
                    <p>总回归质量：{resolvedResult.quality.comebackQuality}</p>
                    <p>曲风能力完成度：{resolvedResult.quality.genreAbilityScore}</p>
                    <p>概念适配：{resolvedResult.quality.conceptFit}</p>
                    <p>制作质量：{resolvedResult.quality.productionQuality}</p>
                    <p>录制状态：{resolvedResult.quality.recordingReadiness}</p>

                    <h4>本曲风重点能力</h4>
                    {resolvedResult.quality.focusAbilities.map((focus) => (
                        <p key={focus.ability}>
                            {focus.label} {Math.round(focus.weight * 100)}% ·
                            录制值 {Math.round(focus.value)} · 贡献 {focus.contribution}
                        </p>
                    ))}
                    <p>制作反馈：{resolvedResult.quality.feedback}</p>
                </section>
            )}

            <h3>四周打歌记录</h3>
            {resolvedResult.promotionEvents.map((event) => <p key={event}>{event}</p>)}

            <h3>市场反馈</h3>
            <p>粉丝：“{resolvedResult.fanReaction}”</p>
            <p>媒体：“{resolvedResult.mediaReaction}”</p>

            <h3>社区评论</h3>
            <p>核心粉：{comments.coreFansComment}</p>
            <p>路人：{comments.casualFansComment}</p>
            <p>媒体：{comments.mediaComment}</p>
        </section>
    );
}

export default ReleaseResult;
