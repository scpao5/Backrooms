/**
 * 主控：建世界、玩家、实体、纸条、出口门；每帧调度。
 * 挂在场景里一个空节点上（Bootstrap 场景）。
 */
import { _decorator, Component, Node, Camera, Color, director, input, Input,
         EventMouse, EventTouch, EventKeyboard, KeyCode } from 'cc';
import { Maze } from './Maze';
import { World } from './World';
import { Player, resolveCircle } from './Player';
import { Entity } from './Entity';
import { ExitDoor } from './ExitDoor';
import { N, CELL, ENEMY_COUNT, wrap, wrapDelta } from './Config';
import { view } from 'cc';
import { loadGltfModel, GltfModel } from './GltfModel';

const { ccclass } = _decorator;

@ccclass('Game')
export class Game extends Component {
    maze!: Maze;
    world!: World;
    player!: Player;
    entities: Entity[] = [];
    door!: ExitDoor;
    notesFound = 0;
    started = false;
    dead = false;
    won = false;
    private mouseDown = false;
    private playerModel: GltfModel | null = null;

    // 触屏摇杆
    private stickTouchId = -1;
    private stickOrigin = { x: 0, y: 0 };
    private lookTouchId = -1;
    private lastLook = { x: 0, y: 0 };
    private viewBtnRect = { x0: 0, y0: 0, x1: 0, y1: 0 };

    start(): void {
        // 随机种子
        const seed = (Date.now() & 0x7fffffff) as number;
        this.maze = new Maze(seed);
        this.maze.build();

        this.world = new World();
        this.node.addChild(this.world.root);
        this.world.build(this.maze);
        this.world.buildArrows(this.maze);

        // 玩家
        const s = this.maze.spawn;
        this.player = new Player(this.maze);
        this.player.x = (s.x + 0.5) * CELL;
        this.player.z = (s.y + 0.5) * CELL;
        this.node.addChild(this.player.node);
        this.player.bindInput();

        // 实体
        const comp = this.maze.largestComponent();
        for (let i = 0; i < ENEMY_COUNT; i++) {
            for (let t = 0; t < 200; t++) {
                const c = comp[Math.floor(Math.random() * comp.length)];
                const cx = c % N, cy = (c / N) | 0;
                const dx = wrapDelta(cx - s.x), dy = wrapDelta(cy - s.y);
                if (Math.hypot(dx, dy) < 10) continue;
                const e = new Entity(this.maze, (cx + 0.5) * CELL, (cy + 0.5) * CELL);
                this.node.addChild(e.node);
                this.entities.push(e);
                break;
            }
        }

        // 出口门
        const ex = this.maze.exit;
        this.door = new ExitDoor((ex.x + 0.5) * CELL, (ex.y + 0.5) * CELL);
        this.node.addChild(this.door.node);

        // 鼠标视角
        input.on(Input.EventType.MOUSE_MOVE, this.onMouseMove, this);
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);

        // 视角切换按钮的屏幕区域（右上角）
        const vs = view.getVisibleSize();
        this.viewBtnRect = { x0: vs.width - 190, y0: vs.height - 120, x1: vs.width - 20, y1: vs.height - 20 };

        this.started = true;

        // 玩家模型（防护服，带动画）
        this.loadPlayerModel();
    }

    private loadPlayerModel(): void {
        // 构建后 resources 里的模型路径
        const base = location.origin + location.pathname.replace(/[^/]*$/, '');
        const url = base + 'assets/resources/models/hazmat.gltf';
        loadGltfModel(url, this.player.node)
            .then(m => { this.playerModel = m; })
            .catch(e => console.warn('[Gltf] load fail', e));
    }

    private onMouseMove(e: EventMouse): void {
        if (!this.started) return;
        if (typeof document !== 'undefined' && document.pointerLockElement) {
            this.player.addLook(e.getDeltaX(), e.getDeltaY());
        }
    }

    /** 是否在视角切换按钮区域内 */
    private inViewBtn(x: number, y: number): boolean {
        const r = this.viewBtnRect;
        return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
    }

    private onTouchStart(e: EventTouch): void {
        if (!this.started) return;
        const p = e.getLocation();
        if (this.inViewBtn(p.x, p.y)) {
            this.player.cycleView();
            return;
        }
        const vs = view.getVisibleSize();
        // 左半屏 = 摇杆，右半屏 = 转视角
        if (p.x < vs.width * 0.5) {
            this.stickTouchId = e.getID();
            this.stickOrigin = { x: p.x, y: p.y };
        } else {
            this.lookTouchId = e.getID();
            this.lastLook = { x: p.x, y: p.y };
        }
    }

    private onTouchMove(e: EventTouch): void {
        if (!this.started) return;
        const id = e.getID();
        const p = e.getLocation();
        if (id === this.stickTouchId) {
            const R = 120;   // 摇杆半径（屏幕像素）
            let dx = (p.x - this.stickOrigin.x) / R;
            let dy = (p.y - this.stickOrigin.y) / R;
            const len = Math.hypot(dx, dy);
            if (len > 1) { dx /= len; dy /= len; }
            this.player.stickX = dx;
            this.player.stickY = dy;
        } else if (id === this.lookTouchId) {
            const dx = p.x - this.lastLook.x;
            const dy = p.y - this.lastLook.y;
            this.lastLook = { x: p.x, y: p.y };
            this.player.addLook(dx * 1.5, -dy * 1.5);
        }
    }

    private onTouchEnd(e: EventTouch): void {
        const id = e.getID();
        if (id === this.stickTouchId) {
            this.stickTouchId = -1;
            this.player.stickX = 0; this.player.stickY = 0;
        }
        if (id === this.lookTouchId) this.lookTouchId = -1;
    }

    update(dt: number): void {
        if (!this.started || this.dead || this.won) return;

        this.player.update(dt, this.maze);

        // 第一人称看不到自己的模型；
        if (this.playerModel && this.playerModel.node) {
            this.playerModel.node.active = this.player.viewMode !== 0;
        }

        // 出口门：走近 → 打开；掉进坑 → 过关
        this.door.update(dt, this.player);
        if (this.door.fell) { this.won = true; return; }

        for (const en of this.entities) {
            en.update(dt, this.maze, this.player);
            if (en.eaten) { this.dead = true; this.player.die(); return; }
        }
    }

    /** 玩家是否已经踩到某个格子 */
    playerCell(): { x: number; y: number } {
        return { x: wrap(Math.floor(this.player.x / CELL)), y: wrap(Math.floor(this.player.z / CELL)) };
    }
}
