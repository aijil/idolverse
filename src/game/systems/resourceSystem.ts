import type { ResourceState } from "../types/resource";
import { clamp } from "../utils/clamp";

export function normalizeResourceState(resources: ResourceState): ResourceState {
    const money = Math.max(0, resources.money);
    const reservedFunds = clamp(resources.reservedFunds, 0, money);

    return {
        money,
        reservedFunds,
        trainingResource: clamp(resources.trainingResource, 0, 100),
        productionQuality: clamp(resources.productionQuality, 0, 100),
        companySupport: clamp(resources.companySupport, 0, 100),
        brandValue: clamp(resources.brandValue, 0, 100),
    };
}

export function getAvailableFunds(resources: ResourceState): number {
    return Math.max(0, resources.money - resources.reservedFunds);
}

export function reserveFunds(
    resources: ResourceState,
    amount: number,
): ResourceState | null {
    const reservation = Math.max(0, amount);
    if (getAvailableFunds(resources) < reservation) return null;

    return normalizeResourceState({
        ...resources,
        reservedFunds: resources.reservedFunds + reservation,
    });
}

export function settleReservedFunds(
    resources: ResourceState,
    amount: number,
): ResourceState {
    const settlement = Math.max(0, amount);

    if (resources.reservedFunds < settlement || resources.money < settlement) {
        throw new Error("冻结资金不足，无法完成项目结算");
    }

    return normalizeResourceState({
        ...resources,
        money: resources.money - settlement,
        reservedFunds: resources.reservedFunds - settlement,
    });
}

export function releaseReservedFunds(
    resources: ResourceState,
    amount: number,
): ResourceState {
    return normalizeResourceState({
        ...resources,
        reservedFunds: resources.reservedFunds - Math.max(0, amount),
    });
}
