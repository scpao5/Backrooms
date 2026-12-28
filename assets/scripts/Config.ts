/** 全局常量 */

export const CELL = 3.6;        // 每格边长（米）
export const WALL_H = 2.9;      // 墙高
export const N = 50;            // 环形地图 N×N 格（取模）

export const EYE_H = 1.62;      // 眼睛高度
export const WALK_SPEED = 3.15;
export const SPRINT_SPEED = 5.35;
export const CROUCH_SPEED = 1.5;
export const PLAYER_R = 0.28;

export const STAMINA_MAX = 10;
export const STAMINA_DRAIN = 3.4;
export const STAMINA_REGEN = 1.7;

export const ENEMY_COUNT = 2;
export const ENEMY_SPEED = 2.05;
export const ENEMY_CHASE_SPEED = 2.9;
export const ENEMY_SIGHT = 19;
export const ENEMY_HEAR_WALK = 5.2;
export const ENEMY_HEAR_SPRINT = 13;
export const ENEMY_KILL_DIST = 0.95;

export const NOTES_TOTAL = 8;

export const FOG_COLOR = { r: 156, g: 138, b: 55 };
export const FOG_NEAR = 4.2;
export const FOG_FAR = 34;

/** 环形取模 */
export function wrap(v: number): number {
    return ((v % N) + N) % N;
}

/** 环形最短 dx（-N/2..N/2） */
export function wrapDelta(d: number): number {
    d = d % N;
    if (d > N / 2) d -= N;
    if (d < -N / 2) d += N;
    return d;
}

/** 环形两格之间最短格距 */
export function ringDist(ax: number, ay: number, bx: number, by: number): number {
    const dx = wrapDelta(bx - ax);
    const dy = wrapDelta(by - ay);
    return Math.sqrt(dx * dx + dy * dy);
}

/** 格子 -> 世界坐标（格心） */
export function cellToWorld(cx: number, cy: number): { x: number; z: number } {
    return { x: (cx + 0.5) * CELL, z: (cy + 0.5) * CELL };
}

/** 世界坐标 -> 格子（取模） */
export function worldToCell(wx: number, wz: number): { x: number; y: number } {
    return { x: wrap(Math.floor(wx / CELL)), y: wrap(Math.floor(wz / CELL)) };
}
