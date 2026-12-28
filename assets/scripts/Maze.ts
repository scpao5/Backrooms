/**
 * 后室迷宫 —— 50×50 环形（取模）
 *
 * grid[y*N+x]  0 = 可走, 1 = 墙
 * cellWall[  ] 每格隔墙: [v, h]
 *   v = 该格右边缘有竖墙（隔开 (x,y) 与 (x+1)%N, y）
 *   h = 该格下边缘有横墙（隔开 (x,y) 与 x, (y+1)%N）
 *
 * 环形：所有邻居都取模；BFS 天然在环上。
 */
import { N } from './Config';

export class Maze {
    grid: Uint8Array;
    cellWall: Uint8Array;   // idx*2 + dir, dir: 0=右(竖墙) 1=下(横墙)
    spawn = { x: 0, y: 0 };
    exit = { x: 0, y: 0 };
    notes: { x: number; y: number }[] = [];

    constructor(seed?: number) {
        if (seed !== undefined) this.seed = seed;
        this.grid = new Uint8Array(N * N);
        this.cellWall = new Uint8Array(N * N * 2);
    }
    private seed = 0;

    private rnd(): number {
        // 简单 LCG，无需依赖引擎随机
        this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
        return this.seed / 0x100000000;
    }

    idx(x: number, y: number): number { return y * N + x; }

    isWall(x: number, y: number): boolean {
        const xx = ((x % N) + N) % N;
        const yy = ((y % N) + N) % N;
        return this.grid[this.idx(xx, yy)] === 1;
    }

    /* ============ 生成 ============ */
    build(): void {
        this.grid.fill(1);
        this.cellWall.fill(0);

        // 1. 环形递归分割：用「不带边界的矩形」在 N×N 上切
        //    因为要环形无缝，用环形分割：先切一刀（横/竖），再在两侧递归，
        //    但 50×50 直接做「随机挖走廊 + 房间」更稳。
        //    这里用：随机游走挖洞 → 再补一些房间 → 再打通形成环。
        this.carveRandomRooms();
        this.ensureConnectivity();
        this.addCellWalls();
        this.pickSpawnAndExit();
        this.placeNotes();
    }

    /* 1. 在 N×N 上随机挖出可走的格 */
    private carveRandomRooms(): void {
        // 先整体随机铺（约 70% 可走），保证够开阔
        for (let i = 0; i < N * N; i++) {
            this.grid[i] = this.rnd() < 0.70 ? 0 : 1;
        }
        // 随机游走：挖出几条长廊
        for (let k = 0; k < 120; k++) {
            let x = Math.floor(this.rnd() * N);
            let y = Math.floor(this.rnd() * N);
            let dir = Math.floor(this.rnd() * 4);
            const len = 4 + Math.floor(this.rnd() * 10);
            for (let s = 0; s < len; s++) {
                this.grid[this.idx(x, y)] = 0;
                dir = (dir + (this.rnd() < 0.25 ? 1 : (this.rnd() < 0.5 ? -1 : 0)) + 4) % 4;
                if (dir === 0) x = (x + 1) % N;
                else if (dir === 1) y = (y + 1) % N;
                else if (dir === 2) x = (x - 1 + N) % N;
                else y = (y - 1 + N) % N;
            }
        }
        // 环形边界上的格不要全是墙（否则环没意义）—— 这里不额外处理，
        // 因为「取模」是逻辑上的，邻居本来就会绕。
    }

    /* 2. 只保留最大连通块（环上 BFS） */
    private ensureConnectivity(): void {
        const comp = this.largestComponent();
        const mark = new Uint8Array(N * N);
        for (const c of comp) mark[c] = 1;
        for (let i = 0; i < N * N; i++) {
            if (this.grid[i] === 0 && !mark[i]) this.grid[i] = 1;
        }
    }

    /** 邻居（4 邻，环形取模，忽略隔墙） */
    neighbors(x: number, y: number): number[] {
        return [
            this.idx((x + 1) % N, y),
            this.idx((x + N - 1) % N, y),
            this.idx(x, (y + 1) % N),
            this.idx(x, (y + N - 1) % N),
        ];
    }

    largestComponent(): number[] {
        const seen = new Uint8Array(N * N);
        let best: number[] = [];
        for (let i = 0; i < N * N; i++) {
            if (this.grid[i] !== 0 || seen[i]) continue;
            const comp: number[] = [];
            const q = [i];
            seen[i] = 1;
            while (q.length) {
                const c = q.pop()!;
                comp.push(c);
                const cx = c % N, cy = (c / N) | 0;
                for (const nb of this.neighbors(cx, cy)) {
                    if (this.grid[nb] === 1 || seen[nb]) continue;
                    seen[nb] = 1;
                    q.push(nb);
                }
            }
            if (comp.length > best.length) best = comp;
        }
        return best;
    }

    /* 隔墙：两格之间是否被挡 */
    edgeBlocked(ax: number, ay: number, bx: number, by: number): boolean {
        const axx = ((ax % N) + N) % N, ayy = ((ay % N) + N) % N;
        const bxx = ((bx % N) + N) % N, byy = ((by % N) + N) % N;
        if (byy === ayy && bxx === (axx + 1) % N) return this.cellWall[this.idx(axx, ayy) * 2 + 0] === 1;
        if (byy === ayy && bxx === (axx + N - 1) % N) return this.cellWall[this.idx(bxx, byy) * 2 + 0] === 1;
        if (bxx === axx && byy === (ayy + 1) % N) return this.cellWall[this.idx(axx, ayy) * 2 + 1] === 1;
        if (bxx === axx && byy === (ayy + N - 1) % N) return this.cellWall[this.idx(bxx, byy) * 2 + 1] === 1;
        return false;
    }

    /** 真正可走的 4 邻（考虑隔墙） */
    walkNeighbors(x: number, y: number): number[] {
        const out: number[] = [];
        const xs = [(x + 1) % N, (x + N - 1) % N, x, x];
        const ys = [y, y, (y + 1) % N, (y + N - 1) % N];
        for (let k = 0; k < 4; k++) {
            const nx = xs[k], ny = ys[k];
            if (this.grid[this.idx(nx, ny)] !== 0) continue;
            if (this.edgeBlocked(x, y, nx, ny)) continue;
            out.push(this.idx(nx, ny));
        }
        return out;
    }

    /* 3. 格内隔墙 —— 用生成树保证不破坏连通性 */
    private addCellWalls(): void {
        const comp = this.largestComponent();
        const inComp = new Uint8Array(N * N);
        for (const c of comp) inComp[c] = 1;

        // 随机 DFS 生成树
        const seen = new Uint8Array(N * N);
        const tree = new Set<string>();
        const edgeKey = (a: number, b: number) => (a < b ? a + ':' + b : b + ':' + a);

        const stack: number[] = [comp[0]];
        seen[comp[0]] = 1;
        while (stack.length) {
            const cur = stack[stack.length - 1];
            const cx = cur % N, cy = (cur / N) | 0;
            const cand: number[] = [];
            for (const nb of this.neighbors(cx, cy)) {
                if (this.grid[nb] !== 0 || seen[nb] || !inComp[nb]) continue;
                cand.push(nb);
            }
            if (!cand.length) { stack.pop(); continue; }
            const pick = cand[Math.floor(this.rnd() * cand.length)];
            seen[pick] = 1;
            tree.add(edgeKey(cur, pick));
            stack.push(pick);
        }

        // 非树边：随机加隔墙
        for (const c of comp) {
            const cx = c % N, cy = (c / N) | 0;
            const r = this.idx(cx, cy);
            // 右边界
            const rx = (cx + 1) % N;
            const ridx = this.idx(rx, cy);
            if (this.grid[ridx] === 0 && inComp[ridx] && !tree.has(edgeKey(c, ridx))) {
                if (this.rnd() < 0.55) this.cellWall[r * 2 + 0] = 1;
            }
            // 下边界
            const dy = (cy + 1) % N;
            const didx = this.idx(cx, dy);
            if (this.grid[didx] === 0 && inComp[didx] && !tree.has(edgeKey(c, didx))) {
                if (this.rnd() < 0.55) this.cellWall[r * 2 + 1] = 1;
            }
        }
    }

    /* 4. 出生点 & 出口 */
    private pickSpawnAndExit(): void {
        const comp = this.largestComponent();
        const spawnIdx = comp[Math.floor(this.rnd() * comp.length)];
        this.spawn = { x: spawnIdx % N, y: (spawnIdx / N) | 0 };

        const dist = this.bfsDistances(this.spawn.x, this.spawn.y);
        let best = -1, bi = spawnIdx;
        for (const c of comp) {
            if (dist[c] > best) { best = dist[c]; bi = c; }
        }
        this.exit = { x: bi % N, y: (bi / N) | 0 };
    }

    /** BFS（考虑隔墙，环形） */
    bfsDistances(sx: number, sy: number): Int32Array {
        const dist = new Int32Array(N * N).fill(-1);
        const start = this.idx(sx, sy);
        dist[start] = 0;
        const q = [start];
        let head = 0;
        while (head < q.length) {
            const c = q[head++];
            const cx = c % N, cy = (c / N) | 0;
            for (const nb of this.walkNeighbors(cx, cy)) {
                if (dist[nb] !== -1) continue;
                dist[nb] = dist[c] + 1;
                q.push(nb);
            }
        }
        return dist;
    }

    /* 5. 纸条位置 */
    private placeNotes(): void {
        const comp = this.largestComponent();
        const dSpawn = this.bfsDistances(this.spawn.x, this.spawn.y);
        const dExit = this.bfsDistances(this.exit.x, this.exit.y);
        const cand: number[] = [];
        for (const c of comp) {
            const cx = c % N, cy = (c / N) | 0;
            if (cx === this.spawn.x && cy === this.spawn.y) continue;
            if (cx === this.exit.x && cy === this.exit.y) continue;
            if (dSpawn[c] < 4 || dExit[c] < 2) continue;
            cand.push(c);
        }
        // 洗牌
        for (let i = cand.length - 1; i > 0; i--) {
            const j = Math.floor(this.rnd() * (i + 1));
            const t = cand[i]; cand[i] = cand[j]; cand[j] = t;
        }
        const picked: number[] = [];
        for (const c of cand) {
            if (picked.length >= 8) break;
            const cx = c % N, cy = (c / N) | 0;
            let ok = true;
            for (const p of picked) {
                const px = p % N, py = (p / N) | 0;
                if (Math.abs(px - cx) + Math.abs(py - cy) < 5) { ok = false; break; }
            }
            if (ok) picked.push(c);
        }
        // 不够再放宽
        if (picked.length < 8) {
            for (const c of cand) {
                if (picked.length >= 8) break;
                if (!picked.includes(c)) picked.push(c);
            }
        }
        this.notes = picked.map(i => ({ x: i % N, y: (i / N) | 0 }));
    }
}
