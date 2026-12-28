/**
 * 后室的实体（怪物）
 *  巡逻 → 察觉 → 追击；BFS 寻路（环形）；
 *  视觉：直线检测（含隔墙）；听觉：距离
 */
import { Node, MeshRenderer, utils, Material, Color } from 'cc';
import { Maze } from './Maze';
import { N, CELL, ENEMY_SPEED, ENEMY_CHASE_SPEED, ENEMY_SIGHT,
         ENEMY_HEAR_WALK, ENEMY_HEAR_SPRINT, ENEMY_KILL_DIST, wrap, wrapDelta } from './Config';
import { Player } from './Player';

export class Entity {
    node: Node;
    x: number; z: number;            // 逻辑世界坐标（0..N*CELL）
    private path: { x: number; z: number }[] = [];
    private pathIdx = 0;
    private repathT = 0;
    private awareness = 0;
    chasing = false;
    eaten = false;

    constructor(maze: Maze, x: number, z: number) {
        this.x = x; this.z = z;
        this.node = new Node('Entity');

        const geo = utils.MeshUtils.createMesh({
            positions: [
                -0.3, 0, -0.18,  0.3, 0, -0.18,  0.3, 1.9, -0.18,  -0.3, 1.9, -0.18,
                -0.3, 0,  0.18,  0.3, 0,  0.18,  0.3, 1.9,  0.18,  -0.3, 1.9,  0.18,
            ],
            indices: [
                0,1,2, 0,2,3,  5,4,7, 5,7,6,  1,5,6, 1,6,2,
                4,0,3, 4,3,7,  3,2,6, 3,6,7,  4,5,1, 4,1,0,
            ],
            colors: new Array(8).fill(0).flatMap(() => [0.03, 0.03, 0.03, 1]),
        });
        const mr = this.node.addComponent(MeshRenderer);
        mr.mesh = geo;
        mr.material = makeUnlitMat();
        this.node.setPosition(this.x, 0, this.z);
    }

    update(dt: number, maze: Maze, player: Player): void {
        const px = player.x, pz = player.z;
        const pd = Math.hypot(wrapDelta((px - this.x) / CELL), wrapDelta((pz - this.z) / CELL)) * CELL;

        // --- 感知 ---
        let sense = 0;
        if (pd < ENEMY_SIGHT && this.canSee(maze, px, pz)) {
            sense = 1 - Math.min(1, pd / ENEMY_SIGHT) * 0.55;
        }
        const hearR = player.sprinting ? ENEMY_HEAR_SPRINT : ENEMY_HEAR_WALK;
        if (pd < hearR) sense = Math.max(sense, 0.45 + 0.4 * (1 - pd / hearR));
        if (player.crouching) sense *= 0.5;

        if (sense > 0.25) this.awareness = Math.min(1, this.awareness + dt * (0.7 + sense * 1.6));
        else this.awareness = Math.max(0, this.awareness - dt * 0.16);

        if (!this.chasing && this.awareness >= 0.85) { this.chasing = true; this.repathT = 0; }
        if (this.chasing && this.awareness <= 0.05 && pd > 26) this.chasing = false;

        const speed = this.chasing ? ENEMY_CHASE_SPEED : ENEMY_SPEED;

        if (this.chasing) {
            this.repathT -= dt;
            if (this.repathT <= 0 || !this.path.length || this.pathIdx >= this.path.length) {
                this.repathT = 1.1;
                this.path = findPath(maze, this.x, this.z, px, pz);
                this.pathIdx = 0;
            }
        } else if (!this.path.length || this.pathIdx >= this.path.length) {
            // 随机巡逻
            const tx = Math.floor(Math.random() * N), ty = Math.floor(Math.random() * N);
            if (maze.grid[ty * N + tx] === 0) {
                this.path = findPath(maze, this.x, this.z, (tx + 0.5) * CELL, (ty + 0.5) * CELL);
                this.pathIdx = 0;
            }
        }

        // --- 沿路径移动 ---
        if (this.path.length && this.pathIdx < this.path.length) {
            const tp = this.path[this.pathIdx];
            const dx = wrapDelta((tp.x - this.x) / CELL) * CELL;
            const dz = wrapDelta((tp.z - this.z) / CELL) * CELL;
            const d = Math.hypot(dx, dz);
            if (d < 0.12) this.pathIdx++;
            else {
                this.x += (dx / d) * speed * dt;
                this.z += (dz / d) * speed * dt;
            }
        } else if (this.chasing) {
            const dx = wrapDelta((px - this.x) / CELL) * CELL;
            const dz = wrapDelta((pz - this.z) / CELL) * CELL;
            const d = Math.hypot(dx, dz);
            if (d > 0.01) { this.x += dx / d * speed * dt; this.z += dz / d * speed * dt; }
        }

        // 环形归一
        const L = N * CELL;
        this.x = ((this.x % L) + L) % L;
        this.z = ((this.z % L) + L) % L;

        this.node.setPosition(this.x, 0, this.z);

        if (pd < ENEMY_KILL_DIST && this.chasing) {
            this.eaten = true;
        }
    }

    private canSee(maze: Maze, px: number, pz: number): boolean {
        // 直线做格采样
        const ax = this.x, az = this.z;
        const d = Math.hypot(wrapDelta((px - ax) / CELL), wrapDelta((pz - az) / CELL)) * CELL;
        const steps = Math.max(2, Math.ceil(d / (CELL * 0.2)));
        let lastCell: number = -1;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const sx = ax + (wrapDelta((px - ax) / CELL) * CELL) * t;
            const sz = az + (wrapDelta((pz - az) / CELL) * CELL) * t;
            const cx = wrap(Math.floor(sx / CELL)), cy = wrap(Math.floor(sz / CELL));
            if (maze.grid[cy * N + cx] === 1) return false;
            const ci = cy * N + cx;
            if (lastCell >= 0 && lastCell !== ci) {
                const lx = lastCell % N, ly = (lastCell / N) | 0;
                if (maze.edgeBlocked(lx, ly, cx, cy)) return false;
            }
            lastCell = ci;
        }
        return true;
    }
}

/** BFS 寻路（环形） */
export function findPath(maze: Maze, fx: number, fz: number, tx: number, tz: number) {
    const a = wrap(Math.floor(fx / CELL)) + wrap(Math.floor(fz / CELL)) * N;
    const b = wrap(Math.floor(tx / CELL)) + wrap(Math.floor(tz / CELL)) * N;
    if (maze.grid[a] === 1 || maze.grid[b] === 1) return [];
    const prev = new Int32Array(N * N).fill(-1);
    const dist = new Int32Array(N * N).fill(-1);
    const q = [a]; dist[a] = 0;
    let h = 0;
    while (h < q.length) {
        const c = q[h++];
        if (c === b) break;
        const cx = c % N, cy = (c / N) | 0;
        for (const nb of maze.walkNeighbors(cx, cy)) {
            if (dist[nb] !== -1) continue;
            dist[nb] = dist[c] + 1;
            prev[nb] = c;
            q.push(nb);
        }
    }
    if (dist[b] < 0) return [];
    const cells: number[] = [];
    let cur = b;
    while (cur !== -1 && cur !== a) { cells.push(cur); cur = prev[cur]; }
    cells.reverse();
    return cells.map(i => ({ x: ((i % N) + 0.5) * CELL, z: (((i / N) | 0) + 0.5) * CELL }));
}

function makeUnlitMat(): Material {
    const m = new Material();
    m.initialize({ effectName: 'builtin-unlit' });
    m.setProperty('mainColor', new Color(8, 8, 8, 255));
    return m;
}
