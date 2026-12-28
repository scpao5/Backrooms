/**
 * Level 0 的出口：
 *  门上有 "EXIT" 字样 + 皮克托先生（安全出口奔跑小人）
 *  打开门 → 门后是一个很深的坑 → 跳进去 = 过关
 */
import { Node, MeshRenderer, utils, Material, Color, Texture2D, ImageAsset, Layers, UITransform } from 'cc';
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

        // EXIT 牌（canvas 贴图）
        const exitSign = makeCanvasPlane(EXIT_SIGN_W, EXIT_SIGN_H, drawExitSign);
        exitSign.setParent(this.node);
        exitSign.setPosition(0, 2.55, 0.075);

        // 皮克托先生（安全出口小人）
        const picto = makeCanvasPlane(0.55, 0.9, drawPicto);
        picto.setParent(this.node);
        picto.setPosition(0, 1.45, 0.075);

        // 门后深坑：一个向下延伸的盒子（暗色）
        const pit = makeBox(1.2, 6.0, 1.2, [0.02, 0.02, 0.02, 1]);
        pit.setParent(this.node);
        pit.setPosition(0, -3.05, 0.7);
    }

    /** 玩家掉进坑里 = 过关 */
    fell = false;
    private openedAt = -1;

    /** 玩家走到门前 / 打开门 */
    open(): void { this.opened = true; }

    /** 每帧：靠近门 → 打开；走进坑 → 过关 */
    update(dt: number, player: { x: number; z: number }): void {
        const dx = player.x - this.x;
        const dz = player.z - this.z;
        const d = Math.hypot(dx, dz);

        if (!this.opened && d < 2.2) this.open();

        // 坑口在门的后方 0.7m（本地 +z）
        if (this.opened) {
            const pitX = this.x + Math.sin(0) * 0 + 0;  // 坑在本地 +z 方向
            const px = this.x, pz = this.z + 0.7;
            if (Math.hypot(player.x - px, player.z - pz) < 0.55) {
                this.fell = true;
            }
        }
    }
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

/** 用 canvas 画东西 → 生成一个贴图平面节点 */
function makeCanvasPlane(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, W: number, H: number) => void): Node {
    const CW = 512, CH = Math.round(CW * h / w);
    const cv = document.createElement('canvas');
    cv.width = CW; cv.height = CH;
    const ctx = cv.getContext('2d');
    draw(ctx, CW, CH);

    const img = new ImageAsset(cv as any);
    const tex = new Texture2D();
    tex.image = img;

    const hw = w / 2, hh = h / 2;
    const positions = [-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0];
    const indices = [0, 1, 2, 0, 2, 3];
    const uvs = [0, 0, 1, 0, 1, 1, 0, 1];
    const mesh = utils.MeshUtils.createMesh({ positions, indices, uvs });

    const n = new Node('CanvasPlane');
    const mr = n.addComponent(MeshRenderer);
    mr.mesh = mesh;

    const m = new Material();
    m.initialize({ effectName: 'builtin-unlit', defines: { USE_TEXTURE: true } });
    m.setProperty('mainTexture', tex);
    mr.material = m;
    return n;
}

/** 画 EXIT 牌：红底白字 */
function drawExitSign(ctx: CanvasRenderingContext2D, W: number, H: number): void {
    ctx.fillStyle = '#c81e1e';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, W - 12, H - 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold ' + Math.floor(H * 0.62) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', W / 2, H / 2 + H * 0.02);
}

/** 画皮克托先生：绿色奔跑小人（安全出口 pictogram） */
function drawPicto(ctx: CanvasRenderingContext2D, W: number, H: number): void {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#1e8f2e';
    ctx.fillStyle = '#1e8f2e';
    ctx.lineWidth = Math.max(6, W * 0.045);
    ctx.lineCap = 'round';

    const cx = W * 0.5, top = H * 0.14;
    // 头
    ctx.beginPath();
    ctx.arc(cx + W * 0.02, top + H * 0.03, W * 0.075, 0, Math.PI * 2);
    ctx.fill();
    // 躯干（前倾）
    ctx.beginPath();
    ctx.moveTo(cx + W * 0.02, top + H * 0.09);
    ctx.lineTo(cx - W * 0.05, top + H * 0.40);
    ctx.stroke();
    // 手臂（一前一后）
    ctx.beginPath();
    ctx.moveTo(cx, top + H * 0.16); ctx.lineTo(cx + W * 0.20, top + H * 0.27);
    ctx.moveTo(cx, top + H * 0.16); ctx.lineTo(cx - W * 0.20, top + H * 0.26);
    ctx.stroke();
    // 双腿（跑动跨步）
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.05, top + H * 0.40); ctx.lineTo(cx + W * 0.16, top + H * 0.58);
    ctx.lineTo(cx + W * 0.20, top + H * 0.80);
    ctx.moveTo(cx - W * 0.05, top + H * 0.40); ctx.lineTo(cx - W * 0.20, top + H * 0.60);
    ctx.lineTo(cx - W * 0.16, top + H * 0.82);
    ctx.stroke();
}

const EXIT_SIGN_W = 0.9;
const EXIT_SIGN_H = 0.32;
