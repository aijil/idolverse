import type { Concept } from "../comeback";
import { concepts } from "../comeback";
import { resolveIdentityId } from "../data/identityCompatibility";
import type { CharismaVector } from "../types/charisma";
import { CHARISMA_KEYS } from "../types/charisma";
import type { GameState } from "../types/game";
import type { IdentityId } from "../types/identity";
import type {
    ComebackCharismaSnapshot,
    ComebackProject,
} from "../types/project";
import { clamp } from "../utils/clamp";
import { calculateConceptFit } from "./comebackSystem";

interface LegacyComebackProjectFields {
    identityIdAtPlanning?: IdentityId;
    identityNameAtPlanning?: string;
    brandIdentityAtPlanning?: string;
    conceptFitAtPlanning?: number;
}

export function copyCharismaVector(
    source: Pick<GameState["idol"], keyof CharismaVector>,
): CharismaVector {
    return Object.fromEntries(
        CHARISMA_KEYS.map((key) => [key, source[key]]),
    ) as CharismaVector;
}

export function cloneComebackCharismaSnapshot(
    snapshot: ComebackCharismaSnapshot,
): ComebackCharismaSnapshot {
    return {
        ...snapshot,
        charisma: { ...snapshot.charisma },
        capturedAt: { ...snapshot.capturedAt },
        compatibilityWarnings: snapshot.compatibilityWarnings
            ? [...snapshot.compatibilityWarnings]
            : undefined,
    };
}

export function createComebackCharismaSnapshot(
    state: GameState,
    concept: Concept,
    conceptFit = calculateConceptFit(state.idol, concept),
): ComebackCharismaSnapshot {
    return {
        charisma: copyCharismaVector(state.idol),
        identityId: resolveIdentityId(state.idol),
        identityName: state.idol.identity,
        brandIdentity: state.idol.brandIdentity,
        conceptId: concept.id,
        conceptName: concept.name,
        conceptFit: clamp(conceptFit, 0, 100),
        capturedAt: { ...state.time.date },
        source: "plan_confirmation",
    };
}

function conceptForProject(project: ComebackProject): Concept | undefined {
    return concepts.find((concept) =>
        project.conceptId
            ? concept.id === project.conceptId
            : concept.name === project.concept
    );
}

/** 将旧运行态项目一次性补齐为企划快照；调用方负责把结果写回状态。 */
export function ensureComebackCharismaSnapshot(
    state: GameState,
    project: ComebackProject,
): ComebackProject {
    if (project.charismaSnapshot) return project;

    const legacy = project as ComebackProject & LegacyComebackProjectFields;
    const concept = conceptForProject(project);
    const warnings = ["旧项目缺少企划魅力快照，已执行一次性兼容迁移。"];
    const legacyIdentityName = legacy.identityNameAtPlanning;
    const mappedIdentityId = legacy.identityIdAtPlanning ?? (
        legacyIdentityName
            ? resolveIdentityId({ identity: legacyIdentityName, identityId: undefined })
            : undefined
    );

    if (legacyIdentityName && !mappedIdentityId) {
        warnings.push(`无法识别旧定位名称“${legacyIdentityName}”，已保留原始名称。`);
    }

    let conceptFit: number;
    if (typeof legacy.conceptFitAtPlanning === "number") {
        conceptFit = legacy.conceptFitAtPlanning;
        warnings.push("Concept Fit 来自旧企划字段。");
    } else if (typeof project.conceptFit === "number") {
        conceptFit = project.conceptFit;
        warnings.push("Concept Fit 来自项目兼容字段。");
    } else if (typeof project.expectedScore === "number") {
        conceptFit = project.expectedScore;
        warnings.push("旧项目仅保留预期分，已将其作为兼容 Concept Fit。");
    } else if (concept) {
        conceptFit = calculateConceptFit(state.idol, concept);
        warnings.push("Concept Fit 最后回退为迁移时的当前魅力计算结果。");
    } else {
        conceptFit = 0;
        warnings.push("无法识别旧 Concept，兼容 Concept Fit 设为 0。");
    }

    const identityName = legacyIdentityName ?? state.idol.identity;
    if (!legacyIdentityName) {
        warnings.push("旧项目未保存企划定位，已使用迁移时的当前正式定位。");
    }
    warnings.push("旧项目未保存六维魅力，已使用迁移时的当前魅力生成独立副本。");

    return {
        ...project,
        charismaSnapshot: {
            charisma: copyCharismaVector(state.idol),
            identityId: mappedIdentityId ?? (
                !legacyIdentityName ? resolveIdentityId(state.idol) : undefined
            ),
            identityName,
            brandIdentity: legacy.brandIdentityAtPlanning ?? (
                !legacyIdentityName ? state.idol.brandIdentity : identityName
            ),
            conceptId: project.conceptId ?? concept?.id,
            conceptName: project.concept || concept?.name || "未知 Concept",
            conceptFit: clamp(conceptFit, 0, 100),
            capturedAt: { ...project.startedAt },
            source: "plan_confirmation",
            fallbackUsed: true,
            compatibilityWarnings: warnings,
        },
    };
}
