import type { ComebackResult } from "../game/types/comeback";
import { generateFanComments } from "../game/ai/fanCommentGenerator";
import { useGame } from "../game/GameContext";

interface ReleaseResultProps {
    concept: string;
    genre: string;
    result: ComebackResult;
}

const performanceLabels = {
    flop: "市场失利",
    average: "稳定发挥",
    success: "成功回归",
    hit: "爆款回归",
};

function ReleaseResult({ concept, genre, result }: ReleaseResultProps) {
    const { state } = useGame();
    const comments = generateFanComments(state, result);

    return (
        <section aria-live="polite">
            <h2>回归报告</h2>
            <p>Concept：{concept}</p>
            <p>Genre：{genre}</p>
            <h3>{performanceLabels[result.chartPerformance]}</h3>
            <p>爆款概率：{result.hitProbability}%</p>

            <h3>首周成绩</h3>
            <p>音源：{result.musicScore}</p>
            <p>销量：{result.salesScore}</p>
            <p>话题度：{result.publicScore}</p>

            <h3>四周打歌记录</h3>
            {result.promotionEvents.map((event) => <p key={event}>{event}</p>)}

            <h3>市场反馈</h3>
            <p>粉丝：“{result.fanReaction}”</p>
            <p>媒体：“{result.mediaReaction}”</p>

            <h3>社区评论</h3>
            <p>核心粉：{comments.coreFansComment}</p>
            <p>路人：{comments.casualFansComment}</p>
            <p>媒体：{comments.mediaComment}</p>
        </section>
    );
}

export default ReleaseResult;
