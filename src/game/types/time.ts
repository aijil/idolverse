import type { GameDate } from "./date";

export interface TimeState {
    // 兼容旧系统；始终与 date.year/date.month 同步。
    currentMonth: number;
    currentYear: number;
    date: GameDate;
    totalDays: number;
    comebackCount: number;
}
