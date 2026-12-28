/**
 * 把 Maze 变成 3D 场景：
 *  - 一次性合并：所有墙体/地板/天花板合进一个 mesh（顶点色），draw call 极少
 *  - 一个节点承载，不逐个建 Node
 */
import { Node, MeshRenderer, utils, Material, Color, Mesh, gfx } from 'cc';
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
