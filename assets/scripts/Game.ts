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
    private sceneModel: GltfModel | null = null;
    /** 当前关卡 */
    private level: number = 0;
    /** 关卡场景根节点 */
    private levelRoot: Node | null = null;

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

        // 场景：后室房间模型（backrooms_map.glb）
        this.enterLevel(0);

        // 玩家（房间中心）
        this.player = new Player(this.maze);
        this.player.x = 0;
        this.player.z = 0;
        this.node.addChild(this.player.node);
        this.player.bindInput();

        // 出口门：放在房间一侧
        this.door = new ExitDoor(0, 4.5);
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

        this.setupDOMUI();
        this.showStartScreen();

        // 玩家模型（防护服，带动画）
        this.loadPlayerModel();
    }

    /** 开始界面（DOM 全屏覆盖层） */
    private showStartScreen(): void {
        if (typeof document === 'undefined') { this.started = true; return; }

        const s = document.createElement('div');
        s.id = 'brStartScreen';
        s.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:20000;' +
            'background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
            'color:#fff;font-family:sans-serif;text-align:center;';
        s.innerHTML =
            '<div style="font-size:40px;font-weight:700;letter-spacing:6px;">BACKROOMS</div>' +
            '<div style="font-size:13px;color:#888;margin-top:14px;">摇杆移动 · 拖动屏幕转视角 · 右上角切视角</div>' +
            '<button id="brStartBtn" style="margin-top:30px;padding:12px 40px;font-size:16px;' +
              'border-radius:6px;border:1px solid #fff;background:#000;color:#fff;cursor:pointer;">开始</button>';
        document.body.appendChild(s);

        const btn = s.querySelector('#brStartBtn') as HTMLElement;
        const go = (ev: Event) => {
            ev.preventDefault();
            s.remove();
            this.started = true;
        };
        btn.addEventListener('click', go);
        btn.addEventListener('pointerdown', go);
    }

    /** DOM 覆盖层 UI：摇杆（左下）+ 视角按钮（右上） */
    private setupDOMUI(): void {
        if (typeof document === 'undefined') return;

        // 用户第一次点击屏幕 → 请求全屏并锁定横屏
        let orientRequested = false;
        const requestOrient = () => {
            if (orientRequested) return;
            orientRequested = true;
            const de = document.documentElement as any;
            try {
                if (de.requestFullscreen) {
                    de.requestFullscreen().then(() => {
                        try { (screen as any).orientation?.lock?.('landscape'); } catch (e) {}
                    }).catch(() => {
                        try { (screen as any).orientation?.lock?.('landscape'); } catch (e) {}
                    });
                } else {
                    try { (screen as any).orientation?.lock?.('landscape'); } catch (e) {}
                }
            } catch (e) {}
        };
        document.addEventListener('pointerdown', requestOrient, { once: true });

        const mk = (css: string) => { const d = document.createElement('div'); d.style.cssText = css; document.body.appendChild(d); return d; };

        // 摇杆底盘（容器）
        const base = mk('position:fixed;left:24px;bottom:24px;width:140px;height:140px;' +
            'border-radius:50%;box-sizing:border-box;' +
            'background:rgba(255,255,255,0.10);border:2px solid rgba(255,255,255,0.35);' +
            'z-index:9999;touch-action:none;');
        // 摇杆点（底盘子元素，绝对居中）
        const knob = document.createElement('div');
        knob.style.cssText = 'position:absolute;left:50%;top:50%;width:56px;height:56px;' +
            'border-radius:50%;background:rgba(255,255,255,0.55);' +
            'transform:translate(-50%,-50%);pointer-events:none;';
        base.appendChild(knob);

        let active = false;
        let cx = 0, cy = 0;
        const R = 62;                     // 摇杆可拖半径（140的一半-28）
        const el = base as HTMLElement;

        const start = (ev: PointerEvent) => {
            active = true;
            const r = el.getBoundingClientRect();
            cx = r.left + r.width / 2; cy = r.top + r.height / 2;
            el.setPointerCapture(ev.pointerId);
            ev.preventDefault();
        };
        const move = (ev: PointerEvent) => {
            if (!active) return;
            let dx = ev.clientX - cx, dy = ev.clientY - cy;
            const len = Math.hypot(dx, dy);
            if (len > R) { dx = dx / len * R; dy = dy / len * R; }
            knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
            this.player.stickX = dx / R;
            this.player.stickY = -dy / R;
            ev.preventDefault();
        };
        const end = () => {
            active = false;
            knob.style.transform = 'translate(-50%,-50%)';
            this.player.stickX = 0; this.player.stickY = 0;
        };
        el.addEventListener('pointerdown', start);
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);

        // 视角按钮
        const btn = mk('position:fixed;top:18px;right:18px;padding:10px 16px;border-radius:10px;' +
            'background:rgba(0,0,0,0.45);color:#fff;font-size:14px;z-index:9999;user-select:none;' +
            'border:1px solid rgba(255,255,255,0.4);');
        btn.textContent = '视角: 第一人称';
        const labels = ['第一人称', '越肩', '第三人称'];
        btn.addEventListener('pointerdown', (ev) => {
            ev.preventDefault();
            const v = this.player.cycleView();
            btn.textContent = '视角: ' + labels[v];
        });
    }

    /** 加载后室房间场景模型 */
    /** 切换关卡 */
    private enterLevel(id: number): void {
        this.level = id;
        console.log('[Level] enter', id);

        // 清掉旧场景
        if (this.levelRoot && this.levelRoot.isValid) { this.levelRoot.destroy(); }
        this.levelRoot = new Node('LevelRoot');
        this.node.addChild(this.levelRoot);
        this.sceneModel = null;

        if (id === 0) this.loadLevel0();
        else if (id === 37) this.loadLevel37();

        // 相机 far 要大（泳池房 140x180m）
        if (this.player && this.player.cam) {
            this.player.cam.far = id === 37 ? 400 : 120;
            this.player.cam.updateProjectionMatrix?.();
        }
    }

    /** Level 0：backrooms_another_level.glb（后室楼层场景） */
    private loadLevel0(): void {
        const base = location.origin + location.pathname.replace(/[^/]*$/, '');
        const url = base + 'assets/resources/models/backrooms_another_level.glb';
        loadGltfModel(url, undefined)
            .then(m => {
                this.sceneModel = m;
                if (this.levelRoot && m.node) { m.node.parent = this.levelRoot; }
                console.log('[Scene] level0 loaded');
            })
            .catch(e => console.warn('[Scene] load fail', e));
    }

    /** Level 37：泳池房（poolrooms_hires.glb） */
    private loadLevel37(): void {
        const base = location.origin + location.pathname.replace(/[^/]*$/, '');
        const url = base + 'assets/resources/models/poolrooms_hires.glb';
        loadGltfModel(url, undefined)
            .then(m => {
                this.sceneModel = m;
                if (this.levelRoot && m.node) {
                    m.node.parent = this.levelRoot;
                }
                console.log('[Scene] poolrooms loaded');
            })
            .catch(e => console.warn('[Scene37] load fail', e));
    }

    /** 用 building kit 的零件搭一个 10x10 房间 */
    private async buildKitRoom(kit: GltfModel): Promise<void> {
        const root = new Node('KitRoom');
        (this.levelRoot || this.node).addChild(root);

        // 做模板节点
        const mkTpl = async (name: string | RegExp): Promise<Node | null> => {
            try { return await kit.instantiateNode(name); } catch (e) { return null; }
        };
        const wallTpl = await mkTpl(/^wall 1$/);
        const floorTpl = await mkTpl(/floor plane/);
        const ceilTpl = await mkTpl(/^ceiling$/);
        const lightTpl = await mkTpl(/^Light$/);
        console.log('[Scene] templates', !!wallTpl, !!floorTpl, !!ceilTpl, !!lightTpl);
        if (!floorTpl || !wallTpl) return;

        // 本地复制（clone）并放置
        const place = (tpl: Node, x: number, y: number, z: number, rotX = 0, rotY = 0, rotZ = 0) => {
            const n = tpl.clone();
            n.setParent(root);
            n.setPosition(x, y, z);
            n.setRotationFromEuler(rotX, rotY, rotZ);
            return n;
        };

        const HALF = 5;       // 房间半边长 5m（10x10）
        const STEP = 2;       // 每个零件 2m 一格
        const WALL_H = 1.02;  // wall 1 的 y 中心是 0 -> 抬高 1.02 落地

        // 地板：5x5 块，绕 X 转 -90° 让法线朝上
        for (let i = 0; i < 5; i++) {
            for (let j = 0; j < 5; j++) {
                place(floorTpl, -HALF + 1 + i * STEP, 0, -HALF + 1 + j * STEP, -90, 0, 0);
            }
        }
        // 天花板：10x10 一块，绕 X 转 90°
        if (ceilTpl) place(ceilTpl, 0, 2.04, 0, 90, 0, 0);

        // 四面墙：每面 5 块 wall 1（长 2m）
        // 南墙 z = -HALF
        for (let i = 0; i < 5; i++) place(wallTpl, -HALF + 1 + i * STEP, WALL_H, -HALF, 0, 0, 0);
        // 北墙 z = +HALF
        for (let i = 0; i < 5; i++) place(wallTpl, -HALF + 1 + i * STEP, WALL_H, HALF, 0, 180, 0);
        // 西墙 x = -HALF
        for (let i = 0; i < 5; i++) place(wallTpl, -HALF, WALL_H, -HALF + 1 + i * STEP, 0, 90, 0);
        // 东墙 x = +HALF
        for (let i = 0; i < 5; i++) place(wallTpl, HALF, WALL_H, -HALF + 1 + i * STEP, 0, 270, 0);

        // 灯：天花板下 2 个
        if (lightTpl) {
            place(lightTpl, -2, 1.95, 0, 90, 0, 0);
            place(lightTpl, 2, 1.95, 0, 90, 0, 0);
        }

        console.log('[Scene] room built');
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
        // 摇杆/按钮 由 DOM UI 处理（在屏幕左侧 1/2 或右上角）
        if (this.inDomUI(p.x, p.y)) return;
        this.lookTouchId = e.getID();
        this.lastLook = { x: p.x, y: p.y };
    }

    /** 是否落在 DOM UI 区域（摇杆：左下；按钮：右上） */
    private inDomUI(x: number, y: number): boolean {
        const vs = view.getVisibleSize();
        if (x < vs.width * 0.45 && y < vs.height * 0.55) return true;   // 摇杆区（左下）
        if (x > vs.width * 0.75 && y > vs.height * 0.75) return true;     // 视角按钮（右上）
        return false;
    }

    private onTouchMove(e: EventTouch): void {
        if (!this.started) return;
        const id = e.getID();
        const p = e.getLocation();
        if (id === this.lookTouchId) {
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

        // Level 0：出口门 → 掉坑 → 进入 Level 37
        if (this.level === 0) {
            this.door.update(dt, this.player);
            if (this.door.fell) {
                this.door.fell = false;
                if (this.door.node) this.door.node.active = false;
                this.enterLevel(37);
                return;
            }
        }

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
