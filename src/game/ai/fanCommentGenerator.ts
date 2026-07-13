import type { ComebackResult } from "../types/comeback";
import type { GameState } from "../types/game";

export interface FanComments {
    coreFansComment: string;
    casualFansComment: string;
    mediaComment: string;
}

export function generateFanComments(
    state: GameState,
    result: ComebackResult,
): FanComments {
    const project = state.projects.activeComeback;
    const latest = state.projects.comebackHistory.at(-1);
    const concept = project?.concept ?? latest?.concept ?? "这次概念";
    const genre = project?.genre ?? latest?.genre ?? "这首歌";
    const identityAligned = concept === state.idol.identity;
    const highTrust = state.fans.trust >= 75;

    const coreFansComment = identityAligned
        ? highTrust
            ? `“${concept}就是她最有说服力的方向，陪她一路成长真的值得。”`
            : `“这次终于重新看见了熟悉的她，希望以后也能继续相信自己的风格。”`
        : highTrust
            ? `“虽然和过去的定位不同，但能看出她真的想挑战新的可能。”`
            : `“完成度不错，只是我们还需要一点时间理解这次风格变化。”`;

    const casualFansComment = result.chartPerformance === "hit"
        ? `“第一次刷到舞台就记住了，${genre}的副歌太抓耳了。”`
        : result.publicScore >= 65
            ? `“视觉和歌曲质感都不错，愿意再去了解一下她。”`
            : `“有几个亮点，但距离真正出圈好像还差一个记忆点。”`;

    const mediaComment = state.public.controversy >= 50
        ? `“作品成绩带来关注，但团队仍需处理持续发酵的争议。”`
        : result.chartPerformance === "hit"
            ? `“清晰的概念定位与成熟制作共同推动了本次爆款回归。”`
            : result.chartPerformance === "flop"
                ? `“企划与市场节奏未能完全契合，下一周期需要重新校准方向。”`
                : `“整体表现稳定，后续增长取决于能否延续舞台讨论度。”`;

    return { coreFansComment, casualFansComment, mediaComment };
}
