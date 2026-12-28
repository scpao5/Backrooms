/**
 * 把 Maze 变成 3D 场景：
 *  - 一次性合并：所有墙体/地板/天花板合进一个 mesh（顶点色），draw call 极少
 *  - 一个节点承载，不逐个建 Node
 */
import { Node, MeshRenderer, utils, Material, Color, Mesh, gfx, Texture2D, ImageAsset } from 'cc';
import { Maze } from './Maze';
import { N, CELL, WALL_H, FOG_COLOR } from './Config';

const WALL_T = 0.22;

export class World {
    root: Node;

    constructor() {
        this.root = new Node('World');
    }

    /** 把整张地图构建成一个合批 mesh */
    build(maze: Maze): Node {
        const pos: number[] = [];
        const nor: number[] = [];
        const col: number[] = [];
        const idx: number[] = [];

        const pushQuad = (
            p0: number[], p1: number[], p2: number[], p3: number[],
            n: number[], c: number[]
        ) => {
            const base = pos.length / 3;
            pos.push(...p0, ...p1, ...p2, ...p3);
            for (let i = 0; i < 4; i++) nor.push(...n);
            for (let i = 0; i < 4; i++) col.push(...c);
            idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        };

        const WALL_C = [0.78, 0.72, 0.45, 1];
        const FLOOR_C = [0.42, 0.35, 0.16, 1];
        const CEIL_C = [0.78, 0.75, 0.60, 1];

        const S = CELL, T = WALL_T, H = WALL_H;

        // 地板 & 天花板：每个可走格各一块（顶点合并）
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                if (maze.grid[y * N + x] !== 0) continue;
                const cx = (x + 0.5) * S, cz = (y + 0.5) * S;
                const x0 = cx - S / 2, x1 = cx + S / 2;
                const z0 = cz - S / 2, z1 = cz + S / 2;

                // 地板（朝上）：从上看顺时针
                pushQuad(
                    [x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0],
                    [0, 1, 0], FLOOR_C
                );
                // 天花板（朝下）
                pushQuad(
                    [x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1],
                    [0, -1, 0], CEIL_C
                );
            }
        }

        // 墙：每个可走格的四个边，如果邻格是墙或有隔墙就生成一个 box
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                if (maze.grid[y * N + x] !== 0) continue;
                const cx = (x + 0.5) * S, cz = (y + 0.5) * S;

                const wallN = maze.isWall(x, y + 1) || maze.edgeBlocked(x, y, x, y + 1);
                const wallS = maze.isWall(x, y - 1) || maze.edgeBlocked(x, y, x, y - 1);
                const wallE = maze.isWall(x + 1, y) || maze.edgeBlocked(x, y, x + 1, y);
                const wallW = maze.isWall(x - 1, y) || maze.edgeBlocked(x, y, x - 1, y);

                if (wallN) pushWall(cx, cz + S / 2, S + T, T, pushQuad, WALL_C, H, true);
                if (wallS) pushWall(cx, cz - S / 2, S + T, T, pushQuad, WALL_C, H, true);
                if (wallE) pushWall(cx + S / 2, cz, T, S + T, pushQuad, WALL_C, H, false);
                if (wallW) pushWall(cx - S / 2, cz, T, S + T, pushQuad, WALL_C, H, false);
            }
        }

        console.log(`[World] mesh: ${pos.length / 3} verts, ${idx.length / 3} tris`);

        const mesh = utils.MeshUtils.createMesh({
            positions: pos,
            normals: nor,
            colors: col,
            indices: idx,
        });

        const node = new Node('WorldMesh');
        node.setParent(this.root);
        const mr = node.addComponent(MeshRenderer);
        mr.mesh = mesh;
        mr.material = makeUnlitMaterial();

        return this.root;
    }

    /** 在墙上画深红箭头（指向出口方向） */
    buildArrows(maze: Maze): void {
        const S = CELL;
        const all = new Node('Arrows');
        all.setParent(this.root);
        const ex = (maze.exit.x + 0.5) * S;
        const ez = (maze.exit.y + 0.5) * S;
        const arrowMats = makeArrowMaterials();

        // 在可走格中，挑一些贴着墙的格（可走格四面有墙的）
        let placed = 0;
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                if (maze.grid[y * N + x] !== 0) continue;
                // 这个格是否至少一面墙？
                const cx = (x + 0.5) * S, cz = (y + 0.5) * S;

                const dirs: [number, number, number, number][] = [];  // (dx,dz, nx,nz)
                if (maze.isWall(x, y + 1)) dirs.push([0, 1, 0, 1]);   // 北墙 +z 面
                if (maze.isWall(x, y - 1)) dirs.push([0, -1, 0, -1]);
                if (maze.isWall(x + 1, y)) dirs.push([1, 0, 1, 0]);
                if (maze.isWall(x - 1, y)) dirs.push([-1, 0, -1, 0]);

                // 随机贴 1 个（不是每格都贴）
                if (!dirs.length || Math.random() > 0.22) continue;
                const d = dirs[Math.floor(Math.random() * dirs.length)];

                // 箭头指向出口方向
                const ang = Math.atan2(ex - cx, ez - cz);   // 世界方位角
                const n = makeArrowPlane(arrowMats[Math.floor(Math.random() * arrowMats.length)], ang);
                n.setParent(all);
                // 贴在墙上：墙在 cell 边缘
                const off = S / 2 - 0.02;
                n.setPosition(cx + d[2] * off, 1.45, cz + d[3] * off);
                // 墙面朝向 + 箭头转向出口
                const faceYaw = (d[2] === 1 ? -90 : d[2] === -1 ? 90 : d[3] === 1 ? 180 : 0);
                n.setRotationFromEuler(0, faceYaw + (ang * 180 / Math.PI), 0);
                placed++;
                if (placed >= 24) break;
            }
            if (placed >= 24) break;
        }
    }
}

/** 深红手绘箭头：多张随机笔触贴图 */
let _arrowMats: Material[] | null = null;

function makeArrowMaterials(): Material[] {
    if (_arrowMats) return _arrowMats;
    _arrowMats = [];
    for (let v = 0; v < 5; v++) _arrowMats.push(makeOneArrowMat(v));
    return _arrowMats;
}

function makeOneArrowMat(seed: number): Material {
    const CW = 512, CH = 256;
    const cv = document.createElement('canvas');
    cv.width = CW; cv.height = CH;
    const ctx = cv.getContext('2d');

    // 简易 LCG，笔触可复现
    let sd = (seed * 9301 + 49297 + 12345) >>> 0;
    const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 0x100000000; };

    const jitter = (amt: number) => (rnd() - 0.5) * amt;

    ctx.strokeStyle = 'rgba(96,10,10,0.92)';   // 深红
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 「手画」折线：沿线段走，每点随机偏
    const sketchLine = (x0: number, y0: number, x1: number, y1: number,
                        w: number, nseg = 10, jit = 5) => {
        ctx.beginPath();
        ctx.lineWidth = w;
        ctx.moveTo(x0 + jitter(jit), y0 + jitter(jit));
        for (let i = 1; i <= nseg; i++) {
            const t = i / nseg;
            ctx.lineTo(x0 + (x1 - x0) * t + jitter(jit),
                       y0 + (y1 - y0) * t + jitter(jit));
        }
        ctx.stroke();
    };

    // 箭头主体：主干（横向 +x），重复 3 遍画成毛糙
    const y = CH * 0.5;
    for (let k = 0; k < 3; k++) {
        sketchLine(40, y + jitter(14), CW * 0.75, y + jitter(14), 5 + rnd() * 4, 14, 7);
    }
    // 箭头头部：两条斜线（+x 端）
    const hx = CW * 0.84, hy = y;
    for (let k = 0; k < 3; k++) {
        sketchLine(hx, hy, hx - CW * 0.14, hy + CH * 0.30 + jitter(10), 5 + rnd() * 4, 12, 8);
        sketchLine(hx, hy, hx - CW * 0.14, hy - CH * 0.30 + jitter(10), 5 + rnd() * 4, 12, 8);
    }

    const img = new ImageAsset(cv as any);
    const tex = new Texture2D(); tex.image = img;

    const m = new Material();
    m.initialize({
        effectName: 'builtin-unlit',
        defines: { USE_TEXTURE: true, USE_ALPHA_TEST: true },
    });
    m.setProperty('mainTexture', tex);
    // alpha 阈值：大于 0.3 的像素留下，其余丢弃
    m.setProperty('alphaThreshold', 0.3);
    return m;
}

function makeArrowPlane(mat: Material, angle: number): Node {
    const w = 0.55, h = 0.28;
    const hw = w / 2, hh = h / 2;
    const positions = [-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0];
    const indices = [0, 1, 2, 0, 2, 3];
    const uvs = [0, 0, 1, 0, 1, 1, 0, 1];
    const mesh = utils.MeshUtils.createMesh({ positions, indices, uvs });
    const n = new Node('Arrow');
    const mr = n.addComponent(MeshRenderer);
    mr.mesh = mesh; mr.material = mat;
    return n;
}

function pushWall(
    cx: number, cz: number, sx: number, sz: number,
    pushQuad: (p0: number[], p1: number[], p2: number[], p3: number[],
               n: number[], c: number[]) => void,
    c: number[], H: number, alongX: boolean
) {
    const hx = sx / 2, hz = sz / 2;
    const x0 = cx - hx, x1 = cx + hx;
    const z0 = cz - hz, z1 = cz + hz;

    // 4 个侧面 + 顶面
    // 前(+z)
    pushQuad([x0, 0, z1], [x1, 0, z1], [x1, H, z1], [x0, H, z1], [0, 0, 1], c);
    // 后(-z)
    pushQuad([x1, 0, z0], [x0, 0, z0], [x0, H, z0], [x1, H, z0], [0, 0, -1], c);
    // 右(+x)
    pushQuad([x1, 0, z1], [x1, 0, z0], [x1, H, z0], [x1, H, z1], [1, 0, 0], c);
    // 左(-x)
    pushQuad([x0, 0, z0], [x0, 0, z1], [x0, H, z1], [x0, H, z0], [-1, 0, 0], c);
    // 顶
    pushQuad([x0, H, z1], [x1, H, z1], [x1, H, z0], [x0, H, z0], [0, 1, 0], c);
}

function makeUnlitMaterial(): Material {
    const mat = new Material();
    mat.initialize({
        effectName: 'builtin-unlit',
        defines: { USE_VERTEX_COLOR: true },
    });
    return mat;
}
