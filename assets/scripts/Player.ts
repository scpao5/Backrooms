/**
 * 第一人称玩家
 * - 用「逻辑坐标 (px, pz)」+ 环形取模 来定位，相机 Node 跟随
 * - 不依赖物理引擎（自己做圆-矩形碰撞），稳定可控
 */
import { Node, Camera, Color, input, Input, EventKeyboard, KeyCode } from 'cc';
import { Maze } from './Maze';
import { N, CELL, EYE_H, WALK_SPEED, SPRINT_SPEED, CROUCH_SPEED,
         PLAYER_R, STAMINA_MAX, STAMINA_DRAIN, STAMINA_REGEN } from './Config';

export class Player {
    node: Node;           // 玩家根（有相机子节点）
    cam: Camera;

    x = 0; z = 0;         // 逻辑坐标（环形，取模前的世界坐标）
    yaw = 0; pitch = 0;

    /** 视角模式: 0=第一人称, 1=越肩, 2=第三人称 */
    viewMode = 0;
    /** 触屏摇杆输入（-1..1） */
    stickX = 0; stickY = 0;

    stamina = STAMINA_MAX;
    crouching = false;
    sprinting = false;
    dead = false;

    private keys = { fwd: false, back: false, left: false, right: false,
                     sprint: false, crouch: false };
    private bobT = 0;
    private bobY = 0;
    private velX = 0; private velZ = 0;
    private yawTarget = 0; private pitchTarget = 0;

    constructor(maze: Maze) {
        this.node = new Node('Player');
        const camNode = new Node('PlayerCamera');
        camNode.setParent(this.node);
        camNode.setPosition(0, EYE_H, 0);
        this.cam = camNode.addComponent(Camera);
        this.cam.fov = 72;
        this.cam.near = 0.05;
        this.cam.far = 80;
        this.cam.clearFlags = Camera.ClearFlag.SOLID_COLOR;
        this.cam.clearColor = new Color(156, 138, 55, 255);
    }

    bindInput(): void {
        input.on(Input.EventType.KEY_DOWN, this.onKey, this);
        input.on(Input.EventType.KEY_UP, this.onKey, this);
    }
    unbindInput(): void {
        input.off(Input.EventType.KEY_DOWN, this.onKey, this);
        input.off(Input.EventType.KEY_UP, this.onKey, this);
    }

    private onKey(e: EventKeyboard): void {
        const down = e.type === Input.EventType.KEY_DOWN;
        switch (e.keyCode) {
            case KeyCode.KEY_W: case KeyCode.ARROW_UP: this.keys.fwd = down; break;
            case KeyCode.KEY_S: case KeyCode.ARROW_DOWN: this.keys.back = down; break;
            case KeyCode.KEY_A: case KeyCode.ARROW_LEFT: this.keys.left = down; break;
            case KeyCode.KEY_D: case KeyCode.ARROW_RIGHT: this.keys.right = down; break;
            case KeyCode.SHIFT_LEFT: case KeyCode.SHIFT_RIGHT: this.keys.sprint = down; break;
            case KeyCode.CTRL_LEFT: case KeyCode.KEY_C: this.keys.crouch = down; break;
        }
    }

    /** 鼠标视角（由 Game 调用） */
    addLook(dx: number, dy: number): void {
        this.yaw -= dx * 0.0022;
        this.pitch -= dy * 0.0022;
        this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
    }

    /** 每帧更新：先把逻辑坐标推进 + 碰撞 */
    update(dt: number, maze: Maze): void {
        if (this.dead) return;

        const f = this.keys;
        // 相机前向 = (sin(yaw)... ) —— 与 Cocos 相机朝 -Z 约定一致
        const fwdX = -Math.sin(this.yaw), fwdZ = -Math.cos(this.yaw);
        const rightX = Math.cos(this.yaw), rightZ = -Math.sin(this.yaw);

        let mx = 0, mz = 0;
        if (Math.abs(this.stickX) > 0.05 || Math.abs(this.stickY) > 0.05) {
            mx = fwdX * this.stickY + rightX * this.stickX;
            mz = fwdZ * this.stickY + rightZ * this.stickX;
        }
        if (f.fwd) { mx += fwdX; mz += fwdZ; }
        if (f.back) { mx -= fwdX; mz -= fwdZ; }
        if (f.right) { mx += rightX; mz += rightZ; }
        if (f.left) { mx -= rightX; mz -= rightZ; }
        const len = Math.hypot(mx, mz);
        if (len > 0) { mx /= len; mz /= len; }

        this.crouching = f.crouch;
        const wantSprint = f.sprint && !this.crouching && len > 0 && this.stamina > 0.5;
        this.sprinting = wantSprint;
        if (wantSprint) this.stamina = Math.max(0, this.stamina - STAMINA_DRAIN * dt);
        else this.stamina = Math.min(STAMINA_MAX, this.stamina + STAMINA_REGEN * dt);

        let speed = this.crouching ? CROUCH_SPEED
                  : (this.sprinting ? SPRINT_SPEED : WALK_SPEED);

        // 平滑速度
        const tvx = mx * speed, tvz = mz * speed;
        const k = 1 - Math.exp(-11 * dt);
        this.velX += (tvx - this.velX) * k;
        this.velZ += (tvz - this.velZ) * k;

        // 移动 + 碰撞
        let nx = this.x + this.velX * dt;
        let nz = this.z + this.velZ * dt;
        ({ x: nx, z: nz } = resolveCircle(maze, nx, nz, PLAYER_R));
        this.x = ((nx % (N * CELL)) + N * CELL) % (N * CELL);
        this.z = ((nz % (N * CELL)) + N * CELL) % (N * CELL);

        // 头部晃动
        const moving = Math.hypot(this.velX, this.velZ) > 0.4;
        if (moving) {
            this.bobT += dt * (this.sprinting ? 11.5 : 8.4);
            this.bobY = Math.sin(this.bobT) * 0.03;
        } else {
            this.bobY *= 0.9;
        }

        // 同步到引擎节点
        this.node.setPosition(this.x, 0, this.z);
        this.node.setRotationFromEuler(0, this.yaw * 180 / Math.PI, 0);
        const camNode = this.node.children[0];
        const crouchDrop = this.crouching ? 0.55 : 0;
        if (this.viewMode === 0) {
            camNode.setPosition(0, EYE_H - crouchDrop + this.bobY, 0);
            camNode.setRotationFromEuler(this.pitch * 180 / Math.PI, 0, 0);
        } else if (this.viewMode === 1) {
            // 越肩：玩家右肩后方
            camNode.setPosition(0.42, EYE_H - crouchDrop + 0.06 + this.bobY, 2.1);
            camNode.setRotationFromEuler((this.pitch - 0.06) * 180 / Math.PI, 0, 0);
        } else {
            // 第三人称：身后更远、更高
            camNode.setPosition(0, EYE_H + 0.55 - crouchDrop + this.bobY, 3.4);
            camNode.setRotationFromEuler((this.pitch - 0.18) * 180 / Math.PI, 0, 0);
        }

        // 视角自带阻尼（可选：这里直接设）
    }

    /** 循环切换视角 0→1→2→0 */
    cycleView(): number {
        this.viewMode = (this.viewMode + 1) % 3;
        return this.viewMode;
    }

    die(): void { this.dead = true; }
}

/** 圆 vs 迷宫 AABB（环形的世界坐标直接算，靠取模把局部坐标摆平） */
export function resolveCircle(maze: Maze, px: number, pz: number, r: number): { x: number; z: number } {
    const S = CELL, T = 0.22;
    // 先对齐到格坐标（取模）
    const wcx = Math.floor(px / S), wcz = Math.floor(pz / S);
    const cx = ((wcx % N) + N) % N, cy = ((wcz % N) + N) % N;
    // 在本格中心和 3x3 邻域里做碰撞
    let x = px, z = pz;
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            const gx = ((cx + dx) % N + N) % N;
            const gy = ((cy + dy) % N + N) % N;
            if (maze.grid[gy * N + gx] === 1) {
                // 整格是墙 —— 但环形需要把它按最近镜像摆
                const bx = gx * S + S / 2, bz = gy * S + S / 2;
                // 用环形最短位移把「格中心」贴到玩家附近
                let ox = bx, oz = bz;
                ox += Math.round((x - ox) / (N * S)) * N * S;
                oz += Math.round((z - oz) / (N * S)) * N * S;
                ({ x, z } = pushOutRect(x, z, ox - S / 2, oz - S / 2, ox + S / 2, oz + S / 2, r));
            } else {
                // 格内隔墙
                const cw = maze.cellWall[(gy * N + gx) * 2];
                const cwH = maze.cellWall[(gy * N + gx) * 2 + 1];
                let ox = gx * S + S / 2, oz = gy * S + S / 2;
                ox += Math.round((x - ox) / (N * S)) * N * S;
                oz += Math.round((z - oz) / (N * S)) * N * S;
                if (cw === 1) {
                    // 竖墙：在格的右边缘
                    ({ x, z } = pushOutRect(x, z, ox + S / 2 - T / 2, oz - S / 2, ox + S / 2 + T / 2, oz + S / 2, r));
                }
                if (cwH === 1) {
                    // 横墙：在格的下边缘
                    ({ x, z } = pushOutRect(x, z, ox - S / 2, oz + S / 2 - T / 2, ox + S / 2, oz + S / 2 + T / 2, r));
                }
            }
        }
    }
    return { x, z };
}

function pushOutRect(px: number, pz: number, minx: number, minz: number, maxx: number, maxz: number, r: number) {
    const cx = Math.max(minx, Math.min(px, maxx));
    const cz = Math.max(minz, Math.min(pz, maxz));
    const dx = px - cx, dz = pz - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return { x: px, z: pz };
    if (d2 > 1e-9) {
        const d = Math.sqrt(d2);
        const push = (r - d) / d;
        return { x: px + dx * push, z: pz + dz * push };
    }
    // 圆心在盒内：往最近面推
    const toL = px - minx, toR = maxx - px, toU = pz - minz, toD = maxz - pz;
    const m = Math.min(toL, toR, toU, toD);
    if (m === toL) return { x: px - toL - r, z: pz };
    if (m === toR) return { x: px + toR + r, z: pz };
    if (m === toU) return { x: px, z: pz - toU - r };
    return { x: px, z: pz + toD + r };
}
