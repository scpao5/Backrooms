/**
 * Level 0 的出口：
 *  门上有 "EXIT" 字样 + 皮克托先生（安全出口奔跑小人）
 *  打开门 → 门后是一个很深的坑 → 跳进去 = 过关
 */
import { Node, MeshRenderer, utils, Material, Color } from 'cc';
import { CELL, N } from './Config';

export class ExitDoor {
    node: Node;
    /** 门所在格的世界中心 */
    x = 0; z = 0;
    opened = false;

    constructor(x: number, z: number) {
        this.x = x; this.z = z;
        this.node = new Node('ExitDoor');
        this.node.setPosition(x, 0, z);
        this.build();
    }

    private build(): void {
        // 门框 + 门板（用顶点色）
        const door = makeBox(1.4, 2.3, 0.12, [0.42, 0.32, 0.18, 1]);
        door.setParent(this.node);
        door.setPosition(0, 1.15, 0);

        // EXIT 牌（一块亮红底、白字的平面 —— 用程序化canvas贴图）
        const exitSign = makeSignPlane(EXIT_SIGN_W, EXIT_SIGN_H);
        exitSign.setParent(this.node);
        exitSign.setPosition(0, 2.55, 0.075);

        // 皮克托先生 —— 画在门板上的小图形（用 Canvas 贴图）
        const picto = makeSignPlane(0.55, 0.9);
        picto.setParent(this.node);
        picto.setPosition(0, 1.45, 0.075);

        // 门后深坑：一个向下延伸的盒子（暗色）
        const pit = makeBox(1.2, 6.0, 1.2, [0.02, 0.02, 0.02, 1]);
        pit.setParent(this.node);
        pit.setPosition(0, -3.05, 0.7);
    }

    /** 玩家走到门前 / 打开门 */
    open(): void { this.opened = true; }
}

/* ---------- 简易几何工具 ---------- */

function makeBox(w: number, h: number, d: number, c: number[]): Node {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const positions = [
        -hw, -hh, -hd, hw, -hh, -hd, hw, hh, -hd, -hw, hh, -hd,
        -hw, -hh, hd, hw, -hh, hd, hw, hh, hd, -hw, hh, hd,
    ];
    const indices = [
        0, 1, 2, 0, 2, 3, 5, 4, 7, 5, 7, 6,
        1, 5, 6, 1, 6, 2, 4, 0, 3, 4, 3, 7,
        3, 2, 6, 3, 6, 7, 4, 5, 1, 4, 1, 0,
    ];
    const colors: number[] = [];
    for (let i = 0; i < 8; i++) colors.push(...c);
    const mesh = utils.MeshUtils.createMesh({ positions, indices, colors });
    const n = new Node('Box');
    const mr = n.addComponent(MeshRenderer);
    mr.mesh = mesh;
    const m = new Material();
    m.initialize({ effectName: 'builtin-unlit', defines: { USE_VERTEX_COLOR: true } });
    mr.material = m;
    return n;
}

function makeSignPlane(w: number, h: number): Node {
    const hw = w / 2, hh = h / 2;
    const positions = [-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0];
    const indices = [0, 1, 2, 0, 2, 3];
    const colors = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
    const mesh = utils.MeshUtils.createMesh({ positions, indices, colors });
    const n = new Node('Sign');
    const mr = n.addComponent(MeshRenderer);
    mr.mesh = mesh;
    const m = new Material();
    m.initialize({ effectName: 'builtin-unlit', defines: { USE_VERTEX_COLOR: true } });
    mr.material = m;
    return n;
}

const EXIT_SIGN_W = 0.9;
const EXIT_SIGN_H = 0.32;
