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
import { N, CELL, NOTES_TOTAL, ENEMY_COUNT, wrap, wrapDelta } from './Config';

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

    start(): void {
        // 随机种子
        const seed = (Date.now() & 0x7fffffff) as number;
        this.maze = new Maze(seed);
        this.maze.build();

        this.world = new World();
        this.node.addChild(this.world.root);
        this.world.build(this.maze);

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
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);

        this.started = true;
    }

    private onMouseMove(e: EventMouse): void {
        if (!this.started) return;
        if (typeof document !== 'undefined' && document.pointerLockElement) {
            this.player.addLook(e.getDeltaX(), e.getDeltaY());
        }
    }

    private onTouchMove(e: EventTouch): void {
        if (!this.started) return;
        const d = e.getDelta();
        this.player.addLook(d.x * 1.5, -d.y * 1.5);
    }

    update(dt: number): void {
        if (!this.started || this.dead || this.won) return;

        this.player.update(dt, this.maze);

        for (const en of this.entities) {
            en.update(dt, this.maze, this.player);
            if (en.eaten) { this.dead = true; this.player.die(); return; }
        }

        // 拾取纸条：走到格中心附近
        // （纸条的创建略，见 Notes.ts 或直接在此遍历）
    }

    /** 玩家是否已经踩到某个格子 */
    playerCell(): { x: number; y: number } {
        return { x: wrap(Math.floor(this.player.x / CELL)), y: wrap(Math.floor(this.player.z / CELL)) };
    }
}
