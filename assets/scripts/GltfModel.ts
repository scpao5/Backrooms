/**
 * 运行时 glb/gltf 加载（用 cocos-gltf 库）
 *
 *   const m = await loadGltfModel(url, parentNode);
 *   m.play('Walk');
 *
 * cocos-gltf: npm 'cocos-gltf'（已内联到 ./gltf/cocos-gltf.js）
 */
import { Node, animation, Animation, AnimationClip } from 'cc';
// @ts-ignore — 纯 JS 库，无类型
import { GLTFAsset } from './gltf/cocos-gltf';

export interface GltfModel {
    node: Node;
    clips: AnimationClip[];
    asset: any;
    /** 按名字/正则 实例化单个 gltf 节点（用于 building kit 的零件） */
    instantiateNode(name: string | RegExp): Promise<Node | null>;
    play(nameOrIndex: number | string): void;
    dispose(): void;
}

/**
 * 加载 gltf/glb 并挂到 parent 下
 * @param url gltf/glb 的 URL（http 或构建产物内路径）
 */
export async function loadGltfModel(url: string, parent?: Node): Promise<GltfModel> {
    const root = new Node('GltfModel');
    if (parent) parent.addChild(root);

    const asset: any = await (GLTFAsset as any).load(url);

    // 实例化 gltf.scene（节点树会添加到 root 下面）
    const nodes: Node[] | null = await asset.instantiateScene(root);

    // 取所有动画 clips
    const clips: AnimationClip[] = [];
    // gltf.animations 的个数：通过 loadAnimation 逐个试
    // 先取不到索引的话，就试 0..N-1
    for (let i = 0; i < 64; i++) {
        try {
            const clip: AnimationClip | null = await asset.loadAnimation(i);
            if (!clip) break;
            clips.push(clip);
        } catch (e) { break; }
    }

    // 建一个 Animation 组件挂在 root 上（用 defaultClip 表）
    let anim: Animation | null = null;
    if (clips.length) {
        anim = root.getComponent(Animation) || root.addComponent(Animation);
        anim.clips = clips;
    }

    return {
        node: root,
        clips,
        asset,
        instantiateNode: (name: string | RegExp) => asset.instantiateNode(name),
        play(nameOrIndex: number | string) {
            if (!anim || !clips.length) return;
            let clip: AnimationClip | undefined;
            if (typeof nameOrIndex === 'number') clip = clips[nameOrIndex];
            else clip = clips.find(c => c && c.name === nameOrIndex);
            if (!clip) return;
            const state = anim.getState(clip.name);
            if (state) { anim.play(clip.name); }
            else { anim.defaultClip = clip; anim.play(clip.name); }
        },
        dispose() {
            if (root && root.isValid) root.destroy();
        },
    };
}
