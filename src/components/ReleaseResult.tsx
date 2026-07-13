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

    if (!resolvedResult) return null;

    const comments = generateFanComments(state, resolvedResult);

    return (
        <section aria-live="polite">
            <h2>回归报告</h2>
            <p>Concept：{resolvedConcept}</p>
            <p>Genre：{resolvedGenre}</p>
            <h3>{performanceLabels[resolvedResult.chartPerformance]}</h3>
            <p>爆款概率：{resolvedResult.hitProbability}%</p>

            <h3>首周成绩</h3>
            <p>音源：{resolvedResult.musicScore}</p>
            <p>销量：{resolvedResult.salesScore}</p>
            <p>话题度：{resolvedResult.publicScore}</p>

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
