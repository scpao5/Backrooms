// @ts-nocheck
/* Version: 1.1.0-alpha.2 - January 8, 2025 14:37:18 */
import { ESamplerWrap, ESamplerFilter, EAccessorComponentType, EAccessorType, GLTF, GLTFContextCore, VERSION as VERSION$1 } from './lib-gltf';
import { assetManager, director, Mat4, Skeleton, js, AnimationClip, animation, MeshRenderer, RealCurve, Color, Texture2D, Vec3, gfx, sys, Mesh, Material, EffectAsset, Asset, Vec4, SpotLight, Light, PointLight, DirectionalLight, renderer, isValid, Node, SkinnedMeshRenderer, Camera } from 'cc';

/******************************************************************************
Copyright (c) Microsoft Corporation.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
***************************************************************************** */
/* global Reflect, Promise, SuppressedError, Symbol */


function __decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}

typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
};

const GLTFAssetCreatorType = 'alipay.gltf';

/** 解析器类型 */
var EParserType;
(function (EParserType) {
    /** 利用数据, 从零创造新产物的解析器视为 creator  */
    EParserType[EParserType["Creator"] = 1] = "Creator";
    /** 负责在( Creator 的 )产物上做必要增强 */
    EParserType[EParserType["PostExtension"] = 2] = "PostExtension";
})(EParserType || (EParserType = {}));
/**
 * 抽象解析器基类: data-creator, post-extension 共同基类
 */
class AbstractParser {
    type;
    targetField;
    constructor(
    /** 解析器类型  */
    type, 
    /** 处理哪个 glTF 字段  */
    targetField) {
        this.type = type;
        this.targetField = targetField;
    }
}

const __emptyOpts = Object.create(null);
class DataCreator extends AbstractParser {
    extensionName;
    constructor(inField, 
    /** optional: creator 对应的扩展名, 如果无表示是默认 creator */
    extensionName) {
        super(EParserType.Creator, inField);
        this.extensionName = extensionName;
    }
    get label() {
        const { targetField, extensionName } = this;
        if (extensionName)
            return `DataCreator:${targetField} ( ${extensionName} )`;
        return `DataCreator:${targetField}`;
    }
    exec(
    /** gltf 原始对象 */
    inElement, 
    /** 资源 owner */
    inAsset, 
    /** 原始 gltf context */
    inCtx, 
    /** asset options */
    inOpts) {
        return this.parse(inElement, inAsset, inCtx, inOpts);
    }
}
/**
 * 需要靠 `assetManager.factory.create(...)` 代理执行的 creator.
 * 仅适用于(部分) resource 解析. ( K extends IGLTFResourceKeys , not IGLTFParsableKeys )
 */
class FactoryProxyCreator extends DataCreator {
    _registered = false;
    get label() {
        const { targetField, extensionName } = this;
        if (extensionName)
            return `FactoryProxyCreator:${targetField} ( ${extensionName} )`;
        return `FactoryProxyCreator:${targetField}`;
    }
    exec(
    /** gltf 原始对象 */
    inElement, 
    /** 资源 owner */
    inAsset, 
    /** 原始 gltf context */
    inCtx, 
    /** asset options */
    inOpts) {
        if (!this._registered)
            this._registerIntoFactory();
        return new Promise((resolve, reject) => {
            const { targetField } = this;
            assetManager.factory.create(inAsset.makeAssetId(targetField, inElement.index), { element: inElement, asset: inAsset, ctx: inCtx, opts: inOpts }, this._getFactoryRegisterType(), __emptyOpts, (err, out) => {
                if (err)
                    return reject(err);
                return resolve(out);
            });
        });
    }
    _registerIntoFactory() {
        this._registered = true;
        assetManager.factory.register(this._getFactoryRegisterType(), (_id, { element, asset, ctx, opts }, _opts, onComplete) => {
            this.parse(element, asset, ctx, opts)
                .then((result) => onComplete(null, result))
                .catch((err) => onComplete(err));
        });
    }
    _getFactoryRegisterType() {
        const { targetField, extensionName } = this;
        if (extensionName)
            return `${GLTFAssetCreatorType}.${targetField}.${extensionName}`;
        return `${GLTFAssetCreatorType}.${targetField}`;
    }
}

const timeFormatter = new Intl.DateTimeFormat('zh-CN', {
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    fractionalSecondDigits: 3,
});
var ELogType;
(function (ELogType) {
    ELogType[ELogType["None"] = 0] = "None";
    ELogType[ELogType["Log"] = 1] = "Log";
    ELogType[ELogType["Warn"] = 2] = "Warn";
    ELogType[ELogType["Error"] = 4] = "Error";
})(ELogType || (ELogType = {}));
const __defaultTag = '_logger';
/**
 * debug logger
 * _logger().get()?.out('message...');
 */
class _logger {
    static _instances = new Map();
    static _logType = 0;
    _tag;
    _t0 = 0;
    constructor(inTag) {
        this._tag = inTag;
        this._log = this._log.bind(this);
        this._warn = this._warn.bind(this);
        this._error = this._error.bind(this);
        this._startRecord = this._startRecord.bind(this);
        this._record = this._record.bind(this);
    }
    static enable(inType = ELogType.Log | ELogType.Warn | ELogType.Error) {
        this._logType = inType;
    }
    static get(inTag) {
        if (!inTag)
            inTag = __defaultTag;
        const logger = this._instances.get(inTag);
        if (logger)
            return logger;
        const newLogger = new _logger(inTag);
        this._instances.set(inTag, newLogger);
        return newLogger;
    }
    static log(inTag) {
        return this.get(inTag).log();
    }
    static warn(inTag) {
        return this.get(inTag).warn();
    }
    static error(inTag) {
        return this.get(inTag).error();
    }
    static recorder(inTag) {
        return this.get(inTag).recorder();
    }
    log() {
        if (_logger._logType & ELogType.Log)
            return { out: this._log };
        return undefined;
    }
    warn() {
        if (_logger._logType & ELogType.Warn)
            return { out: this._warn };
        return undefined;
    }
    error() {
        if (_logger._logType & ELogType.Error)
            return { out: this._error };
        return undefined;
    }
    recorder() {
        if (_logger._logType & ELogType.Log)
            return { out: this._record, start: this._startRecord };
        return undefined;
    }
    _log(...inArgs) {
        console.log(this._head(), ...inArgs);
    }
    _warn(...inArgs) {
        console.warn(this._head(), ...inArgs);
    }
    _error(...inArgs) {
        console.error(this._head(), ...inArgs);
    }
    _startRecord(...inArgs) {
        this._t0 = Date.now();
        return this._record(...inArgs);
    }
    _record(...inArgs) {
        const d = Date.now() - this._t0;
        console.log(this._head(), `(${d}ms)`, ...inArgs);
    }
    _head() {
        const now = Date.now();
        return `[${director.getTotalFrames()}][${timeFormatter.format(now)}][${this._tag}]`;
    }
}

/** 指定 postExtension.run 的运行机制 */
var EPostExtensionStrategy;
(function (EPostExtensionStrategy) {
    EPostExtensionStrategy[EPostExtensionStrategy["MatchExtension"] = 0] = "MatchExtension";
    EPostExtensionStrategy[EPostExtensionStrategy["MatchSourceType"] = 1] = "MatchSourceType";
})(EPostExtensionStrategy || (EPostExtensionStrategy = {}));
/**
 * 类型为 PostExtension 的 AssetParser
 */
class PostExtension extends AbstractParser {
    extensionName;
    strategy;
    constructor(inField, 
    /** postExtension 对应的扩展名 */
    extensionName, 
    /** postExtension 运行策略: extensionName 匹配才运行 或 sourceKey 匹配就运行 */
    strategy) {
        super(EParserType.PostExtension, inField);
        this.extensionName = extensionName;
        this.strategy = strategy;
    }
    get label() {
        const { targetField, extensionName } = this;
        return `PostExtension:${targetField} ( ${extensionName} )`;
    }
}

const __defaultCreatorExtensionName = 'default';
class ParserManager {
    static _sharedInstance;
    /** get global instance */
    static get() {
        if (!this._sharedInstance)
            this._sharedInstance = new ParserManager();
        return this._sharedInstance;
    }
    _registeredCreators = {};
    _registeredPostExtensions = {};
    _registeredExtensions = new Set();
    hasRegisteredExtension(inExtension) {
        return this._registeredExtensions.has(inExtension);
    }
    registerCreator(inCreator) {
        const { targetField, extensionName } = inCreator;
        const { _registeredCreators, _registeredExtensions } = this;
        const map = _registeredCreators[targetField] || new Map();
        _registeredCreators[targetField] = map;
        const ext = extensionName || __defaultCreatorExtensionName;
        if (map.has(ext))
            _logger
                .warn('gltf-asset-core')
                ?.out(`replace asset creator ${targetField}.${ext}`);
        map.set(ext, inCreator);
        _registeredExtensions.add(ext);
        _logger.log('gltf-asset-core')?.out(`registered ${inCreator.label}`);
    }
    /** 注册 postExtension */
    registerPostExtension(inExtension) {
        const { _registeredPostExtensions, _registeredExtensions } = this;
        const { targetField, extensionName } = inExtension;
        const map = _registeredPostExtensions[targetField] || new Map();
        _registeredPostExtensions[targetField] = map;
        if (map.has(extensionName))
            _logger
                .warn('gltf-asset-core')
                ?.out(`replace postExtension ${targetField}.${extensionName}`);
        map.set(extensionName, inExtension);
        _registeredExtensions.add(extensionName);
        _logger.log('gltf-asset-core')?.out(`registered ${inExtension.label}`);
    }
    findCreator(inKey, inElement, inCtx) {
        const { _registeredCreators } = this;
        const registeredCreators = _registeredCreators[inKey];
        const { extensions } = inElement;
        if (extensions) {
            for (const key in extensions) {
                if (!inCtx.hasExtensionFlag(key))
                    continue;
                const parser = registeredCreators?.get(key);
                if (parser)
                    return parser;
            }
        }
        return registeredCreators?.get(__defaultCreatorExtensionName);
    }
    async runCreator(inKey, inElement, inAsset, inCtx, inOpts) {
        const creator = this.findCreator(inKey, inElement.value, inCtx);
        if (!creator)
            return Promise.reject(new Error(`asset creator not found for key "${inKey}"`));
        return creator.exec(inElement, inAsset, inCtx, inOpts);
    }
    /**
     * TODO:
     * 当前 postProcess 逻辑仅支持同步逻辑( 包括所有 postProcessor.parse(...) 必须立即结果 )
     * 后续改成支持异步!
     */
    runPostExtension(inKey, inElement, outParsed, inCtx) {
        const { _registeredPostExtensions } = this;
        const postExts = _registeredPostExtensions[inKey];
        const { extensions: inExtensions } = inElement.value;
        const flaggedExts = inCtx.extensionFlags;
        for (const key of flaggedExts.keys()) {
            const postExt = postExts?.get(key);
            if (!postExt)
                continue;
            if (postExt.strategy === EPostExtensionStrategy.MatchSourceType ||
                (inExtensions && key in inExtensions))
                postExt.parse(inElement, outParsed, inCtx);
        }
        return outParsed;
    }
}
/**
 * class decorator used to register gltf assetCreator
 */
function registerCreator(inSourceKey, inExtensionName) {
    return (inClass) => {
        ParserManager.get().registerCreator(new inClass(inSourceKey, inExtensionName));
    };
}
/**
 * class decorator used to register gltf postExtension
 */
function registerPostExtension(inSourceKey, inExtensionName, inStrategy = EPostExtensionStrategy.MatchExtension) {
    return (inClass) => {
        ParserManager.get().registerPostExtension(new inClass(inSourceKey, inExtensionName, inStrategy));
    };
}

let SkinParser = class SkinParser extends FactoryProxyCreator {
    async parse(inElement, inAsset, inCtx) {
        // gltfSkin.skeleton: 按 cocos 当前行为来, skeleton root 直接是最外层根. (这样也最方便)
        const { inverseBindMatrices, joints: gltfJoints, name } = inElement.value;
        const joints = gltfJoints.map((joint) => inCtx.nodePath(joint) || '');
        let bindPoses;
        if (inverseBindMatrices !== undefined) {
            const { data } = await inAsset.loadAsset('accessors', inverseBindMatrices);
            bindPoses = [];
            // 数据实测显示: cocos 的 bindPose 等于 gltf.ibm... (反的?)
            for (let i = 0, l = data.length / 16; i !== l; ++i) {
                bindPoses.push(Mat4.fromArray(new Mat4(), data, i * 16));
            }
        }
        else {
            bindPoses = joints.map(() => Mat4.identity(new Mat4()));
        }
        const out = new Skeleton(name);
        out.joints = joints;
        out.bindposes = bindPoses;
        return out;
    }
};
SkinParser = __decorate([
    registerCreator('skins')
], SkinParser);

const __ExoticAnimationConstructor = js.getClassByName('cc.animation.ExoticAnimation');
const __RealArrayTrackConstructor = js.getClassByName('cc.animation.RealArrayTrack');
const __RealChannelConstructor = js.getClassByName('cc.animation.Channel');
let AnimationParser = class AnimationParser extends FactoryProxyCreator {
    async parse(inElement, inAsset, inCtx) {
        const { name, channels, samplers } = inElement.value;
        const parsedData = {
            exoticAnimation: new __ExoticAnimationConstructor(),
            cachedNodeAnimations: new Map(),
            weightsTracks: [],
            duration: 0,
        };
        await Promise.all(channels.map((channel, i) => parseChannel(channel, i, samplers, inAsset, inCtx, parsedData)));
        // TODO: interpolation (in each channel), frameRate??
        const out = new AnimationClip(name);
        out._exoticAnimation = parsedData.exoticAnimation;
        for (const track of parsedData.weightsTracks)
            out.addTrack(track);
        out.enableTrsBlending = true; //???
        out.duration = parsedData.duration;
        out.wrapMode = AnimationClip.WrapMode.Loop;
        return out;
    }
};
AnimationParser = __decorate([
    registerCreator('animations')
], AnimationParser);
const parseChannel = async (inChannel, inIndex, inSamplers, inAsset, inCtx, outParsedData) => {
    const { sampler: gltfSampler, target: gltfTarget } = inChannel;
    const { node, path: gltfPath } = gltfTarget;
    if (node === undefined)
        throw new Error(`channel[${inIndex}].target has no node`);
    const targetPath = inCtx.nodePath(node);
    if (!targetPath)
        throw new Error(`no valid path found for channel[${inIndex}].target`);
    const sampler = inSamplers[gltfSampler];
    if (!sampler)
        throw new Error(`bad animation, no samplers[${gltfSampler}] found`);
    const { input, interpolation = 'LINEAR', output } = sampler;
    const [{ data: times }, { data: values }] = await Promise.all([
        inAsset.loadAsset('accessors', input),
        inAsset.loadAsset('accessors', output),
    ]);
    if (!(times instanceof Float32Array || times instanceof Float64Array) ||
        !(values instanceof Float32Array || values instanceof Float64Array))
        throw new Error(`bad data type for channel[${inIndex}]: input or output not float array...`);
    // duration
    const channelEndTime = times[times.length - 1] || 0;
    if (channelEndTime > outParsedData.duration)
        outParsedData.duration = channelEndTime;
    switch (gltfPath) {
        case 'rotation':
            getOrCreateNodeAnimation(targetPath, outParsedData.cachedNodeAnimations, outParsedData.exoticAnimation).createRotation(times, values);
            break;
        case 'scale':
            getOrCreateNodeAnimation(targetPath, outParsedData.cachedNodeAnimations, outParsedData.exoticAnimation).createScale(times, values);
            break;
        case 'translation':
            getOrCreateNodeAnimation(targetPath, outParsedData.cachedNodeAnimations, outParsedData.exoticAnimation).createPosition(times, values);
            break;
        case 'weights':
            const track = createWeightsTrack(targetPath, [...times], values);
            if (track)
                outParsedData.weightsTracks.push(track);
            break;
        default:
            _logger
                .warn('parser.ani')
                ?.out(`ignored invalid animation target path  "${gltfPath}"`);
            break;
    }
};
const getOrCreateNodeAnimation = (inTargetPath, inMap, inAni) => {
    const cache = inMap.get(inTargetPath);
    if (cache)
        return cache;
    const newCache = inAni.addNodeAnimation(inTargetPath);
    inMap.set(inTargetPath, newCache);
    return newCache;
};
const createWeightsTrack = (inTargetPath, inTimes, inValues) => {
    const nChannels = inTimes.length ? inValues.length / inTimes.length : 0;
    if (!nChannels)
        return undefined;
    // new track!
    const track = new __RealArrayTrackConstructor();
    const trackPath = new animation.TrackPath();
    trackPath.toHierarchy(inTargetPath);
    trackPath.toComponent(MeshRenderer);
    track.path = trackPath;
    track.proxy = new animation.MorphWeightsAllValueProxy();
    for (let i = 0, il = nChannels; i !== il; ++i) {
        const curve = new RealCurve();
        const chanelValues = [];
        for (let j = 0, jl = inTimes.length; j !== jl; ++j) {
            chanelValues.push(inValues[j * nChannels + i]);
        }
        curve.assignSorted(inTimes, chanelValues);
        const trackChannel = new __RealChannelConstructor(curve);
        track._channels[i] = trackChannel;
    }
    return track;
};

/**
 * 由外层直接提供"单buffer"的情况.
 * mesh indices 和 interleaving attributes 两种情况走这个 blob.
 */
class DirectBufferBlob {
    tag;
    _buffer;
    _byteOffset;
    _count;
    _stride;
    constructor(inBuffer, inByteOffset, inCount, inStride, inTag) {
        this._buffer = inBuffer;
        this._byteOffset = inByteOffset;
        this._count = inCount;
        this._stride = inStride;
        this.tag = inTag;
    }
    getCount() {
        return this._count;
    }
    getByteOffset() {
        return this._byteOffset;
    }
    getByteLength() {
        return this._stride * this._count;
    }
    getStride() {
        return this._stride;
    }
    getDirectBuffer() {
        return this._buffer;
    }
    write(inBuffer, inOffset) {
        const { _buffer, _byteOffset } = this;
        const myData = new Uint8Array(_buffer, _byteOffset, this.getByteLength());
        new Uint8Array(inBuffer).set(myData, inOffset);
    }
}

class BlobCombiner {
    _cachedBlobs = new Map();
    add(inBlob) {
        const { _cachedBlobs } = this;
        const cachedView = _cachedBlobs.get(inBlob);
        if (cachedView) {
            _logger.warn('blob-combiner')?.out('BlobCombiner.add duplicated...');
            return cachedView;
        }
        const view = {
            count: inBlob.getCount(),
            offset: inBlob.getByteOffset(),
            length: inBlob.getByteLength(),
            stride: inBlob.getStride(),
        };
        _cachedBlobs.set(inBlob, view);
        return view;
    }
    combine(inTag) {
        const uniqDirectBuffer = this._getUniqueDirectBuffer();
        if (uniqDirectBuffer)
            return new Uint8Array(uniqDirectBuffer);
        // 生成新buffer并返回
        const { _cachedBlobs } = this;
        let totalLen = 0;
        const dataToWrite = [];
        for (const [blob, view] of _cachedBlobs) {
            dataToWrite.push({ blob, offset: totalLen });
            // reset bufferView offset.
            view.offset = totalLen;
            totalLen += blob.getByteLength();
            // [IN QUESTION] 待研究: 是否有必要 padding?
            const remainder = totalLen % 4;
            if (remainder !== 0)
                totalLen += 4 - remainder;
        }
        // _logger
        //   .warn('blob-combiner')
        //   ?.out(
        //     `try directly use interleaving failed${
        //       inTag ? ` "${inTag}"` : ''
        //     }, will force copy buffers...`
        //   );
        const ab = new ArrayBuffer(totalLen);
        for (const { blob, offset } of dataToWrite) {
            blob.write(ab, offset);
        }
        return new Uint8Array(ab);
    }
    _getUniqueDirectBuffer() {
        const { _cachedBlobs } = this;
        let foundBuffer = undefined;
        for (const blob of _cachedBlobs.keys()) {
            const blobBuffer = blob.getDirectBuffer();
            if (blobBuffer === null)
                return undefined;
            if (foundBuffer === undefined)
                foundBuffer = blobBuffer;
            else if (foundBuffer !== blobBuffer)
                return undefined;
        }
        return foundBuffer;
    }
}

class Helper {
    /** gltf color (number[4]) to cocos Color */
    static n4ToColor(inArray) {
        return new Color(inArray[0] * 255, inArray[1] * 255, inArray[2] * 255, inArray.length > 3 ? inArray[3] * 255 : 255);
    }
    /** gltf alphaMode to cocos blendTarget */
    static alphaModeToBlendTarget(inAlphaMode) {
        const { BlendFactor } = gfx;
        switch (inAlphaMode) {
            case 'BLEND':
                return {
                    blend: true,
                    blendDst: BlendFactor.ONE_MINUS_SRC_ALPHA,
                    blendDstAlpha: BlendFactor.ONE_MINUS_SRC_ALPHA,
                    blendSrc: BlendFactor.SRC_ALPHA,
                };
            case 'MASK':
            //  TODO:MASK
            default:
                return {};
        }
    }
    /** gltf sampler wrap to cocos samplerWrap */
    static wrapToCocosWrap(inWrap) {
        switch (inWrap) {
            case ESamplerWrap.CLAMP_TO_EDGE:
                return Texture2D.WrapMode.CLAMP_TO_EDGE;
            case ESamplerWrap.MIRRORED_REPEAT:
                return Texture2D.WrapMode.MIRRORED_REPEAT;
            default:
                return Texture2D.WrapMode.REPEAT;
        }
    }
    /** gltf sampler filter to cocos samplerFilter */
    static filterToCocosFilter(inFilter) {
        switch (inFilter) {
            case ESamplerFilter.LINEAR:
            case ESamplerFilter.LINEAR_MIPMAP_LINEAR:
            case ESamplerFilter.LINEAR_MIPMAP_NEAREST:
                return Texture2D.Filter.LINEAR;
            case ESamplerFilter.NEAREST:
            case ESamplerFilter.NEAREST_MIPMAP_LINEAR:
            case ESamplerFilter.NEAREST_MIPMAP_NEAREST:
                return Texture2D.Filter.NEAREST;
        }
    }
    static areArraysEqual(inA, inB) {
        if (inA === inB)
            return true;
        if (inA.length !== inB.length)
            return false;
        for (let i = 0, l = inA.length; i !== l; ++i) {
            if (inA[i] !== inB[i])
                return false;
        }
        return true;
    }
    static mergeMinMax(inMethod, inValue, out) {
        let inX, inY, inZ;
        if (inValue instanceof Vec3) {
            inX = inValue.x;
            inY = inValue.y;
            inZ = inValue.z;
        }
        else {
            inX = inValue[0];
            inY = inValue[1];
            inZ = inValue[2];
        }
        const method = inMethod === 'min' ? Math.min : Math.max;
        if (!out)
            return new Vec3(inX, inY, inZ);
        else
            return out.set(method(out.x, inX), method(out.y, inY), method(out.z, inZ));
    }
    static strHash(inStr) {
        let hash = 0;
        const inLen = inStr.length;
        if (inLen === 0)
            return hash;
        for (let i = 0; i < inLen; i++) {
            const chr = inStr.charCodeAt(i);
            hash = (hash << 5) - hash + chr;
            hash |= 0; // Convert to 32bit integer
        }
        return hash;
    }
    static isABase64Url(inStr) {
        return /^data:(.+?);base64,/.test(inStr);
    }
    static dataUrlValue(inUrl) {
        const exec = /^data:(.+?);base64,/.exec(inUrl);
        if (!exec)
            return null;
        return inUrl.substring(exec[0].length);
    }
    static isHDR() {
        return !!director.root?.pipeline.pipelineSceneData.isHDR;
    }
}

/**
 * Packing multiple data into an interleaving blob (ArrayBuffer).
 * Used for making a primitive data when creating a Mesh as cocos required.
 */
class InterleavingDataBlob {
    tag;
    _cachedData = [];
    _count = 0;
    constructor(inTag) {
        this.tag = inTag;
    }
    getCount() {
        return this._count;
    }
    getStride() {
        const { _cachedData } = this;
        let stride = 0;
        for (const cache of _cachedData) {
            const { data, nComponents } = cache;
            stride += data.BYTES_PER_ELEMENT * nComponents;
        }
        return stride;
    }
    getByteOffset() {
        return 0;
    }
    getByteLength() {
        return this._count * this.getStride();
    }
    getDirectBuffer() {
        return null;
    }
    add(inData, inNComponents) {
        this._cachedData.push({ data: inData, nComponents: inNComponents });
        this._count = Math.max(this._count, inData.length / inNComponents);
    }
    write(inBuffer, inOffset) {
        const { _cachedData } = this;
        const targetView = new DataView(inBuffer, inOffset, this.getByteLength());
        const stride = this.getStride();
        const { isLittleEndian } = sys;
        let offset = 0;
        for (const { data, nComponents } of _cachedData) {
            const method = InterleavingDataBlob._getSettingMethod(data);
            const elementSize = data.BYTES_PER_ELEMENT * nComponents;
            for (let i = 0, l = this.getCount(); i !== l; ++i) {
                const start = i * stride + offset;
                for (let j = 0, jl = nComponents; j !== jl; ++j) {
                    targetView[method](start + data.BYTES_PER_ELEMENT * j, data[nComponents * i + j], isLittleEndian);
                }
            }
            offset += elementSize;
        }
    }
    static _getSettingMethod(inData) {
        switch (inData.constructor) {
            case Int8Array:
                return 'setInt8';
            case Uint8Array:
                return 'setUint8';
            case Int16Array:
                return 'setInt16';
            case Uint16Array:
                return 'setUint16';
            case Uint32Array:
                return 'setUint32';
            case Float32Array:
                return 'setFloat32';
            default:
                throw new Error(`setting method not found for: ${inData.constructor}`);
        }
    }
}

/**
 * 当前支持的 accessor 到 gfx.Format 格式映射.
 * 不完整, 后期通过测试补充.
 */
const __accessorToGFXFormatMap = new Map([
    // scalar float
    [`SCALAR_${EAccessorComponentType.FLOAT}`, gfx.Format.R32F],
    // texcoord...
    [`VEC2_${EAccessorComponentType.FLOAT}`, gfx.Format.RG32F],
    // position, normal...
    [`VEC3_${EAccessorComponentType.FLOAT}`, gfx.Format.RGB32F],
    // tangent, weights, color...
    [`VEC4_${EAccessorComponentType.FLOAT}`, gfx.Format.RGBA32F],
    // some color ?
    [`VEC4_${EAccessorComponentType.UNSIGNED_BYTE}`, gfx.Format.RGBA8UI],
    // joints...
    [`VEC4_${EAccessorComponentType.UNSIGNED_SHORT}`, gfx.Format.RGBA16UI],
    // test: KHR_mesh_quantization
    // [`VEC3_${EAccessorComponentType.BYTE}`, gfx.Format.RGB8I],
    // [`VEC3_${EAccessorComponentType.UNSIGNED_SHORT}`, gfx.Format.RGB8UI],
    // [`VEC3_${EAccessorComponentType.SHORT}`, gfx.Format.RGB8SN],
]);
/**
 * attribute naming conversion from gltf to cocos.
 */
const __gfxAttributeNameMap = new Map([
    ['POSITION', gfx.AttributeName.ATTR_POSITION],
    ['NORMAL', gfx.AttributeName.ATTR_NORMAL],
    ['TEXCOORD_0', gfx.AttributeName.ATTR_TEX_COORD],
    ['TEXCOORD_1', gfx.AttributeName.ATTR_TEX_COORD1],
    ['TEXCOORD_2', gfx.AttributeName.ATTR_TEX_COORD2],
    ['TEXCOORD_3', gfx.AttributeName.ATTR_TEX_COORD3],
    ['TEXCOORD_4', gfx.AttributeName.ATTR_TEX_COORD4],
    ['TEXCOORD_5', gfx.AttributeName.ATTR_TEX_COORD5],
    ['TEXCOORD_6', gfx.AttributeName.ATTR_TEX_COORD6],
    ['TEXCOORD_7', gfx.AttributeName.ATTR_TEX_COORD7],
    ['TEXCOORD_8', gfx.AttributeName.ATTR_TEX_COORD8],
    ['TANGENT', gfx.AttributeName.ATTR_TANGENT],
    ['JOINTS_0', gfx.AttributeName.ATTR_JOINTS],
    ['WEIGHTS_0', gfx.AttributeName.ATTR_WEIGHTS],
    ['COLOR', gfx.AttributeName.ATTR_COLOR],
    ['COLOR_0', gfx.AttributeName.ATTR_COLOR],
    ['COLOR_1', gfx.AttributeName.ATTR_COLOR1],
    ['COLOR_2', gfx.AttributeName.ATTR_COLOR2],
]);
const __exAttributeSorter = (a, b) => (a.accessor.byteOffset || 0) - (b.accessor.byteOffset || 0);
const __jointMapSorter = (a, b) => a - b;
class AttributeUtils {
    static hasVertexColor(inAttributes) {
        return inAttributes['COLOR_0'] !== undefined;
    }
    static hasNormal(inAttributes) {
        return inAttributes['NORMAL'] !== undefined;
    }
    static hasTangent(inAttributes) {
        return inAttributes['TANGENT'] !== undefined;
    }
    /**
     * gltf primitive.attributes to IExAttribute[].
     * Unsupported attributes are filtered out.
     */
    static expand(inAttributes, inCtx) {
        const out = [];
        for (const key in inAttributes) {
            const index = inAttributes[key];
            let accessor = inCtx.get('accessors', index);
            if (!accessor)
                throw new Error(`expandAttributes failed: accessor[${index}] for key "${key}" not found`);
            const { type, componentType, normalized } = accessor;
            const format = this.toGFXFormat(type, componentType);
            if (format === undefined) {
                _logger
                    .warn('ex-attr')
                    ?.out(`ignored unsupported accessor (attribute:"${key}") {..., type: ${type}, componentType: ${componentType}}: couldn't derive its gfx.Format: `, accessor);
                continue;
            }
            const gfxAttrName = __gfxAttributeNameMap.get(key);
            if (gfxAttrName === undefined)
                _logger
                    .warn('ex-attr')
                    ?.out(`attribute naming conversion failed for "${key}", will try use directly, but may lead to issues later :-(`);
            out.push({
                index,
                accessor,
                name: gfxAttrName,
                attribute: new gfx.Attribute(gfxAttrName || key, format, normalized),
            });
        }
        // sorting via accessor offset
        out.sort(__exAttributeSorter);
        return out;
    }
    static async forceNormalizeWeights(inExAttributes, inAsset) {
        for (const { name, accessor } of inExAttributes) {
            if (name === gfx.AttributeName.ATTR_WEIGHTS) {
                const { byteOffset: aByteOffset = 0, bufferView: aBufferView, count: aCount, type: aType, componentType: aComponentType, sparse, } = accessor;
                if (sparse)
                    _logger
                        .error()
                        ?.out('TODO: forceNormalizeWeights on sparse accessor!');
                if (aBufferView === undefined ||
                    aComponentType !== EAccessorComponentType.FLOAT ||
                    aType !== EAccessorType.VEC4)
                    continue;
                const dataType = GLTF.getComponentTypedArray(aComponentType);
                const dataTypeSize = dataType.BYTES_PER_ELEMENT;
                const nComponents = GLTF.getNumComponents(aType);
                const elementSize = dataTypeSize * nComponents;
                const { data, byteStride = elementSize } = await inAsset.loadAsset('bufferViews', aBufferView);
                const dataView = new DataView(data.buffer, data.byteOffset, data.byteLength);
                const littleEndian = sys.isLittleEndian;
                for (let i = 0, l = aCount; i !== l; ++i) {
                    const offset = aByteOffset + byteStride * i;
                    const a = dataView.getFloat32(offset, littleEndian);
                    const b = dataView.getFloat32(offset + dataTypeSize, littleEndian);
                    const c = dataView.getFloat32(offset + dataTypeSize * 2, littleEndian);
                    const d = dataView.getFloat32(offset + dataTypeSize * 3, littleEndian);
                    const sum = a + b + c + d;
                    if (sum < 0.999999)
                        continue;
                    dataView.setFloat32(offset, a / sum, littleEndian);
                    dataView.setFloat32(offset + dataTypeSize, b / sum, littleEndian);
                    dataView.setFloat32(offset + dataTypeSize * 2, c / sum, littleEndian);
                    dataView.setFloat32(offset + dataTypeSize * 3, d / sum, littleEndian);
                }
            }
        }
    }
    static async createAttributesBlob(inExAttributes, inAsset, inTryUseInterleavingDirectly) {
        const interleaveResult = inTryUseInterleavingDirectly
            ? await AttributeUtils._tryCreateDirectInterleavingBlob(inExAttributes, inAsset)
            : undefined;
        if (interleaveResult)
            return interleaveResult;
        return AttributeUtils._attributesToInterleavingDataBlob(inExAttributes, inAsset);
    }
    static async createJointMap(inExAttributes, inAsset) {
        for (const { index, name } of inExAttributes) {
            if (name !== gfx.AttributeName.ATTR_JOINTS)
                continue;
            const { data } = await inAsset.loadAsset('accessors', index);
            const uniqSet = new Set();
            for (const value of data)
                uniqSet.add(value);
            return [...uniqSet].sort(__jointMapSorter);
        }
        return undefined;
    }
    /**
     * 检查 attributes 是否是天然 interleaving 排列的, 如果是: 直接返回 DirectBufferBlob, 否则返回 undefined.
     * 条件:
     * 1. 所有 accessors 指向同一 bufferView
     * 2. 计算出的 stride 与实际匹配
     * 3. 没有 sparse accessors
     */
    static async _tryCreateDirectInterleavingBlob(inExAttributes, inAsset) {
        let bufferInfo = null;
        for (const { accessor: { bufferView: aBufferView, count: aCount, type: aType, componentType: aComponentType, sparse, byteOffset: aByteOffset = 0, }, } of inExAttributes) {
            // 如果是 sparse accessor, 视为非 interleaving.
            if (sparse)
                return undefined;
            if (!bufferInfo) {
                bufferInfo = {
                    count: aCount,
                    bufferView: aBufferView,
                    aOffset: aByteOffset,
                    stride: GLTF.getAccessorElementSize(aType, aComponentType),
                };
                continue;
            }
            if (aCount !== bufferInfo.count ||
                aBufferView !== bufferInfo.bufferView ||
                aByteOffset - bufferInfo.aOffset !== bufferInfo.stride)
                return undefined;
            bufferInfo.stride += GLTF.getAccessorElementSize(aType, aComponentType);
        }
        if (!bufferInfo)
            return undefined;
        const { bufferView: bBufferView, stride: bStride, aOffset, count, } = bufferInfo;
        if (bBufferView === undefined)
            return undefined;
        const { data: vData, byteStride: vStride } = await inAsset.loadAsset('bufferViews', bBufferView);
        if (bStride !== vStride)
            return undefined;
        return new DirectBufferBlob(vData.buffer, vData.byteOffset + aOffset, count, bStride);
    }
    static async _attributesToInterleavingDataBlob(inAttributes, inAsset) {
        const blob = new InterleavingDataBlob();
        const parsedAccessors = await Promise.all(inAttributes.map(({ index }) => inAsset.loadAsset('accessors', index)));
        inAttributes.forEach(({ accessor: { type } }, i) => {
            const { data } = parsedAccessors[i];
            blob.add(data, GLTF.getNumComponents(type));
        });
        return blob;
    }
    static toGFXFormat = (inAccessorType, inComponentType) => {
        return __accessorToGFXFormatMap.get(`${inAccessorType}_${inComponentType}`);
    };
    static getMinMaxPositions(inAttributes) {
        let minPosition = undefined;
        let maxPosition = undefined;
        for (const exAttribute of inAttributes) {
            const { attribute: { name }, accessor: { min, max }, } = exAttribute;
            if (name !== 'a_position')
                continue;
            if (min)
                minPosition = Helper.mergeMinMax('min', min, minPosition);
            if (max)
                maxPosition = Helper.mergeMinMax('max', max, maxPosition);
        }
        return { minPosition, maxPosition };
    }
}

/** gltf primitive mode to cocos PrimitiveMode */
const __enginePrimitiveModeMap = new Map([
    [0, gfx.PrimitiveMode.POINT_LIST],
    [1, gfx.PrimitiveMode.LINE_LIST],
    [2, gfx.PrimitiveMode.LINE_LOOP],
    [3, gfx.PrimitiveMode.LINE_STRIP],
    [4, gfx.PrimitiveMode.TRIANGLE_LIST],
    [5, gfx.PrimitiveMode.TRIANGLE_STRIP],
    [6, gfx.PrimitiveMode.TRIANGLE_FAN],
]);
let MeshParser = class MeshParser extends FactoryProxyCreator {
    async parse(inElement, inAsset, inCtx, inOpts) {
        const combiner = new BlobCombiner();
        const vertexBundles = [];
        const primitives = [];
        const jointMaps = [];
        let minPosition = undefined;
        let maxPosition = undefined;
        const { primitives: gltfPrimitives, name, weights, extras, } = inElement.value;
        const parsedPrimitives = await Promise.all(gltfPrimitives.map((gltfPrimitive) => parsePrimitive(gltfPrimitive, inAsset, inCtx, inOpts)));
        parsedPrimitives.forEach((primitiveData) => {
            const { attributeData, indicesData, primitiveMode } = primitiveData;
            const { minPosition: aMinPosition, maxPosition: aMaxPosition, blob, attributes, jointMap, } = attributeData;
            // min / max
            if (aMinPosition)
                minPosition = Helper.mergeMinMax('min', aMinPosition, minPosition);
            if (aMaxPosition)
                maxPosition = Helper.mergeMinMax('max', aMaxPosition, maxPosition);
            // attributes buffer
            const attrView = combiner.add(blob);
            // new primitive (subMesh)
            const primitive = {
                primitiveMode,
                vertexBundelIndices: [vertexBundles.length],
            };
            // indices
            if (indicesData)
                primitive.indexView = combiner.add(indicesData);
            // jointMap
            if (jointMap)
                primitive.jointMapIndex = pushUniqueJointMap(jointMap, jointMaps);
            vertexBundles.push({ view: attrView, attributes });
            primitives.push(primitive);
        });
        let subMeshMorphs = [];
        // 不确定是否必要: 保险起见bs放最后.
        parsedPrimitives.forEach((primitiveData) => {
            const { targetsData } = primitiveData;
            if (!targetsData)
                return;
            const { targets: blobTargets, attributes } = targetsData;
            const targets = blobTargets.map(({ blobs }) => {
                return { displacements: blobs.map((blob) => combiner.add(blob)) };
            });
            subMeshMorphs.push({ attributes, targets });
        });
        const morph = subMeshMorphs.length
            ? {
                subMeshMorphs,
                weights: weights ? [...weights] : undefined,
                targetNames: extras?.targetNames || undefined,
            }
            : undefined;
        const mesh = new Mesh();
        if (name)
            mesh.name = name;
        mesh.reset({
            struct: {
                vertexBundles,
                primitives,
                minPosition,
                maxPosition,
                morph,
                jointMaps: jointMaps.length ? jointMaps : undefined,
            },
            data: combiner.combine(name),
        });
        // buffer 直通模式下,  给一个假 hash, 否则 cocos 默认算 hash 那个逻辑有问题 (共享 buffer 的 mesh hash 相同)
        if (!inOpts.forceCopyAttributeBuffers) {
            const { index } = inElement;
            const assetId = inAsset.makeAssetId(this.targetField, index);
            const hash = Helper.strHash(assetId);
            mesh._hash = hash;
        }
        return mesh;
    }
};
MeshParser = __decorate([
    registerCreator('meshes')
], MeshParser);
const parsePrimitive = async (inPrimitive, inAsset, inCtx, inOpts) => {
    const { attributes: primAttributes, indices: primIndices, targets: primTargets, mode = 4, } = inPrimitive;
    const primitiveMode = __enginePrimitiveModeMap.get(mode);
    if (primitiveMode === undefined)
        throw new Error(`unsupported primitive mode: ${mode}`);
    const [attributeData, indicesData, targetsData] = await Promise.all([
        // primitive attributes
        parseAttributes(primAttributes, inAsset, inCtx, inOpts),
        // indices
        primIndices !== undefined
            ? parseIndices(primIndices, inAsset, inCtx)
            : undefined,
        // targets
        primTargets !== undefined
            ? parseTargets(primTargets, inAsset, inCtx)
            : undefined,
    ]);
    return { attributeData, primitiveMode, targetsData, indicesData };
};
const parseAttributes = async (inAttributes, inAsset, inCtx, inOpts) => {
    const exAttributes = AttributeUtils.expand(inAttributes, inCtx);
    if (inOpts.forceNormalizeWeights) {
        await AttributeUtils.forceNormalizeWeights(exAttributes, inAsset);
    }
    // min/max position
    const { minPosition, maxPosition } = AttributeUtils.getMinMaxPositions(exAttributes);
    const attributes = exAttributes.map(({ attribute }) => attribute);
    const [blob, jointMap] = await Promise.all([
        // data to blob
        AttributeUtils.createAttributesBlob(exAttributes, inAsset, !inOpts.forceCopyAttributeBuffers),
        // jointMap
        inOpts.parseJointMaps
            ? AttributeUtils.createJointMap(exAttributes, inAsset)
            : undefined,
    ]);
    return { blob, attributes, minPosition, maxPosition, jointMap };
};
const parseIndices = async (inIndicesIndex, inAsset, inCtx) => {
    return accessorToBlob(inIndicesIndex, inAsset, inCtx);
};
const parseTargets = async (inTargets, inAsset, inCtx) => {
    const tasks = [];
    for (const inTarget of inTargets) {
        tasks.push(parseTarget(inTarget, inAsset, inCtx));
    }
    const result = await Promise.all(tasks);
    const attributes = result.length ? result[0].attributes : [];
    const targets = result.map(({ attributes: targetAttributes, blobs }) => {
        if (!Helper.areArraysEqual(attributes, targetAttributes))
            throw new Error(`bad targets: attributes not equal: [${attributes.join(',')}], [${targetAttributes.join(',')}]`);
        return { blobs };
    });
    return { attributes, targets };
};
const parseTarget = async (inTarget, inAsset, inCtx) => {
    const exAttributes = AttributeUtils.expand(inTarget, inCtx);
    const validates = [];
    for (const exAttribute of exAttributes) {
        const { name, attribute } = exAttribute;
        if (name === undefined) {
            _logger
                .warn('parser.mesh')
                ?.out(`ignored unsupported target attribute: ${attribute.name}`);
            continue;
        }
        validates.push({ ...exAttribute, name });
    }
    const attributes = [];
    const blobs = await Promise.all(validates.map(({ name, index }) => {
        attributes.push(name);
        return accessorToBlob(index, inAsset, inCtx, EAccessorType.SCALAR);
    }));
    return { attributes, blobs };
};
/**
 * Create a blob via a single accessor
 */
const accessorToBlob = async (inAccessorIndex, inAsset, inCtx, 
/** 当前 cocos bs target 类型必须是 scalar - -! */
inForceAccessorType, inTag) => {
    const accessor = inCtx.get('accessors', inAccessorIndex);
    if (!accessor)
        throw new Error(`accessorToBlob failed: accessors[${inAccessorIndex}] not found`);
    const { count: aCount, bufferView: aBufferView, byteOffset: aByteOffset = 0, sparse: aSparse, type: aType, componentType: aComponentType, } = accessor;
    // 如果 bufferView 不存在或是 sparse, 走 interleavingBlob
    if (aBufferView === undefined || aSparse) {
        const { data } = await inAsset.loadAsset('accessors', inAccessorIndex);
        const blob = new InterleavingDataBlob();
        const nComponents = inForceAccessorType
            ? GLTF.getNumComponents(inForceAccessorType)
            : GLTF.getNumComponents(aType);
        blob.add(data, nComponents);
        return blob;
    }
    const bufferView = inCtx.get('bufferViews', aBufferView);
    if (!bufferView)
        throw new Error(`accessorToBlob failed: bufferView[${aBufferView}] not found`);
    const { buffer: vBuffer, byteOffset: vByteOffset = 0 } = bufferView;
    const bufferData = await inAsset.loadAsset('buffers', vBuffer);
    let count = aCount;
    let stride = GLTF.getAccessorElementSize(aType, aComponentType);
    if (inForceAccessorType !== undefined && inForceAccessorType !== aType) {
        const oldNComponents = GLTF.getNumComponents(aType);
        const newNComponents = GLTF.getNumComponents(inForceAccessorType);
        count = (oldNComponents / newNComponents) * aCount;
        stride = GLTF.getAccessorElementSize(inForceAccessorType, aComponentType);
    }
    return new DirectBufferBlob(bufferData.buffer(), vByteOffset + aByteOffset, count, stride, inTag);
};
const pushUniqueJointMap = (inJointMap, inMaps) => {
    for (let i = 0, l = inMaps.length; i !== l; ++i) {
        const old = inMaps[i];
        if (Helper.areArraysEqual(inJointMap, old))
            return i;
    }
    return inMaps.push(inJointMap) - 1;
};

class MaterialUtils {
    static _cachedDefaultMat;
    /**
     * default 'unlit' material.
     * @returns
     */
    static getDefaultMaterial() {
        if (!this._cachedDefaultMat) {
            const mat = new Material();
            mat.initialize({
                effectName: 'builtin-unlit',
                defines: { USE_COLOR: true },
                technique: 0,
            });
            mat.setProperty('mainColor', new Color('#eeeeee'));
            this._cachedDefaultMat = mat;
        }
        return this._cachedDefaultMat;
    }
    static genRasterizerAndDepthStencilState(inAlphaMode, inAlphaCutOff, inDoubleSided, outProperties, outDefines) {
        const rasterizerState = { cullMode: gfx.CullMode.BACK };
        const depthStencilState = { depthWrite: true };
        if (inAlphaMode === 'MASK') {
            // TODO: 这里要找个样本拖进去试下, 看是不是开了这个宏??
            outDefines['USE_ALPHA_TEST'] = true;
            outProperties.set('alphaThreshold', inAlphaCutOff);
        }
        else if (inAlphaMode === 'BLEND') {
            // TODO: needs to check more!
            depthStencilState.depthWrite = false;
        }
        if (inDoubleSided)
            rasterizerState.cullMode = gfx.CullMode.NONE;
        return { rasterizerState, depthStencilState };
    }
    static setupTexCoord(inCoord, inDefine, outDefines) {
        if (inCoord === 0)
            return;
        if (inCoord !== 1)
            throw new Error(`unsupported texCoord: ${inCoord}`);
        outDefines[inDefine] = 'v_uv1';
        outDefines['HAS_SECOND_UV'] = true;
    }
    static getAllTextureInfos(inMaterial) {
        const { pbrMetallicRoughness, normalTexture, occlusionTexture, emissiveTexture, } = inMaterial;
        const out = [];
        if (normalTexture)
            out.push(normalTexture);
        if (occlusionTexture)
            out.push(occlusionTexture);
        if (emissiveTexture)
            out.push(emissiveTexture);
        if (pbrMetallicRoughness) {
            const { baseColorTexture, metallicRoughnessTexture } = pbrMetallicRoughness;
            if (baseColorTexture)
                out.push(baseColorTexture);
            if (metallicRoughnessTexture)
                out.push(metallicRoughnessTexture);
        }
        return out;
    }
    static hasDefinedNormalMap(inMaterial) {
        return !!inMaterial._defines?.[0].USE_NORMAL_MAP;
    }
}

let PBRMaterialParser = class PBRMaterialParser extends FactoryProxyCreator {
    async parse(inElement, inAsset, _, inOpts) {
        const { name, pbrMetallicRoughness: { baseColorFactor = [1, 1, 1, 1], baseColorTexture, metallicFactor = 1, roughnessFactor = 1, metallicRoughnessTexture, } = {}, normalTexture, occlusionTexture, emissiveTexture, emissiveFactor = [0, 0, 0], alphaMode = 'OPAQUE', alphaCutoff = 0.5, doubleSided, } = inElement.value;
        // _logger.log()?.out(`run pbr: ${name}`);
        const material = new Material();
        if (name)
            material.name = name;
        const properties = new Map();
        const defines = {};
        const textureTasks = [];
        if (metallicRoughnessTexture) {
            const { index, texCoord = 0 } = metallicRoughnessTexture;
            if (texCoord !== 0)
                _logger
                    .warn('parser.mat')
                    ?.out(`metallicRoughnessTexture doesn't support non-zero texCoord: ${texCoord}`);
            textureTasks.push(inAsset.loadAsset('textures', index).then((texture) => {
                properties.set('pbrMap', texture);
                defines['USE_PBR_MAP'] = true;
            }));
        }
        if (baseColorTexture) {
            const { index, texCoord = 0 } = baseColorTexture;
            MaterialUtils.setupTexCoord(texCoord, 'ALBEDO_UV', defines);
            textureTasks.push(inAsset.loadAsset('textures', index).then((texture) => {
                properties.set('mainTexture', texture);
                defines['USE_ALBEDO_MAP'] = true;
            }));
        }
        if (normalTexture) {
            const { index, texCoord = 0, scale = 1 } = normalTexture;
            MaterialUtils.setupTexCoord(texCoord, 'NORMAL_UV', defines);
            textureTasks.push(inAsset.loadAsset('textures', index).then((texture) => {
                properties.set('normalMap', texture);
                properties.set('normalStrength', scale);
                defines['USE_NORMAL_MAP'] = true;
            }));
        }
        if (occlusionTexture) {
            const { index, texCoord = 0, strength = 1 } = occlusionTexture;
            if (texCoord !== 0)
                _logger
                    .warn('parser.mat')
                    ?.out(`occlusionTexture doesn't support non-zero texCoord: ${texCoord}`);
            textureTasks.push(inAsset.loadAsset('textures', index).then((texture) => {
                properties.set('occlusionMap', texture);
                properties.set('occlusion', strength);
                defines['USE_OCCLUSION_MAP'] = true;
            }));
        }
        if (emissiveTexture) {
            const { index, texCoord = 0 } = emissiveTexture;
            MaterialUtils.setupTexCoord(texCoord, 'EMISSIVE_UV', defines);
            textureTasks.push(inAsset.loadAsset('textures', index).then((texture) => {
                properties.set('emissiveMap', texture);
                defines['USE_EMISSIVE_MAP'] = true;
            }));
        }
        await Promise.all(textureTasks);
        properties.set('mainColor', Helper.n4ToColor(baseColorFactor));
        properties.set('metallic', metallicFactor);
        properties.set('roughness', roughnessFactor);
        /**
         * [NOTICE]
         * cocos 默认'builtin-standard'这里有问题: 假如同时存在 emissive 和 emissiveTexture,
         * 根据 glTF 规范, 二者应该是"相乘"的关系; 而'builtin-standard'当前(3.8.3)是"二选一"的关系.
         * 仓库中提供的 "pbr2" 里面修正了此处 (改为了相乘)
         */
        properties.set('emissive', Helper.n4ToColor(emissiveFactor));
        const blendTarget = Helper.alphaModeToBlendTarget(alphaMode);
        const { rasterizerState, depthStencilState } = MaterialUtils.genRasterizerAndDepthStencilState(alphaMode, alphaCutoff, !!doubleSided, properties, defines);
        // 取 pbr effect, 优先级:
        // options.pbrEffect > [全局配置] > 'builtin-standard'
        const customEffect = inOpts.pbrEffect;
        const effectAsset = typeof customEffect === 'string'
            ? EffectAsset.get(customEffect)
            : customEffect || EffectAsset.get('builtin-standard');
        if (!effectAsset)
            throw new Error(`pbr effect ('pbr2' or 'builtin-standard') not found...`);
        material.initialize({
            effectAsset,
            states: {
                blendState: { targets: [blendTarget] },
                rasterizerState,
                depthStencilState,
            },
            defines,
        });
        for (const [key, value] of properties) {
            material.setProperty(key, value);
        }
        return material;
    }
};
PBRMaterialParser = __decorate([
    registerCreator('materials')
], PBRMaterialParser);

let TextureParser = class TextureParser extends FactoryProxyCreator {
    async parse(inElement, inAsset, inCtx) {
        const { sampler, name } = inElement.value;
        const source = this._parseTextureSource(inElement.value);
        if (source === undefined)
            throw new Error(`parseTexture failed: textures[${inElement.index}] has no source`);
        const imgAsset = await inAsset.loadAsset('images', source);
        const outTexture = new Texture2D();
        if (name)
            outTexture.name = name;
        outTexture.image = imgAsset;
        // apply sampler
        // TODO: filters 跟 cocos 对不上
        const { magFilter = ESamplerFilter.LINEAR, minFilter = ESamplerFilter.LINEAR, wrapS = ESamplerWrap.REPEAT, wrapT = ESamplerWrap.REPEAT, } = (sampler !== undefined && inCtx.get('samplers', sampler)) || {};
        outTexture.setWrapMode(Helper.wrapToCocosWrap(wrapS), Helper.wrapToCocosWrap(wrapT));
        outTexture.setFilters(Helper.filterToCocosFilter(minFilter), Helper.filterToCocosFilter(magFilter));
        return outTexture;
    }
    _parseTextureSource(inElement) {
        return inElement.source;
    }
};
TextureParser = __decorate([
    registerCreator('textures')
], TextureParser);

let ImageParser = class ImageParser extends DataCreator {
    parse(inElement, inAsset, inCtx) {
        return new Promise((resolve, reject) => {
            const { value: { uri, bufferView, mimeType }, index, } = inElement;
            if (uri) {
                if (Helper.isABase64Url(uri)) {
                    this._assetFromSrc(uri, inAsset, index, resolve, reject);
                }
                else {
                    assetManager.loadRemote(inCtx.resolveSubUrl(uri), (err, value) => {
                        if (err)
                            return reject(err);
                        return resolve(value);
                    });
                }
            }
            else if (bufferView !== undefined) {
                inAsset.loadAsset('bufferViews', bufferView).then(({ data }) => {
                    if (!mimeType)
                        return reject(new Error(`invalid images[${index}]: mimeType must be defined for bufferView image`));
                    // ImageAsset.
                    const blob = new Blob([data], { type: mimeType });
                    this._assetFromSrc(URL.createObjectURL(blob), inAsset, index, resolve, reject);
                });
            }
            else {
                return reject(new Error(`invalid images[${index}]: no uri or bufferView`));
            }
        });
    }
    _assetFromSrc(inSrc, inAsset, inIndex, inResolve, inReject) {
        const img = new Image();
        img.onerror = function (err) {
            img.onload = null;
            img.onerror = null;
            if (typeof err === 'string')
                return inReject(new Error(err));
            _logger.error()?.out('got err evt: ', err);
            return inReject(new Error(`got err evt on creating Image: type ${err.type}`));
        };
        img.onload = () => {
            img.onload = null;
            img.onerror = null;
            assetManager.factory.create(inAsset.makeAssetId(this.targetField, inIndex), img, '.image', {}, (err, value) => {
                if (err)
                    return inReject(err);
                return inResolve(value);
            });
        };
        img.crossOrigin = 'anonymous';
        img.src = inSrc;
    }
};
ImageParser = __decorate([
    registerCreator('images')
], ImageParser);

class BufferViewAsset extends Asset {
    /**
     * The parsed `.buffer` data. ( with `.byteOffset` and `.byteLength` considered)
     */
    data;
    constructor(data, name) {
        super(name);
        this.data = data;
    }
    /** bufferView.byteStride? */
    byteStride;
    /** bufferView.target? */
    target;
}

let BufferViewParser = class BufferViewParser extends FactoryProxyCreator {
    async parse(inElement, inAsset) {
        const { buffer, byteLength, byteOffset = 0, byteStride, target, } = inElement.value;
        const bufferAsset = await inAsset.loadAsset('buffers', buffer);
        const out = new BufferViewAsset(new Uint8Array(bufferAsset.buffer(), byteOffset, byteLength));
        out.byteStride = byteStride;
        out.target = target;
        return out;
    }
};
BufferViewParser = __decorate([
    registerCreator('bufferViews')
], BufferViewParser);

class AccessorAsset extends Asset {
    data;
    constructor(data, name) {
        super(name);
        this.data = data;
    }
    normalized;
    min;
    max;
}

let AccessorParser = class AccessorParser extends FactoryProxyCreator {
    async parse(inElement, inAsset) {
        const { bufferView: bufferViewIndex, byteOffset: aByteOffset = 0, componentType, type: aType, count: aCount, normalized, min, max, sparse, } = inElement.value;
        if (normalized) {
            _logger
                .warn('parser.accessor')
                ?.out('TODO: 发现 normalized 数据: 待验证, 当前未做任何处理.');
        }
        const dataType = GLTF.getComponentTypedArray(componentType);
        const nComponents = GLTF.getNumComponents(aType);
        const elementSize = dataType.BYTES_PER_ELEMENT * nComponents;
        let outData;
        if (bufferViewIndex !== undefined) {
            const bufferViewData = await inAsset.loadAsset('bufferViews', bufferViewIndex);
            const { byteStride, data: bData } = bufferViewData;
            if (!bData)
                throw new Error(`impossible: bufferView[${bufferViewIndex}] no data...`);
            if (byteStride !== undefined && byteStride !== elementSize) {
                // It means the accessor values are not tightly-packed! From the DOC:
                // 1. ...the locations of the subsequent data elements are controlled by the bufferView.byteStride property.
                // ( https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#accessors-overview )
                // 2. When accessor values are not tightly-packed (i.e., bufferView.byteStride is greater than element’s byte length),
                // iteration over the created data view would need to take interleaved values into account (i.e., skip them).
                // ( https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#data-alignment )
                // debug test: should never happened.
                if (byteStride < elementSize)
                    throw new Error('bad data: byteStride < elementSize!');
                const uint8Array = new Uint8Array(aCount * elementSize);
                for (let i = 0; i < aCount; i++) {
                    for (let j = 0; j < elementSize; j++) {
                        uint8Array[i * elementSize + j] =
                            bData[i * byteStride + aByteOffset + j];
                    }
                }
                outData = new dataType(uint8Array.buffer);
            }
            else {
                const offset = bData.byteOffset + aByteOffset;
                const count = aCount * nComponents; // aDataElementSize = 4
                outData = new dataType(bData.buffer, offset, count);
            }
        }
        else {
            // accessor with no bufferView, from the DOC:
            // ... When (bufferView) undefined, the accessor MUST be initialized with zeros;
            // sparse property or extensions MAY override zeros with actual values.
            _logger
                .warn('parser.accessor')
                ?.out(`parse accessors case 3: empty buffer`);
            outData = new dataType(aCount * nComponents);
        }
        if (sparse)
            outData = await this._parseSparse(sparse, outData, componentType, inAsset);
        const out = new AccessorAsset(outData);
        out.normalized = normalized;
        out.min = min;
        out.max = max;
        return out;
    }
    async _parseSparse(inSparse, inData, inBaseComponentType, inAsset) {
        const { count, indices: { bufferView: iBufferViewIndex, componentType: iComponentType, byteOffset: iByteOffset = 0, }, values: { bufferView: vBufferViewIndex, byteOffset: vByteOffset = 0 }, } = inSparse;
        const [{ data: iData }, { data: vData }] = await Promise.all([
            inAsset.loadAsset('bufferViews', iBufferViewIndex),
            inAsset.loadAsset('bufferViews', vBufferViewIndex),
        ]);
        const indicesArrayType = GLTF.getComponentTypedArray(iComponentType);
        const replaceIndices = new indicesArrayType(iData.buffer, iData.byteOffset + iByteOffset, iData.byteLength / indicesArrayType.BYTES_PER_ELEMENT);
        const valueArrayType = GLTF.getComponentTypedArray(inBaseComponentType);
        const replaceValues = new valueArrayType(vData.buffer, vData.byteOffset + vByteOffset, vData.byteLength / valueArrayType.BYTES_PER_ELEMENT);
        const nComponents = replaceValues.length / replaceIndices.length;
        const out = inData.slice();
        for (let i = 0; i < count; i++) {
            const replaceIndex = replaceIndices[i];
            for (let j = 0; j < nComponents; j++) {
                out[replaceIndex * nComponents + j] =
                    replaceValues[i * nComponents + j];
            }
        }
        return out;
    }
};
AccessorParser = __decorate([
    registerCreator('accessors')
], AccessorParser);

let BufferParser = class BufferParser extends DataCreator {
    parse(inElement, inAsset, inCtx) {
        return new Promise((resolve, reject) => {
            const { value: { uri }, index, } = inElement;
            if (uri === undefined) {
                const cachedBuffer = inCtx.getCache('buffers', index);
                if (!cachedBuffer)
                    return reject(new Error(`invalid buffers[${index}]: no uri...`));
                return cachedBuffer.then((ab) => this._assetFromAB(ab, index, inAsset, resolve, reject));
            }
            const dataUrlValue = Helper.dataUrlValue(uri);
            if (dataUrlValue) {
                var binaryString = atob(dataUrlValue);
                var bytes = new Uint8Array(binaryString.length);
                for (var i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                }
                return this._assetFromAB(bytes.buffer, index, inAsset, resolve, reject);
            }
            else
                return assetManager.loadRemote(inCtx.resolveSubUrl(uri), { ext: '.bin' }, (err, data) => {
                    if (err)
                        return reject(err);
                    return resolve(data);
                });
        });
    }
    _assetFromAB(inAB, inIndex, inAsset, inResolve, inReject) {
        const { targetField } = this;
        assetManager.factory.create(inAsset.makeAssetId(targetField, inIndex), inAB, '.bin', {}, (err, data) => {
            if (err)
                return inReject(err);
            return inResolve(data);
        });
    }
};
BufferParser = __decorate([
    registerCreator('buffers')
], BufferParser);

let KHRMaterialsUnlit = class KHRMaterialsUnlit extends FactoryProxyCreator {
    async parse(inElement, inAsset) {
        const { name, pbrMetallicRoughness: { baseColorFactor = [1, 1, 1, 1], baseColorTexture, } = {}, alphaMode = 'OPAQUE', alphaCutoff = 0.5, doubleSided, } = inElement.value;
        const properties = new Map();
        const defines = {};
        properties.set('mainColor', Helper.n4ToColor(baseColorFactor));
        if (baseColorTexture) {
            const { index, texCoord = 0 } = baseColorTexture;
            if (texCoord !== 0)
                _logger
                    .warn('KHR_materials_unlit')
                    ?.out(`unlit material doesn't support non-zero texCoord: ${texCoord}`);
            await inAsset.loadAsset('textures', index).then((texture) => {
                properties.set('mainTexture', texture);
                defines['USE_TEXTURE'] = true;
            });
        }
        const blendTarget = Helper.alphaModeToBlendTarget(alphaMode);
        const { rasterizerState, depthStencilState } = MaterialUtils.genRasterizerAndDepthStencilState(alphaMode, alphaCutoff, !!doubleSided, properties, defines);
        const material = new Material();
        if (name)
            material.name = name;
        material.initialize({
            effectName: 'builtin-unlit',
            states: [
                {
                    blendState: { targets: [blendTarget] },
                    rasterizerState,
                    depthStencilState,
                },
            ],
            defines: [defines],
        });
        for (const [key, value] of properties) {
            material.setProperty(key, value);
        }
        return material;
    }
};
KHRMaterialsUnlit = __decorate([
    registerCreator('materials', 'KHR_materials_unlit')
], KHRMaterialsUnlit);

let EXTTextureWebp = class EXTTextureWebp extends TextureParser {
    _parseTextureSource(inElement) {
        const { extensions } = inElement;
        const webPSource = extensions?.EXT_texture_webp?.source;
        if (webPSource !== undefined)
            return webPSource;
        return super._parseTextureSource(inElement);
    }
};
EXTTextureWebp = __decorate([
    registerCreator('textures', 'EXT_texture_webp')
], EXTTextureWebp);

const _defaultScale = [1, 1];
const _defaultOffset = [0, 0];
/**
 * NOTICE:
 * 由于当前 'builtin-standard' 缺少必要的 uniforms, 暂将 KHR_texture_transform 映射到
 * material.tilingOffset, 并且:
 * 1. 忽略了 `.texCoord` 和  `.rotation`.
 * 2. 当有多张贴图时, 将按如下优先级, 以其中一张的数据为准.
 *    1. pbrMetallicRoughness?.baseColorTexture,
 *    2. emissiveTexture,
 *    3. normalTexture,
 *    4. pbrMetallicRoughness?.metallicRoughnessTexture,
 *    5. occlusionTexture,
 */
let KHRTextureTransform = class KHRTextureTransform extends PostExtension {
    parse(inElement, out) {
        const texTransform = this._findTextureTransform(inElement.value);
        if (!texTransform)
            return;
        const { offset = _defaultOffset, rotation, scale = _defaultScale, texCoord, } = texTransform;
        if (rotation !== undefined)
            this._logUnsupportedProperty('rotation', inElement.index);
        if (texCoord !== undefined)
            this._logUnsupportedProperty('texCoord', inElement.index);
        const tilingOffset = new Vec4(scale[0], scale[1], offset[0], offset[1]);
        out.setProperty('tilingOffset', tilingOffset);
    }
    _findTextureTransform(inElement) {
        const texInfos = [
            inElement.pbrMetallicRoughness?.baseColorTexture,
            inElement.emissiveTexture,
            inElement.normalTexture,
            inElement.pbrMetallicRoughness?.metallicRoughnessTexture,
            inElement.occlusionTexture,
        ];
        for (const info of texInfos) {
            if (info === undefined)
                continue;
            return (info.extensions?.KHR_texture_transform ||
                {});
        }
        return null;
    }
    _logUnsupportedProperty(inPropName, inIndex) {
        return _logger
            .warn('KHR_texture_transform')
            ?.out(`ignored property "${inPropName}" in "${this.targetField}[${inIndex}]" as not supported for now`);
    }
};
KHRTextureTransform = __decorate([
    registerPostExtension('materials', 'KHR_texture_transform', EPostExtensionStrategy.MatchSourceType)
], KHRTextureTransform);

// type IKHR_materials_emissive_strength = {
//   /**
//    * The strength adjustment to be multiplied with the material's emissive value.
//    * Default: 1.0
//    */
//   emissiveStrength?: number;
// };
let KHRMaterialsEmissiveStrength = class KHRMaterialsEmissiveStrength extends PostExtension {
    parse(element, out) {
        const { extensions } = element.value;
        const strength = extensions?.KHR_materials_emissive_strength?.emissiveStrength;
        if (strength === undefined)
            return;
        out.setProperty('emissiveScale', new Vec3(strength, strength, strength));
    }
};
KHRMaterialsEmissiveStrength = __decorate([
    registerPostExtension('materials', 'KHR_materials_emissive_strength')
], KHRMaterialsEmissiveStrength);

let KHRLightsPunctual = class KHRLightsPunctual extends PostExtension {
    parse(inElement, out, inCtx) {
        const { extensions } = inElement.value;
        const lightIndex = extensions?.KHR_lights_punctual?.light;
        if (lightIndex === undefined)
            return;
        const light = this._getLight(inCtx, lightIndex);
        if (!light)
            return;
        const { type, name, color = [1, 1, 1], intensity = 1, range = Number.POSITIVE_INFINITY, spot, } = light;
        let lightCom = undefined;
        switch (type) {
            case 'directional':
                {
                    const dLight = out.addComponent(DirectionalLight);
                    const mul = Helper.isHDR() ? renderer.scene.Ambient.SUN_ILLUM : 1;
                    dLight.illuminance = intensity * mul; // ???
                    // dLight.illuminance = intensity * Math.PI;
                    lightCom = dLight;
                }
                break;
            case 'point':
                {
                    // for point and spot, the intensity is in candela...
                    const pLight = out.addComponent(PointLight);
                    pLight.term = Light.PhotometricTerm.LUMINANCE;
                    pLight.luminance = intensity;
                    pLight.range = range;
                    lightCom = pLight;
                }
                break;
            case 'spot':
                const { innerConeAngle = 0, outerConeAngle = Math.PI / 4.0 } = spot || {};
                const sLight = out.addComponent(SpotLight);
                sLight.term = Light.PhotometricTerm.LUMINANCE;
                sLight.luminance = intensity;
                sLight.spotAngle = (outerConeAngle / Math.PI) * 180 * 2;
                sLight.range = range;
                lightCom = sLight;
                break;
        }
        if (!lightCom) {
            _logger.error()?.out(`ignored invalid light type "${type}"`);
            return;
        }
        if (name)
            lightCom.name;
        lightCom.color = Helper.n4ToColor(color);
    }
    _getLight(inCtx, inIndex) {
        const data = inCtx.doc.extensions?.KHR_lights_punctual?.lights?.[inIndex];
        if (!data)
            return undefined;
        return data;
    }
};
KHRLightsPunctual = __decorate([
    registerPostExtension('nodes', 'KHR_lights_punctual')
], KHRLightsPunctual);

/** internal error code */
var EErrCode;
(function (EErrCode) {
    /** target element not found in gltf */
    EErrCode[EErrCode["TargetNotFound"] = 1] = "TargetNotFound";
    /** calling api on a destroyed asset */
    EErrCode[EErrCode["CallingDestroyed"] = 2] = "CallingDestroyed";
    /** any internal promise resolving on the owner asset destroyed */
    EErrCode[EErrCode["OwnerOutdated"] = 3] = "OwnerOutdated";
})(EErrCode || (EErrCode = {}));
class SysErr {
    static sysErrToNull(inPromise) {
        return inPromise.catch((err) => {
            const sysErr = this._toSysErr(err);
            if (!sysErr)
                throw err;
            _logger.warn()?.out(`code: ${sysErr._code}, ${sysErr.message}`);
            return null;
        });
    }
    static _toSysErr(inErr) {
        if (inErr && inErr._code)
            return inErr;
        return null;
    }
    static targetNotFound(inMsg) {
        return this._makeSysErr(EErrCode.TargetNotFound, inMsg);
    }
    static callingDestroy(inMsg) {
        return this._makeSysErr(EErrCode.CallingDestroyed, inMsg);
    }
    static ownerOutdated(inMsg) {
        return this._makeSysErr(EErrCode.OwnerOutdated, inMsg);
    }
    static _makeSysErr(inCode, inMsg) {
        const err = new Error(inMsg);
        const errAny = err;
        errAny._code = inCode;
        return err;
    }
}

class DeferredRelease {
    static _pendingChecks = new Set();
    static _scheduled = null;
    /** 汇报资源回收 (本帧最后检查其计数, 若 `<= 0` 则 `tryRelease(, false);` */
    static add(inAssetOrUUID) {
        const { _pendingChecks } = this;
        if (inAssetOrUUID instanceof Asset) {
            _pendingChecks.add(inAssetOrUUID.uuid);
        }
        else if (typeof inAssetOrUUID === 'string')
            _pendingChecks.add(inAssetOrUUID);
        else {
            for (const id of inAssetOrUUID) {
                _pendingChecks.add(id);
            }
        }
        if (this._scheduled !== null)
            return;
        this._scheduled = Promise.resolve().then(() => {
            this._scheduled = null;
            this._flushPending();
        });
    }
    static _flushPending() {
        const { _pendingChecks } = this;
        const copy = Array.from(_pendingChecks);
        _pendingChecks.clear();
        const { assets } = assetManager;
        for (const id of copy) {
            const asset = assets.get(id);
            if (!asset || asset.refCount > 0)
                continue;
            // 这里等同于 assetManager._releaseManager.tryRelease(this);
            // ( 因为这个_releaseManager 拿不到 - -! )
            asset.decRef(true);
        }
        // _logger.log('def-release')?.out(`pending flushed (${nTryReleased})`);
    }
}

class GLTFAssetBase extends Asset {
    /**
     * The internal gltf context
     */
    ctx;
    _refedSubAssetUUIDs = null;
    constructor(inCtx) {
        super();
        this.ctx = inCtx;
        this._refedSubAssetUUIDs = new Set();
    }
    destroy() {
        // _logger.error('gltf-asset')?.out(`DO DESTROY: ${this.uuid}`);
        const { _refedSubAssetUUIDs } = this;
        if (_refedSubAssetUUIDs) {
            const { assets } = assetManager;
            for (const id of _refedSubAssetUUIDs) {
                // 只做-1, 不销毁, 然后丢给 DeferredRelease 处理.
                assets.get(id)?.decRef(false);
                DeferredRelease.add(id);
            }
            this._refedSubAssetUUIDs = null;
        }
        return super.destroy();
    }
    _refAsset(inAsset) {
        const { _refedSubAssetUUIDs } = this;
        if (!_refedSubAssetUUIDs)
            DeferredRelease.add(inAsset);
        else {
            const { uuid: subUuid } = inAsset;
            if (!_refedSubAssetUUIDs.has(subUuid)) {
                _refedSubAssetUUIDs.add(subUuid);
                inAsset.addRef();
            }
        }
        return inAsset;
    }
}

/** 全局默认配置 */
const GlobalOptions = {
    forceNormalizeWeights: true,
};

/**
 * `GLTFAssetsCore` 实现对 glTF "资源段" 的解析与缓存. \
 * ("资源段"即: .meshes, .skins, .animations, .materials, .textures, .images 等, 但不包括 .nodes.  )
 *
 * 产物对应表 ( 仅主要 ):
 * gltf 元素                |    | 解析产物
 * :---------------------- | -  | :----------------
 * item in gltf.meshes     | => | `cc.Mesh`
 * item in gltf.skins      | => |`cc.Skeleton`
 * item in gltf.materials  | => |`cc.Material`
 * item in gltf.textures   | => |`cc.Texture2D`
 * item in gltf.images     | => |`cc.ImageAsset`
 * item in gltf.animations | => |`cc.AnimationClip`
 */
class GLTFAssetCore extends GLTFAssetBase {
    /** options */
    opts;
    _abort = null;
    _lifetimePromise;
    /** cache parsed data  */
    _cachedData = null;
    constructor(inCtx, inOpts) {
        super(inCtx);
        this.opts = { ...GlobalOptions, ...inOpts };
        this._cachedData = {};
    }
    /**
     * @override GLTFAssetBase
     */
    destroy() {
        this._abort?.(SysErr.ownerOutdated(`abort on destroy: ${this.uuid}`));
        this._abort = null;
        this._cachedData = null;
        return super.destroy();
    }
    /**
     *  destroy 后调用安全: 该 api 只依赖 uuid, 且发现 (3.8.3) uuid 并不会被 _destruct 清理.
     * @override IGLTFAsset
     */
    makeAssetId(inKey, inIndex) {
        return `${this.uuid}#${inKey}[${inIndex}]`;
    }
    /**
     * 通用资源解析 API `loadAsset`.
     *
     * 上层所有 "loadXXX(...)" 都是对它的封装. **但请注意**: 和其他 "loadXXX(...)" 主要区别在于对"三种特定异常"的处理方式不同 (见下表):
     *
     * | Error Cases             |  上层"loadXXX(...)" | `loadAsset(...)` |
     * | :--------------         | :----------------- | :--------------- |
     * | 1. "gltf内找不到目标资源": | return `null`      | throw error |
     * | 2. "destroy 后访问":     | return `null`      | throw error |
     * | 3. "内部取消" *:          | return `null`      | throw error |
     * | 其他异常:                 | throw error        | throw error |
     *
     * (* 注: "内部取消" 指 destroy 之后, 内部"取消未完成的解析任务" )
     *
     * 一般情况建议使用上层 "loadXXX(...)", 本 API 用于针对如下 cases:
     * 1. 你需要"显式"处理"三种特定异常"的情况;
     * 2. 解析器扩展: parser 内加载"关联子资源"时.
     *
     * 例:
     * ```
     * const mesh = await gltfAsset.loadAsset('meshes', 1);
     * const clip = await gltfAsset.loadAsset('animations', 'myClipName');
     * const texture = await gltfAsset.loadAsset('textures', 0);
     * // ...
     * ```
     *
     * @override IGLTFAsset
     */
    loadAsset(inKey, 
    /** element name of index */
    inNameOrIndex) {
        const { _cachedData, ctx, opts } = this;
        // 销毁后访问, 直接报错
        if (!_cachedData)
            return Promise.reject(SysErr.callingDestroy(`calling destroyed "loadAsset"`));
        let cacheChecked = false;
        // 加快 cache 返回速度, 如果输入是 index 且命中 cache, 直接返回. 无需掉 getIndexedElement.
        if (typeof inNameOrIndex === 'number') {
            cacheChecked = true;
            const cache = _cachedData[inKey]?.get(inNameOrIndex);
            if (cache)
                return cache;
        }
        const inElement = ctx.getIndexedElement(inKey, inNameOrIndex);
        if (!inElement)
            return Promise.reject(SysErr.targetNotFound(`${inKey}[${inNameOrIndex}] not found`));
        const { index } = inElement;
        if (!cacheChecked) {
            const cache = _cachedData[inKey]?.get(index);
            if (cache)
                return cache;
        }
        // prepare lifetimePromise and _abort;
        if (!this._lifetimePromise) {
            this._lifetimePromise = new Promise((_, reject) => (this._abort = reject));
        }
        const lifetimePromise = this._lifetimePromise;
        const parserManager = ParserManager.get();
        const create = parserManager
            .runCreator(inKey, inElement, this, ctx, opts)
            .then((result) => this._refAsset(result));
        const newCache = Promise.race([
            lifetimePromise.then(() => create /* never happen */),
            create,
        ])
            .then((result) => {
            // post process. TODO: 当前仅支持同步逻辑
            parserManager.runPostExtension(inKey, inElement, result, ctx);
            return result;
        })
            .catch((err) => {
            _cachedData[inKey]?.delete(index);
            throw err;
        });
        if (!_cachedData[inKey])
            _cachedData[inKey] = new Map();
        _cachedData[inKey].set(index, newCache);
        return newCache;
    }
}

var EExtensionFlag;
(function (EExtensionFlag) {
    /** The target extension is marked as "used" but NOT "required" in the gltf doc. */
    EExtensionFlag[EExtensionFlag["Used"] = 1] = "Used";
    /** The target extension is marked as "required" in the gltf doc. */
    EExtensionFlag[EExtensionFlag["Required"] = 2] = "Required";
})(EExtensionFlag || (EExtensionFlag = {}));
/**
 * GLTFContext (for cc). 表示 gltf 原始文档.
 */
class GLTFContextFCC extends GLTFContextCore {
    _extensionFlags;
    /**
     * 获取 gltf 文档中标记了哪些 extensions, 以及它们是否 Required.
     */
    get extensionFlags() {
        if (!this._extensionFlags) {
            // init new
            const newMap = new Map();
            const { extensionsUsed, extensionsRequired } = this.doc;
            extensionsRequired?.forEach((ext) => {
                newMap.set(ext, EExtensionFlag.Required);
                if (!ParserManager.get().hasRegisteredExtension(ext))
                    _logger.error()?.out(`unsupported REQUIRED extension: ${ext}`);
            });
            extensionsUsed?.forEach((ext) => {
                if (newMap.has(ext))
                    return;
                newMap.set(ext, EExtensionFlag.Used);
                if (!ParserManager.get().hasRegisteredExtension(ext))
                    _logger.warn()?.out(`unsupported extension: ${ext}`);
            });
            this._extensionFlags = newMap;
        }
        return this._extensionFlags;
    }
    /**
     * 检查文档是否标记了某个 extension
     */
    hasExtensionFlag(inExt) {
        return !!this.extensionFlags.get(inExt);
    }
    /**
     * 解析子资源 url.
     * TODO: 是否存在 this.url 不存在的情况?
     */
    resolveSubUrl(inUrl) {
        if (!this.url)
            throw new Error('URL not set!!!'); // internal check
        return new URL(inUrl, this.url).toString();
    }
}

/**
 * `GLTFAssetInternal` 实现 scene, node 解析
 */
class GLTFAssetInternal extends GLTFAssetCore {
    _preloadAll() {
        if (!isValid(this, true))
            return Promise.reject(SysErr.callingDestroy(`calling destroyed preloadAll`));
        const { ctx } = this;
        const allTasks = [];
        ctx.doc.buffers?.forEach((_, i) => allTasks.push(this.loadAsset('buffers', i)));
        ctx.doc.images?.forEach((_, i) => allTasks.push(this.loadAsset('images', i)));
        return Promise.all(allTasks);
    }
    async _instantiateScene(inRoot, inAutoAdd, inSceneIndex) {
        if (!isValid(this, true))
            throw SysErr.callingDestroy(`calling destroyed instantiateScene`);
        const { ctx } = this;
        if (inSceneIndex === undefined)
            inSceneIndex = ctx.doc.scene || 0;
        const rootNodes = ctx.get('scenes', inSceneIndex)?.nodes;
        if (!rootNodes?.length) {
            _logger
                .warn('gltf-asset')
                ?.out('instantiate nothing: target gltf has no root nodes.');
            return [];
        }
        return Promise.all(rootNodes.map((nodeIndex) => this._instantiateNode(nodeIndex, inRoot))).then((outNodes) => {
            // inRoot 可能和自己无关, 因此这里检查: inRoot 被释放的话不添加.
            if (isValid(inRoot, true)) {
                if (inAutoAdd)
                    outNodes.forEach((node) => inRoot.addChild(node));
                return outNodes;
            }
            outNodes.forEach((node) => node.destroy());
            return null;
        });
    }
    /**
     * ( 2024-12-26 新增 ) 批量解析(名称)匹配到的所有 nodes
     * @param inNodeName
     * @param inSkinningRoot
     * @returns
     */
    async _instantiateNodes(inNodeName, inSkinningRoot) {
        if (!isValid(this, true))
            throw SysErr.callingDestroy(`calling destroyed instantiateNodes`);
        const { ctx } = this;
        const nodeIndices = ctx.getIndices('nodes', inNodeName);
        return Promise.all(nodeIndices.map((nodeIndex) => this._instantiateNode(nodeIndex, inSkinningRoot)));
    }
    async _instantiateNode(inNodeNameOrIndex, inSkinningRoot) {
        if (!isValid(this, true))
            throw SysErr.callingDestroy(`calling destroyed instantiateNode`);
        const { opts, ctx } = this;
        const inElement = ctx.getIndexedElement('nodes', inNodeNameOrIndex);
        if (!inElement)
            throw SysErr.targetNotFound(`nodes[${inNodeNameOrIndex}] not found `);
        const { camera, children, skin, matrix, mesh, rotation = [0, 0, 0, 1], scale = [1, 1, 1], translation = [0, 0, 0], weights, name, } = inElement.value;
        const [outMeshMaterialSkin, outChildren] = await Promise.all([
            mesh === undefined
                ? null
                : Promise.all([
                    // mesh
                    this.loadAsset('meshes', mesh),
                    // meshMaterial
                    this._loadMeshMaterials(mesh),
                    // skin
                    skin === undefined ? null : this.loadAsset('skins', skin),
                ]),
            // parse all children
            children === undefined
                ? null
                : Promise.all(children.map((childIndex) => this._instantiateNode(childIndex, inSkinningRoot))),
        ]);
        let nodeName = name;
        if (!nodeName && typeof inNodeNameOrIndex === 'number') {
            nodeName = GLTFContextFCC.defaultNodeName(inNodeNameOrIndex);
        }
        const outNode = new Node(nodeName);
        // camera
        if (camera !== undefined && opts?.includeCameras)
            this._loadCamera(camera, outNode);
        // matrix, rotation, translation, scale
        if (matrix) {
            const mat4 = Mat4.fromArray(new Mat4(), matrix);
            outNode.matrix = mat4;
        }
        else {
            outNode.position.set(translation[0], translation[1], translation[2]);
            outNode.scale.set(scale[0], scale[1], scale[2]);
            outNode.rotation.set(rotation[0], rotation[1], rotation[2], rotation[3]);
        }
        outChildren?.forEach((child) => outNode.addChild(child));
        if (outMeshMaterialSkin?.length) {
            const [outMesh, outMeshMaterials, outSkeleton] = outMeshMaterialSkin;
            let renderer;
            if (outSkeleton) {
                const sRenderer = outNode.addComponent(SkinnedMeshRenderer);
                sRenderer.skeleton = outSkeleton;
                if (inSkinningRoot)
                    sRenderer.skinningRoot = inSkinningRoot;
                renderer = sRenderer;
            }
            else {
                renderer = outNode.addComponent(MeshRenderer); // static mesh
            }
            renderer.mesh = outMesh;
            outMeshMaterials.forEach(({ material, macros }, i) => {
                renderer.setSharedMaterial(material, i);
                if (!macros)
                    return;
                // _logger.log()?.out(`recompile shaders: `, macros);
                renderer.getMaterialInstance(i)?.recompileShaders(macros);
            });
            if (weights) {
                const weightsCopy = [...weights];
                const numSubMeshes = outMesh.struct.morph?.subMeshMorphs.length || 0;
                for (let i = 0, l = numSubMeshes; i !== l; ++i) {
                    renderer.setWeights(weightsCopy, i);
                }
            }
        }
        return ParserManager.get().runPostExtension('nodes', inElement, outNode, ctx);
    }
    _loadCamera(inIndex, inTargetNode) {
        const gltfCamera = this.ctx.get('cameras', inIndex);
        if (!gltfCamera)
            throw SysErr.targetNotFound(`cameras[${gltfCamera}] not found `);
        const { orthographic, perspective, type, name } = gltfCamera;
        const camCom = inTargetNode.addComponent(Camera);
        if (name)
            camCom.name = name;
        camCom.clearFlags = Camera.ClearFlag.SKYBOX;
        switch (type) {
            case 'perspective':
                {
                    if (!perspective)
                        throw new Error(`bad cameras[${inIndex}]: ".${type}" not found`);
                    // TODO: aspectRatio ?
                    const { aspectRatio, yfov, zfar, znear } = perspective;
                    camCom.projection = Camera.ProjectionType.PERSPECTIVE;
                    camCom.fov = Math.round((yfov * 180) / Math.PI);
                    camCom.near = znear;
                    if (zfar !== undefined)
                        camCom.far = zfar;
                }
                return;
            case 'orthographic':
                {
                    if (!orthographic)
                        throw new Error(`bad cameras[${inIndex}]: ".${type}" not found.`);
                    // TODO: xmag, ymag ?
                    const { xmag, ymag, zfar, znear } = orthographic;
                    camCom.projection = Camera.ProjectionType.ORTHO;
                    camCom.near = znear;
                    camCom.far = zfar;
                }
                return;
            default:
                throw new Error(`bad cameras[${inIndex}]: invalid  type "${type}"`);
        }
    }
    _loadMeshMaterials(inMeshNameOrIndex) {
        if (!isValid(this, true))
            return Promise.reject(SysErr.callingDestroy(`calling destroyed loadMeshMaterials`));
        const { ctx } = this;
        const inElement = ctx.getIndexedElement('meshes', inMeshNameOrIndex);
        if (!inElement)
            return Promise.resolve([]);
        const { value: gltfMesh } = inElement;
        return Promise.all(gltfMesh.primitives.map(async ({ material, attributes }, i) => {
            const srcMat = material !== undefined
                ? await this.loadAsset('materials', material)
                : MaterialUtils.getDefaultMaterial();
            // has vertex color ?
            const USE_VERTEX_COLOR = AttributeUtils.hasVertexColor(attributes);
            // 是否开启 derive normal:
            // cocos 当前有这个问题: mesh attributes "有 normal 无 tangent" 的情况, normalMap 采样会有问题.
            // pbr2 利用 USE_AUTO_DERIVE_TANGENT 宏修复该问题.
            const USE_AUTO_DERIVE_TANGENT = MaterialUtils.hasDefinedNormalMap(srcMat) &&
                AttributeUtils.hasNormal(attributes) &&
                !AttributeUtils.hasTangent(attributes);
            let macros = undefined;
            if (USE_VERTEX_COLOR || USE_AUTO_DERIVE_TANGENT) {
                macros = {};
                USE_VERTEX_COLOR && (macros.USE_VERTEX_COLOR = true);
                USE_AUTO_DERIVE_TANGENT && (macros.USE_AUTO_DERIVE_TANGENT = true);
            }
            return { material: srcMat, macros };
        }));
    }
}

/**
 * glTF asset instance, extends from `cc.Asset`.
 */
class GLTFAsset extends GLTFAssetInternal {
    /**
     *  Alias for `load`.
     */
    static create(inUrl, inOpts) {
        return new Promise((resolve, reject) => {
            assetManager.loadRemote(inUrl, { ext: GLTFAssetCreatorType, opts: inOpts }, (err, asset) => {
                if (err)
                    return reject(err);
                if (!isValid(asset, true))
                    throw new Error('BAD! This happens :-(');
                return resolve(asset);
            });
        });
    }
    /**
     * Load a remote gltf/glb url, and return a `GLTFAsset` instance.
     *
     * NOTES:
     * * For 'separated' gltf file, only index file (json) is loaded at this moment.
     * * As `GLTFAsset` extends `cc.Asset`, multiple creations with same url may share the SAME instance. ( Unless you cleared the underlying cache ( `assetManager.assets` ) )
     *
     * @param inUrl The url of the remote gltf/glb file
     * @param inOpts ( Optional ) instance options
     * @returns
     */
    static load(inUrl, inOpts) {
        return this.create(inUrl, inOpts);
    }
    /**
     * Overwrite the global options ( ONLY applied for future create `GLTFAsset` instances )
     * @param inKey
     * @param inValue
     */
    static config(inKey, inValue) {
        GlobalOptions[inKey] = inValue;
    }
    addRef() {
        super.addRef();
        // _logger.error()?.out(`+ ref: ${this.refCount}: ${this.uuid}`);
        return this;
    }
    decRef(autoRelease) {
        super.decRef(autoRelease);
        // _logger.error()?.out(`- ref: ${this.refCount}: ${this.uuid}`);
        return this;
    }
    /**
     * ( Before parsing ) Preload all sub assets ( .bins, .images ...)
     * @returns
     */
    preloadAll() {
        return SysErr.sysErrToNull(this._preloadAll());
    }
    /**
     *  Instantiate the whole gltf.scene, return all parsed nodes.
     * @param inRoot The skeleton root. (Also been treated as the "container" node if `inAutoAdd` is `true` (default) )
     * @param inAutoAdd Whether to add all output nodes into `inRoot`. Default `true`.
     * @param inSceneIndex Index of gltf.scenes to parse. ( default reading gltf.scene or 0 )
     * @returns
     */
    instantiateScene(inRoot, inAutoAdd = true, inSceneIndex) {
        return SysErr.sysErrToNull(this._instantiateScene(inRoot, inAutoAdd, inSceneIndex));
    }
    /**
     * Instantiate all nodes with name match.
     * @param inNodeName
     * @param inSkinningRoot
     * @returns
     */
    instantiateNodes(inNodeName, inSkinningRoot) {
        return SysErr.sysErrToNull(this._instantiateNodes(inNodeName, inSkinningRoot));
    }
    /**
     * Instantiate a single node (with `mesh?`, `skeleton?`, `materials?` ... attached ).
     * @param inNameOrIndex The index or name ( or Regex ) used to search the target node. Only handle the 1st match if multiple matches found. ( Use `instantiateNodes(...)` to get them all. )
     * @param inSkinningRoot The `skinningRoot` for the `cc.SkinnedMeshRenderer` if the target node has mesh and skin.
     * @returns
     */
    instantiateNode(inNameOrIndex, inSkinningRoot) {
        return SysErr.sysErrToNull(this._instantiateNode(inNameOrIndex, inSkinningRoot));
    }
    /**
     * Load a single mesh ( from gltf.meshes )
     * @param inNameOrIndex index or name ( or Regex ) of the target mesh. Only handle the 1st match if multiple matches found.
     * @returns
     */
    loadMesh(inNameOrIndex) {
        return SysErr.sysErrToNull(this.loadAsset('meshes', inNameOrIndex));
    }
    /**
     * Load material(s) on a target mesh.
     * @param inMeshNameOrIndex index or name ( or Regex ) of the target mesh. Only handle the 1st match if multiple meshes found.
     * @returns
     */
    loadMeshMaterials(inMeshNameOrIndex) {
        return SysErr.sysErrToNull(this._loadMeshMaterials(inMeshNameOrIndex));
    }
    /**
     * Load a single skeleton ( from gltf.skins )
     * @param inNameOrIndex index or name ( or Regex ) of the target skin. Only handle the 1st match if multiple matches found.
     * @returns
     */
    loadSkin(inNameOrIndex) {
        return SysErr.sysErrToNull(this.loadAsset('skins', inNameOrIndex));
    }
    /**
     * Load a single animationClip (from gltf.animations )
     * @param inNameOrIndex index or name ( or Regex ) of the target animation. Only handle the 1st match if multiple matches found.
     * @returns
     */
    loadAnimation(inNameOrIndex) {
        return SysErr.sysErrToNull(this.loadAsset('animations', inNameOrIndex));
    }
    /**
     * Load a single material ( from gltf.materials )
     * @param inNameOrIndex index or name ( or Regex ) of the target material. Only handle the 1st match if multiple matches found.
     * @returns
     */
    loadMaterial(inNameOrIndex) {
        return SysErr.sysErrToNull(this.loadAsset('materials', inNameOrIndex));
    }
    /**
     * Load a single texture ( from gltf.textures )
     * @param inNameOrIndex index or name ( or Regex ) of the target texture. Only handle the 1st match if multiple matches found.
     * @returns
     */
    loadTexture(inNameOrIndex) {
        return SysErr.sysErrToNull(this.loadAsset('textures', inNameOrIndex));
    }
    /**
     * Load a single image ( from gltf.images )
     * @param inNameOrIndex index or name ( or Regex ) of the target image. Only handle the 1st match if multiple matches found.
     * @returns
     */
    loadImage(inNameOrIndex) {
        return SysErr.sysErrToNull(this.loadAsset('images', inNameOrIndex));
    }
}
assetManager.factory.register(GLTFAssetCreatorType, (id, data, options, onComplete) => {
    const { opts } = options;
    try {
        // 当前依赖了 id 是 gltf url ( 3.8.3 成立 )
        const ctx = GLTFContextFCC.fromRaw(GLTFContextFCC, data, id);
        const out = new GLTFAsset(ctx, opts);
        return onComplete(null, out);
    }
    catch (err) {
        return onComplete(err);
    }
});
assetManager.downloader.register(GLTFAssetCreatorType, (url, options, onComplete) => assetManager.downloader.download(url, url, '.binary', options, onComplete));

const VERSION = `1.1.0-alpha.2`;
const LAST_UPDATE = `January 8, 2025 14:37:18`;
const FULL_VERSION = `cocos-gltf@${VERSION}(lib-gltf@${VERSION$1})`;

export { AbstractParser, AccessorParser, AnimationParser, BufferParser, BufferViewParser, DataCreator, EExtensionFlag, ELogType, EParserType, EPostExtensionStrategy, EXTTextureWebp, FULL_VERSION, FactoryProxyCreator, GLTFAsset, GLTFAssetCore, GLTFContextFCC, ImageParser, KHRLightsPunctual, KHRMaterialsEmissiveStrength, KHRMaterialsUnlit, KHRTextureTransform, LAST_UPDATE, MeshParser, PBRMaterialParser, ParserManager, PostExtension, SkinParser, TextureParser, VERSION, _logger, registerCreator, registerPostExtension };
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL25vZGVfbW9kdWxlcy8ucG5wbS9Acm9sbHVwK3BsdWdpbi10eXBlc2NyaXB0QDExLjEuNl9yb2xsdXBANC4xOC4wX3RzbGliQDIuNi4zX3R5cGVzY3JpcHRANS41LjMvbm9kZV9tb2R1bGVzL3RzbGliL3RzbGliLmVzNi5qcyIsIi4uL3NyYy9kZWZpbmVzLnRzIiwiLi4vc3JjL2NvcmUvZGF0YS1wYXJzZS9hYnN0cmFjdC1wYXJzZXIudHMiLCIuLi9zcmMvY29yZS9kYXRhLXBhcnNlL2RhdGEtY3JlYXRvci50cyIsIi4uL3NyYy9taXNjL19sb2dnZXIudHMiLCIuLi9zcmMvY29yZS9kYXRhLXBhcnNlL3Bvc3QtZXh0ZW5zaW9uLnRzIiwiLi4vc3JjL2NvcmUvZGF0YS1wYXJzZS9wYXJzZXItbWFuYWdlci50cyIsIi4uL3NyYy9idWlsdGluL3BhcnNlcnMvcGFyc2VyLnNraW4udHMiLCIuLi9zcmMvYnVpbHRpbi9wYXJzZXJzL3BhcnNlci5hbmltYXRpb24udHMiLCIuLi9zcmMvYmxvYi9kaXJlY3QtYnVmZmVyLWJsb2IudHMiLCIuLi9zcmMvYmxvYi9ibG9iLWNvbWJpbmVyLnRzIiwiLi4vc3JjL21pc2MvaGVscGVyLnRzIiwiLi4vc3JjL2Jsb2IvaW50ZXJsZWF2aW5nLWRhdGEtYmxvYi50cyIsIi4uL3NyYy9taXNjL2F0dHJpYnV0ZS11dGlscy50cyIsIi4uL3NyYy9idWlsdGluL3BhcnNlcnMvcGFyc2VyLm1lc2gudHMiLCIuLi9zcmMvbWlzYy9tYXRlcmlhbC11dGlscy50cyIsIi4uL3NyYy9idWlsdGluL3BhcnNlcnMvcGFyc2VyLm1hdGVyaWFsLnRzIiwiLi4vc3JjL2J1aWx0aW4vcGFyc2Vycy9wYXJzZXIudGV4dHVyZS50cyIsIi4uL3NyYy9idWlsdGluL3BhcnNlcnMvcGFyc2VyLmltYWdlLnRzIiwiLi4vc3JjL2ludGVybWVkaWF0ZXMvYnVmZmVyLXZpZXctYXNzZXQudHMiLCIuLi9zcmMvYnVpbHRpbi9wYXJzZXJzL3BhcnNlci5idWZmZXJWaWV3LnRzIiwiLi4vc3JjL2ludGVybWVkaWF0ZXMvYWNjZXNzb3ItYXNzZXQudHMiLCIuLi9zcmMvYnVpbHRpbi9wYXJzZXJzL3BhcnNlci5hY2Nlc3Nvci50cyIsIi4uL3NyYy9idWlsdGluL3BhcnNlcnMvcGFyc2VyLmJ1ZmZlci50cyIsIi4uL3NyYy9idWlsdGluL2V4dGVuc2lvbnMvY3JlYXRvci5LSFJfbWF0ZXJpYWxzX3VubGl0LnRzIiwiLi4vc3JjL2J1aWx0aW4vZXh0ZW5zaW9ucy9jcmVhdG9yLkVYVF90ZXh0dXJlX3dlYnAudHMiLCIuLi9zcmMvYnVpbHRpbi9leHRlbnNpb25zL3Bvc3QuS0hSX3RleHR1cmVfdHJhbnNmb3JtLnRzIiwiLi4vc3JjL2J1aWx0aW4vZXh0ZW5zaW9ucy9wb3N0LktIUl9tYXRlcmlhbHNfZW1pc3NpdmVfc3RyZW5ndGgudHMiLCIuLi9zcmMvYnVpbHRpbi9leHRlbnNpb25zL3Bvc3QuS0hSX2xpZ2h0c19wdW5jdHVhbC50cyIsIi4uL3NyYy9zeXMtZXJyLnRzIiwiLi4vc3JjL21pc2MvZGVmZXJyZWQtcmVsZWFzZS50cyIsIi4uL3NyYy9jb3JlL2dsdGYtYXNzZXQtYmFzZS50cyIsIi4uL3NyYy9nbHRmLWFzc2V0LW9wdGlvbnMudHMiLCIuLi9zcmMvY29yZS9nbHRmLWFzc2V0LWNvcmUudHMiLCIuLi9zcmMvY29yZS9nbHRmLWNvbnRleHQtZmNjLnRzIiwiLi4vc3JjL2NvcmUvZ2x0Zi1hc3NldC1pbnRlcm5hbC50cyIsIi4uL3NyYy9nbHRmLWFzc2V0LnRzIiwiLi4vc3JjL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKipcclxuQ29weXJpZ2h0IChjKSBNaWNyb3NvZnQgQ29ycG9yYXRpb24uXHJcblxyXG5QZXJtaXNzaW9uIHRvIHVzZSwgY29weSwgbW9kaWZ5LCBhbmQvb3IgZGlzdHJpYnV0ZSB0aGlzIHNvZnR3YXJlIGZvciBhbnlcclxucHVycG9zZSB3aXRoIG9yIHdpdGhvdXQgZmVlIGlzIGhlcmVieSBncmFudGVkLlxyXG5cclxuVEhFIFNPRlRXQVJFIElTIFBST1ZJREVEIFwiQVMgSVNcIiBBTkQgVEhFIEFVVEhPUiBESVNDTEFJTVMgQUxMIFdBUlJBTlRJRVMgV0lUSFxyXG5SRUdBUkQgVE8gVEhJUyBTT0ZUV0FSRSBJTkNMVURJTkcgQUxMIElNUExJRUQgV0FSUkFOVElFUyBPRiBNRVJDSEFOVEFCSUxJVFlcclxuQU5EIEZJVE5FU1MuIElOIE5PIEVWRU5UIFNIQUxMIFRIRSBBVVRIT1IgQkUgTElBQkxFIEZPUiBBTlkgU1BFQ0lBTCwgRElSRUNULFxyXG5JTkRJUkVDVCwgT1IgQ09OU0VRVUVOVElBTCBEQU1BR0VTIE9SIEFOWSBEQU1BR0VTIFdIQVRTT0VWRVIgUkVTVUxUSU5HIEZST01cclxuTE9TUyBPRiBVU0UsIERBVEEgT1IgUFJPRklUUywgV0hFVEhFUiBJTiBBTiBBQ1RJT04gT0YgQ09OVFJBQ1QsIE5FR0xJR0VOQ0UgT1JcclxuT1RIRVIgVE9SVElPVVMgQUNUSU9OLCBBUklTSU5HIE9VVCBPRiBPUiBJTiBDT05ORUNUSU9OIFdJVEggVEhFIFVTRSBPUlxyXG5QRVJGT1JNQU5DRSBPRiBUSElTIFNPRlRXQVJFLlxyXG4qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiAqL1xyXG4vKiBnbG9iYWwgUmVmbGVjdCwgUHJvbWlzZSwgU3VwcHJlc3NlZEVycm9yLCBTeW1ib2wgKi9cclxuXHJcbnZhciBleHRlbmRTdGF0aWNzID0gZnVuY3Rpb24oZCwgYikge1xyXG4gICAgZXh0ZW5kU3RhdGljcyA9IE9iamVjdC5zZXRQcm90b3R5cGVPZiB8fFxyXG4gICAgICAgICh7IF9fcHJvdG9fXzogW10gfSBpbnN0YW5jZW9mIEFycmF5ICYmIGZ1bmN0aW9uIChkLCBiKSB7IGQuX19wcm90b19fID0gYjsgfSkgfHxcclxuICAgICAgICBmdW5jdGlvbiAoZCwgYikgeyBmb3IgKHZhciBwIGluIGIpIGlmIChPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5LmNhbGwoYiwgcCkpIGRbcF0gPSBiW3BdOyB9O1xyXG4gICAgcmV0dXJuIGV4dGVuZFN0YXRpY3MoZCwgYik7XHJcbn07XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gX19leHRlbmRzKGQsIGIpIHtcclxuICAgIGlmICh0eXBlb2YgYiAhPT0gXCJmdW5jdGlvblwiICYmIGIgIT09IG51bGwpXHJcbiAgICAgICAgdGhyb3cgbmV3IFR5cGVFcnJvcihcIkNsYXNzIGV4dGVuZHMgdmFsdWUgXCIgKyBTdHJpbmcoYikgKyBcIiBpcyBub3QgYSBjb25zdHJ1Y3RvciBvciBudWxsXCIpO1xyXG4gICAgZXh0ZW5kU3RhdGljcyhkLCBiKTtcclxuICAgIGZ1bmN0aW9uIF9fKCkgeyB0aGlzLmNvbnN0cnVjdG9yID0gZDsgfVxyXG4gICAgZC5wcm90b3R5cGUgPSBiID09PSBudWxsID8gT2JqZWN0LmNyZWF0ZShiKSA6IChfXy5wcm90b3R5cGUgPSBiLnByb3RvdHlwZSwgbmV3IF9fKCkpO1xyXG59XHJcblxyXG5leHBvcnQgdmFyIF9fYXNzaWduID0gZnVuY3Rpb24oKSB7XHJcbiAgICBfX2Fzc2lnbiA9IE9iamVjdC5hc3NpZ24gfHwgZnVuY3Rpb24gX19hc3NpZ24odCkge1xyXG4gICAgICAgIGZvciAodmFyIHMsIGkgPSAxLCBuID0gYXJndW1lbnRzLmxlbmd0aDsgaSA8IG47IGkrKykge1xyXG4gICAgICAgICAgICBzID0gYXJndW1lbnRzW2ldO1xyXG4gICAgICAgICAgICBmb3IgKHZhciBwIGluIHMpIGlmIChPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5LmNhbGwocywgcCkpIHRbcF0gPSBzW3BdO1xyXG4gICAgICAgIH1cclxuICAgICAgICByZXR1cm4gdDtcclxuICAgIH1cclxuICAgIHJldHVybiBfX2Fzc2lnbi5hcHBseSh0aGlzLCBhcmd1bWVudHMpO1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gX19yZXN0KHMsIGUpIHtcclxuICAgIHZhciB0ID0ge307XHJcbiAgICBmb3IgKHZhciBwIGluIHMpIGlmIChPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5LmNhbGwocywgcCkgJiYgZS5pbmRleE9mKHApIDwgMClcclxuICAgICAgICB0W3BdID0gc1twXTtcclxuICAgIGlmIChzICE9IG51bGwgJiYgdHlwZW9mIE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMgPT09IFwiZnVuY3Rpb25cIilcclxuICAgICAgICBmb3IgKHZhciBpID0gMCwgcCA9IE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMocyk7IGkgPCBwLmxlbmd0aDsgaSsrKSB7XHJcbiAgICAgICAgICAgIGlmIChlLmluZGV4T2YocFtpXSkgPCAwICYmIE9iamVjdC5wcm90b3R5cGUucHJvcGVydHlJc0VudW1lcmFibGUuY2FsbChzLCBwW2ldKSlcclxuICAgICAgICAgICAgICAgIHRbcFtpXV0gPSBzW3BbaV1dO1xyXG4gICAgICAgIH1cclxuICAgIHJldHVybiB0O1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gX19kZWNvcmF0ZShkZWNvcmF0b3JzLCB0YXJnZXQsIGtleSwgZGVzYykge1xyXG4gICAgdmFyIGMgPSBhcmd1bWVudHMubGVuZ3RoLCByID0gYyA8IDMgPyB0YXJnZXQgOiBkZXNjID09PSBudWxsID8gZGVzYyA9IE9iamVjdC5nZXRPd25Qcm9wZXJ0eURlc2NyaXB0b3IodGFyZ2V0LCBrZXkpIDogZGVzYywgZDtcclxuICAgIGlmICh0eXBlb2YgUmVmbGVjdCA9PT0gXCJvYmplY3RcIiAmJiB0eXBlb2YgUmVmbGVjdC5kZWNvcmF0ZSA9PT0gXCJmdW5jdGlvblwiKSByID0gUmVmbGVjdC5kZWNvcmF0ZShkZWNvcmF0b3JzLCB0YXJnZXQsIGtleSwgZGVzYyk7XHJcbiAgICBlbHNlIGZvciAodmFyIGkgPSBkZWNvcmF0b3JzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSBpZiAoZCA9IGRlY29yYXRvcnNbaV0pIHIgPSAoYyA8IDMgPyBkKHIpIDogYyA+IDMgPyBkKHRhcmdldCwga2V5LCByKSA6IGQodGFyZ2V0LCBrZXkpKSB8fCByO1xyXG4gICAgcmV0dXJuIGMgPiAzICYmIHIgJiYgT2JqZWN0LmRlZmluZVByb3BlcnR5KHRhcmdldCwga2V5LCByKSwgcjtcclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIF9fcGFyYW0ocGFyYW1JbmRleCwgZGVjb3JhdG9yKSB7XHJcbiAgICByZXR1cm4gZnVuY3Rpb24gKHRhcmdldCwga2V5KSB7IGRlY29yYXRvcih0YXJnZXQsIGtleSwgcGFyYW1JbmRleCk7IH1cclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIF9fZXNEZWNvcmF0ZShjdG9yLCBkZXNjcmlwdG9ySW4sIGRlY29yYXRvcnMsIGNvbnRleHRJbiwgaW5pdGlhbGl6ZXJzLCBleHRyYUluaXRpYWxpemVycykge1xyXG4gICAgZnVuY3Rpb24gYWNjZXB0KGYpIHsgaWYgKGYgIT09IHZvaWQgMCAmJiB0eXBlb2YgZiAhPT0gXCJmdW5jdGlvblwiKSB0aHJvdyBuZXcgVHlwZUVycm9yKFwiRnVuY3Rpb24gZXhwZWN0ZWRcIik7IHJldHVybiBmOyB9XHJcbiAgICB2YXIga2luZCA9IGNvbnRleHRJbi5raW5kLCBrZXkgPSBraW5kID09PSBcImdldHRlclwiID8gXCJnZXRcIiA6IGtpbmQgPT09IFwic2V0dGVyXCIgPyBcInNldFwiIDogXCJ2YWx1ZVwiO1xyXG4gICAgdmFyIHRhcmdldCA9ICFkZXNjcmlwdG9ySW4gJiYgY3RvciA/IGNvbnRleHRJbltcInN0YXRpY1wiXSA/IGN0b3IgOiBjdG9yLnByb3RvdHlwZSA6IG51bGw7XHJcbiAgICB2YXIgZGVzY3JpcHRvciA9IGRlc2NyaXB0b3JJbiB8fCAodGFyZ2V0ID8gT2JqZWN0LmdldE93blByb3BlcnR5RGVzY3JpcHRvcih0YXJnZXQsIGNvbnRleHRJbi5uYW1lKSA6IHt9KTtcclxuICAgIHZhciBfLCBkb25lID0gZmFsc2U7XHJcbiAgICBmb3IgKHZhciBpID0gZGVjb3JhdG9ycy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xyXG4gICAgICAgIHZhciBjb250ZXh0ID0ge307XHJcbiAgICAgICAgZm9yICh2YXIgcCBpbiBjb250ZXh0SW4pIGNvbnRleHRbcF0gPSBwID09PSBcImFjY2Vzc1wiID8ge30gOiBjb250ZXh0SW5bcF07XHJcbiAgICAgICAgZm9yICh2YXIgcCBpbiBjb250ZXh0SW4uYWNjZXNzKSBjb250ZXh0LmFjY2Vzc1twXSA9IGNvbnRleHRJbi5hY2Nlc3NbcF07XHJcbiAgICAgICAgY29udGV4dC5hZGRJbml0aWFsaXplciA9IGZ1bmN0aW9uIChmKSB7IGlmIChkb25lKSB0aHJvdyBuZXcgVHlwZUVycm9yKFwiQ2Fubm90IGFkZCBpbml0aWFsaXplcnMgYWZ0ZXIgZGVjb3JhdGlvbiBoYXMgY29tcGxldGVkXCIpOyBleHRyYUluaXRpYWxpemVycy5wdXNoKGFjY2VwdChmIHx8IG51bGwpKTsgfTtcclxuICAgICAgICB2YXIgcmVzdWx0ID0gKDAsIGRlY29yYXRvcnNbaV0pKGtpbmQgPT09IFwiYWNjZXNzb3JcIiA/IHsgZ2V0OiBkZXNjcmlwdG9yLmdldCwgc2V0OiBkZXNjcmlwdG9yLnNldCB9IDogZGVzY3JpcHRvcltrZXldLCBjb250ZXh0KTtcclxuICAgICAgICBpZiAoa2luZCA9PT0gXCJhY2Nlc3NvclwiKSB7XHJcbiAgICAgICAgICAgIGlmIChyZXN1bHQgPT09IHZvaWQgMCkgY29udGludWU7XHJcbiAgICAgICAgICAgIGlmIChyZXN1bHQgPT09IG51bGwgfHwgdHlwZW9mIHJlc3VsdCAhPT0gXCJvYmplY3RcIikgdGhyb3cgbmV3IFR5cGVFcnJvcihcIk9iamVjdCBleHBlY3RlZFwiKTtcclxuICAgICAgICAgICAgaWYgKF8gPSBhY2NlcHQocmVzdWx0LmdldCkpIGRlc2NyaXB0b3IuZ2V0ID0gXztcclxuICAgICAgICAgICAgaWYgKF8gPSBhY2NlcHQocmVzdWx0LnNldCkpIGRlc2NyaXB0b3Iuc2V0ID0gXztcclxuICAgICAgICAgICAgaWYgKF8gPSBhY2NlcHQocmVzdWx0LmluaXQpKSBpbml0aWFsaXplcnMudW5zaGlmdChfKTtcclxuICAgICAgICB9XHJcbiAgICAgICAgZWxzZSBpZiAoXyA9IGFjY2VwdChyZXN1bHQpKSB7XHJcbiAgICAgICAgICAgIGlmIChraW5kID09PSBcImZpZWxkXCIpIGluaXRpYWxpemVycy51bnNoaWZ0KF8pO1xyXG4gICAgICAgICAgICBlbHNlIGRlc2NyaXB0b3Jba2V5XSA9IF87XHJcbiAgICAgICAgfVxyXG4gICAgfVxyXG4gICAgaWYgKHRhcmdldCkgT2JqZWN0LmRlZmluZVByb3BlcnR5KHRhcmdldCwgY29udGV4dEluLm5hbWUsIGRlc2NyaXB0b3IpO1xyXG4gICAgZG9uZSA9IHRydWU7XHJcbn07XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gX19ydW5Jbml0aWFsaXplcnModGhpc0FyZywgaW5pdGlhbGl6ZXJzLCB2YWx1ZSkge1xyXG4gICAgdmFyIHVzZVZhbHVlID0gYXJndW1lbnRzLmxlbmd0aCA+IDI7XHJcbiAgICBmb3IgKHZhciBpID0gMDsgaSA8IGluaXRpYWxpemVycy5sZW5ndGg7IGkrKykge1xyXG4gICAgICAgIHZhbHVlID0gdXNlVmFsdWUgPyBpbml0aWFsaXplcnNbaV0uY2FsbCh0aGlzQXJnLCB2YWx1ZSkgOiBpbml0aWFsaXplcnNbaV0uY2FsbCh0aGlzQXJnKTtcclxuICAgIH1cclxuICAgIHJldHVybiB1c2VWYWx1ZSA/IHZhbHVlIDogdm9pZCAwO1xyXG59O1xyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIF9fcHJvcEtleSh4KSB7XHJcbiAgICByZXR1cm4gdHlwZW9mIHggPT09IFwic3ltYm9sXCIgPyB4IDogXCJcIi5jb25jYXQoeCk7XHJcbn07XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gX19zZXRGdW5jdGlvbk5hbWUoZiwgbmFtZSwgcHJlZml4KSB7XHJcbiAgICBpZiAodHlwZW9mIG5hbWUgPT09IFwic3ltYm9sXCIpIG5hbWUgPSBuYW1lLmRlc2NyaXB0aW9uID8gXCJbXCIuY29uY2F0KG5hbWUuZGVzY3JpcHRpb24sIFwiXVwiKSA6IFwiXCI7XHJcbiAgICByZXR1cm4gT2JqZWN0LmRlZmluZVByb3BlcnR5KGYsIFwibmFtZVwiLCB7IGNvbmZpZ3VyYWJsZTogdHJ1ZSwgdmFsdWU6IHByZWZpeCA/IFwiXCIuY29uY2F0KHByZWZpeCwgXCIgXCIsIG5hbWUpIDogbmFtZSB9KTtcclxufTtcclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBfX21ldGFkYXRhKG1ldGFkYXRhS2V5LCBtZXRhZGF0YVZhbHVlKSB7XHJcbiAgICBpZiAodHlwZW9mIFJlZmxlY3QgPT09IFwib2JqZWN0XCIgJiYgdHlwZW9mIFJlZmxlY3QubWV0YWRhdGEgPT09IFwiZnVuY3Rpb25cIikgcmV0dXJuIFJlZmxlY3QubWV0YWRhdGEobWV0YWRhdGFLZXksIG1ldGFkYXRhVmFsdWUpO1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gX19hd2FpdGVyKHRoaXNBcmcsIF9hcmd1bWVudHMsIFAsIGdlbmVyYXRvcikge1xyXG4gICAgZnVuY3Rpb24gYWRvcHQodmFsdWUpIHsgcmV0dXJuIHZhbHVlIGluc3RhbmNlb2YgUCA/IHZhbHVlIDogbmV3IFAoZnVuY3Rpb24gKHJlc29sdmUpIHsgcmVzb2x2ZSh2YWx1ZSk7IH0pOyB9XHJcbiAgICByZXR1cm4gbmV3IChQIHx8IChQID0gUHJvbWlzZSkpKGZ1bmN0aW9uIChyZXNvbHZlLCByZWplY3QpIHtcclxuICAgICAgICBmdW5jdGlvbiBmdWxmaWxsZWQodmFsdWUpIHsgdHJ5IHsgc3RlcChnZW5lcmF0b3IubmV4dCh2YWx1ZSkpOyB9IGNhdGNoIChlKSB7IHJlamVjdChlKTsgfSB9XHJcbiAgICAgICAgZnVuY3Rpb24gcmVqZWN0ZWQodmFsdWUpIHsgdHJ5IHsgc3RlcChnZW5lcmF0b3JbXCJ0aHJvd1wiXSh2YWx1ZSkpOyB9IGNhdGNoIChlKSB7IHJlamVjdChlKTsgfSB9XHJcbiAgICAgICAgZnVuY3Rpb24gc3RlcChyZXN1bHQpIHsgcmVzdWx0LmRvbmUgPyByZXNvbHZlKHJlc3VsdC52YWx1ZSkgOiBhZG9wdChyZXN1bHQudmFsdWUpLnRoZW4oZnVsZmlsbGVkLCByZWplY3RlZCk7IH1cclxuICAgICAgICBzdGVwKChnZW5lcmF0b3IgPSBnZW5lcmF0b3IuYXBwbHkodGhpc0FyZywgX2FyZ3VtZW50cyB8fCBbXSkpLm5leHQoKSk7XHJcbiAgICB9KTtcclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIF9fZ2VuZXJhdG9yKHRoaXNBcmcsIGJvZHkpIHtcclxuICAgIHZhciBfID0geyBsYWJlbDogMCwgc2VudDogZnVuY3Rpb24oKSB7IGlmICh0WzBdICYgMSkgdGhyb3cgdFsxXTsgcmV0dXJuIHRbMV07IH0sIHRyeXM6IFtdLCBvcHM6IFtdIH0sIGYsIHksIHQsIGc7XHJcbiAgICByZXR1cm4gZyA9IHsgbmV4dDogdmVyYigwKSwgXCJ0aHJvd1wiOiB2ZXJiKDEpLCBcInJldHVyblwiOiB2ZXJiKDIpIH0sIHR5cGVvZiBTeW1ib2wgPT09IFwiZnVuY3Rpb25cIiAmJiAoZ1tTeW1ib2wuaXRlcmF0b3JdID0gZnVuY3Rpb24oKSB7IHJldHVybiB0aGlzOyB9KSwgZztcclxuICAgIGZ1bmN0aW9uIHZlcmIobikgeyByZXR1cm4gZnVuY3Rpb24gKHYpIHsgcmV0dXJuIHN0ZXAoW24sIHZdKTsgfTsgfVxyXG4gICAgZnVuY3Rpb24gc3RlcChvcCkge1xyXG4gICAgICAgIGlmIChmKSB0aHJvdyBuZXcgVHlwZUVycm9yKFwiR2VuZXJhdG9yIGlzIGFscmVhZHkgZXhlY3V0aW5nLlwiKTtcclxuICAgICAgICB3aGlsZSAoZyAmJiAoZyA9IDAsIG9wWzBdICYmIChfID0gMCkpLCBfKSB0cnkge1xyXG4gICAgICAgICAgICBpZiAoZiA9IDEsIHkgJiYgKHQgPSBvcFswXSAmIDIgPyB5W1wicmV0dXJuXCJdIDogb3BbMF0gPyB5W1widGhyb3dcIl0gfHwgKCh0ID0geVtcInJldHVyblwiXSkgJiYgdC5jYWxsKHkpLCAwKSA6IHkubmV4dCkgJiYgISh0ID0gdC5jYWxsKHksIG9wWzFdKSkuZG9uZSkgcmV0dXJuIHQ7XHJcbiAgICAgICAgICAgIGlmICh5ID0gMCwgdCkgb3AgPSBbb3BbMF0gJiAyLCB0LnZhbHVlXTtcclxuICAgICAgICAgICAgc3dpdGNoIChvcFswXSkge1xyXG4gICAgICAgICAgICAgICAgY2FzZSAwOiBjYXNlIDE6IHQgPSBvcDsgYnJlYWs7XHJcbiAgICAgICAgICAgICAgICBjYXNlIDQ6IF8ubGFiZWwrKzsgcmV0dXJuIHsgdmFsdWU6IG9wWzFdLCBkb25lOiBmYWxzZSB9O1xyXG4gICAgICAgICAgICAgICAgY2FzZSA1OiBfLmxhYmVsKys7IHkgPSBvcFsxXTsgb3AgPSBbMF07IGNvbnRpbnVlO1xyXG4gICAgICAgICAgICAgICAgY2FzZSA3OiBvcCA9IF8ub3BzLnBvcCgpOyBfLnRyeXMucG9wKCk7IGNvbnRpbnVlO1xyXG4gICAgICAgICAgICAgICAgZGVmYXVsdDpcclxuICAgICAgICAgICAgICAgICAgICBpZiAoISh0ID0gXy50cnlzLCB0ID0gdC5sZW5ndGggPiAwICYmIHRbdC5sZW5ndGggLSAxXSkgJiYgKG9wWzBdID09PSA2IHx8IG9wWzBdID09PSAyKSkgeyBfID0gMDsgY29udGludWU7IH1cclxuICAgICAgICAgICAgICAgICAgICBpZiAob3BbMF0gPT09IDMgJiYgKCF0IHx8IChvcFsxXSA+IHRbMF0gJiYgb3BbMV0gPCB0WzNdKSkpIHsgXy5sYWJlbCA9IG9wWzFdOyBicmVhazsgfVxyXG4gICAgICAgICAgICAgICAgICAgIGlmIChvcFswXSA9PT0gNiAmJiBfLmxhYmVsIDwgdFsxXSkgeyBfLmxhYmVsID0gdFsxXTsgdCA9IG9wOyBicmVhazsgfVxyXG4gICAgICAgICAgICAgICAgICAgIGlmICh0ICYmIF8ubGFiZWwgPCB0WzJdKSB7IF8ubGFiZWwgPSB0WzJdOyBfLm9wcy5wdXNoKG9wKTsgYnJlYWs7IH1cclxuICAgICAgICAgICAgICAgICAgICBpZiAodFsyXSkgXy5vcHMucG9wKCk7XHJcbiAgICAgICAgICAgICAgICAgICAgXy50cnlzLnBvcCgpOyBjb250aW51ZTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICBvcCA9IGJvZHkuY2FsbCh0aGlzQXJnLCBfKTtcclxuICAgICAgICB9IGNhdGNoIChlKSB7IG9wID0gWzYsIGVdOyB5ID0gMDsgfSBmaW5hbGx5IHsgZiA9IHQgPSAwOyB9XHJcbiAgICAgICAgaWYgKG9wWzBdICYgNSkgdGhyb3cgb3BbMV07IHJldHVybiB7IHZhbHVlOiBvcFswXSA/IG9wWzFdIDogdm9pZCAwLCBkb25lOiB0cnVlIH07XHJcbiAgICB9XHJcbn1cclxuXHJcbmV4cG9ydCB2YXIgX19jcmVhdGVCaW5kaW5nID0gT2JqZWN0LmNyZWF0ZSA/IChmdW5jdGlvbihvLCBtLCBrLCBrMikge1xyXG4gICAgaWYgKGsyID09PSB1bmRlZmluZWQpIGsyID0gaztcclxuICAgIHZhciBkZXNjID0gT2JqZWN0LmdldE93blByb3BlcnR5RGVzY3JpcHRvcihtLCBrKTtcclxuICAgIGlmICghZGVzYyB8fCAoXCJnZXRcIiBpbiBkZXNjID8gIW0uX19lc01vZHVsZSA6IGRlc2Mud3JpdGFibGUgfHwgZGVzYy5jb25maWd1cmFibGUpKSB7XHJcbiAgICAgICAgZGVzYyA9IHsgZW51bWVyYWJsZTogdHJ1ZSwgZ2V0OiBmdW5jdGlvbigpIHsgcmV0dXJuIG1ba107IH0gfTtcclxuICAgIH1cclxuICAgIE9iamVjdC5kZWZpbmVQcm9wZXJ0eShvLCBrMiwgZGVzYyk7XHJcbn0pIDogKGZ1bmN0aW9uKG8sIG0sIGssIGsyKSB7XHJcbiAgICBpZiAoazIgPT09IHVuZGVmaW5lZCkgazIgPSBrO1xyXG4gICAgb1trMl0gPSBtW2tdO1xyXG59KTtcclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBfX2V4cG9ydFN0YXIobSwgbykge1xyXG4gICAgZm9yICh2YXIgcCBpbiBtKSBpZiAocCAhPT0gXCJkZWZhdWx0XCIgJiYgIU9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbChvLCBwKSkgX19jcmVhdGVCaW5kaW5nKG8sIG0sIHApO1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gX192YWx1ZXMobykge1xyXG4gICAgdmFyIHMgPSB0eXBlb2YgU3ltYm9sID09PSBcImZ1bmN0aW9uXCIgJiYgU3ltYm9sLml0ZXJhdG9yLCBtID0gcyAmJiBvW3NdLCBpID0gMDtcclxuICAgIGlmIChtKSByZXR1cm4gbS5jYWxsKG8pO1xyXG4gICAgaWYgKG8gJiYgdHlwZW9mIG8ubGVuZ3RoID09PSBcIm51bWJlclwiKSByZXR1cm4ge1xyXG4gICAgICAgIG5leHQ6IGZ1bmN0aW9uICgpIHtcclxuICAgICAgICAgICAgaWYgKG8gJiYgaSA+PSBvLmxlbmd0aCkgbyA9IHZvaWQgMDtcclxuICAgICAgICAgICAgcmV0dXJuIHsgdmFsdWU6IG8gJiYgb1tpKytdLCBkb25lOiAhbyB9O1xyXG4gICAgICAgIH1cclxuICAgIH07XHJcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKHMgPyBcIk9iamVjdCBpcyBub3QgaXRlcmFibGUuXCIgOiBcIlN5bWJvbC5pdGVyYXRvciBpcyBub3QgZGVmaW5lZC5cIik7XHJcbn1cclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBfX3JlYWQobywgbikge1xyXG4gICAgdmFyIG0gPSB0eXBlb2YgU3ltYm9sID09PSBcImZ1bmN0aW9uXCIgJiYgb1tTeW1ib2wuaXRlcmF0b3JdO1xyXG4gICAgaWYgKCFtKSByZXR1cm4gbztcclxuICAgIHZhciBpID0gbS5jYWxsKG8pLCByLCBhciA9IFtdLCBlO1xyXG4gICAgdHJ5IHtcclxuICAgICAgICB3aGlsZSAoKG4gPT09IHZvaWQgMCB8fCBuLS0gPiAwKSAmJiAhKHIgPSBpLm5leHQoKSkuZG9uZSkgYXIucHVzaChyLnZhbHVlKTtcclxuICAgIH1cclxuICAgIGNhdGNoIChlcnJvcikgeyBlID0geyBlcnJvcjogZXJyb3IgfTsgfVxyXG4gICAgZmluYWxseSB7XHJcbiAgICAgICAgdHJ5IHtcclxuICAgICAgICAgICAgaWYgKHIgJiYgIXIuZG9uZSAmJiAobSA9IGlbXCJyZXR1cm5cIl0pKSBtLmNhbGwoaSk7XHJcbiAgICAgICAgfVxyXG4gICAgICAgIGZpbmFsbHkgeyBpZiAoZSkgdGhyb3cgZS5lcnJvcjsgfVxyXG4gICAgfVxyXG4gICAgcmV0dXJuIGFyO1xyXG59XHJcblxyXG4vKiogQGRlcHJlY2F0ZWQgKi9cclxuZXhwb3J0IGZ1bmN0aW9uIF9fc3ByZWFkKCkge1xyXG4gICAgZm9yICh2YXIgYXIgPSBbXSwgaSA9IDA7IGkgPCBhcmd1bWVudHMubGVuZ3RoOyBpKyspXHJcbiAgICAgICAgYXIgPSBhci5jb25jYXQoX19yZWFkKGFyZ3VtZW50c1tpXSkpO1xyXG4gICAgcmV0dXJuIGFyO1xyXG59XHJcblxyXG4vKiogQGRlcHJlY2F0ZWQgKi9cclxuZXhwb3J0IGZ1bmN0aW9uIF9fc3ByZWFkQXJyYXlzKCkge1xyXG4gICAgZm9yICh2YXIgcyA9IDAsIGkgPSAwLCBpbCA9IGFyZ3VtZW50cy5sZW5ndGg7IGkgPCBpbDsgaSsrKSBzICs9IGFyZ3VtZW50c1tpXS5sZW5ndGg7XHJcbiAgICBmb3IgKHZhciByID0gQXJyYXkocyksIGsgPSAwLCBpID0gMDsgaSA8IGlsOyBpKyspXHJcbiAgICAgICAgZm9yICh2YXIgYSA9IGFyZ3VtZW50c1tpXSwgaiA9IDAsIGpsID0gYS5sZW5ndGg7IGogPCBqbDsgaisrLCBrKyspXHJcbiAgICAgICAgICAgIHJba10gPSBhW2pdO1xyXG4gICAgcmV0dXJuIHI7XHJcbn1cclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBfX3NwcmVhZEFycmF5KHRvLCBmcm9tLCBwYWNrKSB7XHJcbiAgICBpZiAocGFjayB8fCBhcmd1bWVudHMubGVuZ3RoID09PSAyKSBmb3IgKHZhciBpID0gMCwgbCA9IGZyb20ubGVuZ3RoLCBhcjsgaSA8IGw7IGkrKykge1xyXG4gICAgICAgIGlmIChhciB8fCAhKGkgaW4gZnJvbSkpIHtcclxuICAgICAgICAgICAgaWYgKCFhcikgYXIgPSBBcnJheS5wcm90b3R5cGUuc2xpY2UuY2FsbChmcm9tLCAwLCBpKTtcclxuICAgICAgICAgICAgYXJbaV0gPSBmcm9tW2ldO1xyXG4gICAgICAgIH1cclxuICAgIH1cclxuICAgIHJldHVybiB0by5jb25jYXQoYXIgfHwgQXJyYXkucHJvdG90eXBlLnNsaWNlLmNhbGwoZnJvbSkpO1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gX19hd2FpdCh2KSB7XHJcbiAgICByZXR1cm4gdGhpcyBpbnN0YW5jZW9mIF9fYXdhaXQgPyAodGhpcy52ID0gdiwgdGhpcykgOiBuZXcgX19hd2FpdCh2KTtcclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIF9fYXN5bmNHZW5lcmF0b3IodGhpc0FyZywgX2FyZ3VtZW50cywgZ2VuZXJhdG9yKSB7XHJcbiAgICBpZiAoIVN5bWJvbC5hc3luY0l0ZXJhdG9yKSB0aHJvdyBuZXcgVHlwZUVycm9yKFwiU3ltYm9sLmFzeW5jSXRlcmF0b3IgaXMgbm90IGRlZmluZWQuXCIpO1xyXG4gICAgdmFyIGcgPSBnZW5lcmF0b3IuYXBwbHkodGhpc0FyZywgX2FyZ3VtZW50cyB8fCBbXSksIGksIHEgPSBbXTtcclxuICAgIHJldHVybiBpID0ge30sIHZlcmIoXCJuZXh0XCIpLCB2ZXJiKFwidGhyb3dcIiksIHZlcmIoXCJyZXR1cm5cIiwgYXdhaXRSZXR1cm4pLCBpW1N5bWJvbC5hc3luY0l0ZXJhdG9yXSA9IGZ1bmN0aW9uICgpIHsgcmV0dXJuIHRoaXM7IH0sIGk7XHJcbiAgICBmdW5jdGlvbiBhd2FpdFJldHVybihmKSB7IHJldHVybiBmdW5jdGlvbiAodikgeyByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKHYpLnRoZW4oZiwgcmVqZWN0KTsgfTsgfVxyXG4gICAgZnVuY3Rpb24gdmVyYihuLCBmKSB7IGlmIChnW25dKSB7IGlbbl0gPSBmdW5jdGlvbiAodikgeyByZXR1cm4gbmV3IFByb21pc2UoZnVuY3Rpb24gKGEsIGIpIHsgcS5wdXNoKFtuLCB2LCBhLCBiXSkgPiAxIHx8IHJlc3VtZShuLCB2KTsgfSk7IH07IGlmIChmKSBpW25dID0gZihpW25dKTsgfSB9XHJcbiAgICBmdW5jdGlvbiByZXN1bWUobiwgdikgeyB0cnkgeyBzdGVwKGdbbl0odikpOyB9IGNhdGNoIChlKSB7IHNldHRsZShxWzBdWzNdLCBlKTsgfSB9XHJcbiAgICBmdW5jdGlvbiBzdGVwKHIpIHsgci52YWx1ZSBpbnN0YW5jZW9mIF9fYXdhaXQgPyBQcm9taXNlLnJlc29sdmUoci52YWx1ZS52KS50aGVuKGZ1bGZpbGwsIHJlamVjdCkgOiBzZXR0bGUocVswXVsyXSwgcik7IH1cclxuICAgIGZ1bmN0aW9uIGZ1bGZpbGwodmFsdWUpIHsgcmVzdW1lKFwibmV4dFwiLCB2YWx1ZSk7IH1cclxuICAgIGZ1bmN0aW9uIHJlamVjdCh2YWx1ZSkgeyByZXN1bWUoXCJ0aHJvd1wiLCB2YWx1ZSk7IH1cclxuICAgIGZ1bmN0aW9uIHNldHRsZShmLCB2KSB7IGlmIChmKHYpLCBxLnNoaWZ0KCksIHEubGVuZ3RoKSByZXN1bWUocVswXVswXSwgcVswXVsxXSk7IH1cclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIF9fYXN5bmNEZWxlZ2F0b3Iobykge1xyXG4gICAgdmFyIGksIHA7XHJcbiAgICByZXR1cm4gaSA9IHt9LCB2ZXJiKFwibmV4dFwiKSwgdmVyYihcInRocm93XCIsIGZ1bmN0aW9uIChlKSB7IHRocm93IGU7IH0pLCB2ZXJiKFwicmV0dXJuXCIpLCBpW1N5bWJvbC5pdGVyYXRvcl0gPSBmdW5jdGlvbiAoKSB7IHJldHVybiB0aGlzOyB9LCBpO1xyXG4gICAgZnVuY3Rpb24gdmVyYihuLCBmKSB7IGlbbl0gPSBvW25dID8gZnVuY3Rpb24gKHYpIHsgcmV0dXJuIChwID0gIXApID8geyB2YWx1ZTogX19hd2FpdChvW25dKHYpKSwgZG9uZTogZmFsc2UgfSA6IGYgPyBmKHYpIDogdjsgfSA6IGY7IH1cclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIF9fYXN5bmNWYWx1ZXMobykge1xyXG4gICAgaWYgKCFTeW1ib2wuYXN5bmNJdGVyYXRvcikgdGhyb3cgbmV3IFR5cGVFcnJvcihcIlN5bWJvbC5hc3luY0l0ZXJhdG9yIGlzIG5vdCBkZWZpbmVkLlwiKTtcclxuICAgIHZhciBtID0gb1tTeW1ib2wuYXN5bmNJdGVyYXRvcl0sIGk7XHJcbiAgICByZXR1cm4gbSA/IG0uY2FsbChvKSA6IChvID0gdHlwZW9mIF9fdmFsdWVzID09PSBcImZ1bmN0aW9uXCIgPyBfX3ZhbHVlcyhvKSA6IG9bU3ltYm9sLml0ZXJhdG9yXSgpLCBpID0ge30sIHZlcmIoXCJuZXh0XCIpLCB2ZXJiKFwidGhyb3dcIiksIHZlcmIoXCJyZXR1cm5cIiksIGlbU3ltYm9sLmFzeW5jSXRlcmF0b3JdID0gZnVuY3Rpb24gKCkgeyByZXR1cm4gdGhpczsgfSwgaSk7XHJcbiAgICBmdW5jdGlvbiB2ZXJiKG4pIHsgaVtuXSA9IG9bbl0gJiYgZnVuY3Rpb24gKHYpIHsgcmV0dXJuIG5ldyBQcm9taXNlKGZ1bmN0aW9uIChyZXNvbHZlLCByZWplY3QpIHsgdiA9IG9bbl0odiksIHNldHRsZShyZXNvbHZlLCByZWplY3QsIHYuZG9uZSwgdi52YWx1ZSk7IH0pOyB9OyB9XHJcbiAgICBmdW5jdGlvbiBzZXR0bGUocmVzb2x2ZSwgcmVqZWN0LCBkLCB2KSB7IFByb21pc2UucmVzb2x2ZSh2KS50aGVuKGZ1bmN0aW9uKHYpIHsgcmVzb2x2ZSh7IHZhbHVlOiB2LCBkb25lOiBkIH0pOyB9LCByZWplY3QpOyB9XHJcbn1cclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBfX21ha2VUZW1wbGF0ZU9iamVjdChjb29rZWQsIHJhdykge1xyXG4gICAgaWYgKE9iamVjdC5kZWZpbmVQcm9wZXJ0eSkgeyBPYmplY3QuZGVmaW5lUHJvcGVydHkoY29va2VkLCBcInJhd1wiLCB7IHZhbHVlOiByYXcgfSk7IH0gZWxzZSB7IGNvb2tlZC5yYXcgPSByYXc7IH1cclxuICAgIHJldHVybiBjb29rZWQ7XHJcbn07XHJcblxyXG52YXIgX19zZXRNb2R1bGVEZWZhdWx0ID0gT2JqZWN0LmNyZWF0ZSA/IChmdW5jdGlvbihvLCB2KSB7XHJcbiAgICBPYmplY3QuZGVmaW5lUHJvcGVydHkobywgXCJkZWZhdWx0XCIsIHsgZW51bWVyYWJsZTogdHJ1ZSwgdmFsdWU6IHYgfSk7XHJcbn0pIDogZnVuY3Rpb24obywgdikge1xyXG4gICAgb1tcImRlZmF1bHRcIl0gPSB2O1xyXG59O1xyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIF9faW1wb3J0U3Rhcihtb2QpIHtcclxuICAgIGlmIChtb2QgJiYgbW9kLl9fZXNNb2R1bGUpIHJldHVybiBtb2Q7XHJcbiAgICB2YXIgcmVzdWx0ID0ge307XHJcbiAgICBpZiAobW9kICE9IG51bGwpIGZvciAodmFyIGsgaW4gbW9kKSBpZiAoayAhPT0gXCJkZWZhdWx0XCIgJiYgT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eS5jYWxsKG1vZCwgaykpIF9fY3JlYXRlQmluZGluZyhyZXN1bHQsIG1vZCwgayk7XHJcbiAgICBfX3NldE1vZHVsZURlZmF1bHQocmVzdWx0LCBtb2QpO1xyXG4gICAgcmV0dXJuIHJlc3VsdDtcclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIF9faW1wb3J0RGVmYXVsdChtb2QpIHtcclxuICAgIHJldHVybiAobW9kICYmIG1vZC5fX2VzTW9kdWxlKSA/IG1vZCA6IHsgZGVmYXVsdDogbW9kIH07XHJcbn1cclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBfX2NsYXNzUHJpdmF0ZUZpZWxkR2V0KHJlY2VpdmVyLCBzdGF0ZSwga2luZCwgZikge1xyXG4gICAgaWYgKGtpbmQgPT09IFwiYVwiICYmICFmKSB0aHJvdyBuZXcgVHlwZUVycm9yKFwiUHJpdmF0ZSBhY2Nlc3NvciB3YXMgZGVmaW5lZCB3aXRob3V0IGEgZ2V0dGVyXCIpO1xyXG4gICAgaWYgKHR5cGVvZiBzdGF0ZSA9PT0gXCJmdW5jdGlvblwiID8gcmVjZWl2ZXIgIT09IHN0YXRlIHx8ICFmIDogIXN0YXRlLmhhcyhyZWNlaXZlcikpIHRocm93IG5ldyBUeXBlRXJyb3IoXCJDYW5ub3QgcmVhZCBwcml2YXRlIG1lbWJlciBmcm9tIGFuIG9iamVjdCB3aG9zZSBjbGFzcyBkaWQgbm90IGRlY2xhcmUgaXRcIik7XHJcbiAgICByZXR1cm4ga2luZCA9PT0gXCJtXCIgPyBmIDoga2luZCA9PT0gXCJhXCIgPyBmLmNhbGwocmVjZWl2ZXIpIDogZiA/IGYudmFsdWUgOiBzdGF0ZS5nZXQocmVjZWl2ZXIpO1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gX19jbGFzc1ByaXZhdGVGaWVsZFNldChyZWNlaXZlciwgc3RhdGUsIHZhbHVlLCBraW5kLCBmKSB7XHJcbiAgICBpZiAoa2luZCA9PT0gXCJtXCIpIHRocm93IG5ldyBUeXBlRXJyb3IoXCJQcml2YXRlIG1ldGhvZCBpcyBub3Qgd3JpdGFibGVcIik7XHJcbiAgICBpZiAoa2luZCA9PT0gXCJhXCIgJiYgIWYpIHRocm93IG5ldyBUeXBlRXJyb3IoXCJQcml2YXRlIGFjY2Vzc29yIHdhcyBkZWZpbmVkIHdpdGhvdXQgYSBzZXR0ZXJcIik7XHJcbiAgICBpZiAodHlwZW9mIHN0YXRlID09PSBcImZ1bmN0aW9uXCIgPyByZWNlaXZlciAhPT0gc3RhdGUgfHwgIWYgOiAhc3RhdGUuaGFzKHJlY2VpdmVyKSkgdGhyb3cgbmV3IFR5cGVFcnJvcihcIkNhbm5vdCB3cml0ZSBwcml2YXRlIG1lbWJlciB0byBhbiBvYmplY3Qgd2hvc2UgY2xhc3MgZGlkIG5vdCBkZWNsYXJlIGl0XCIpO1xyXG4gICAgcmV0dXJuIChraW5kID09PSBcImFcIiA/IGYuY2FsbChyZWNlaXZlciwgdmFsdWUpIDogZiA/IGYudmFsdWUgPSB2YWx1ZSA6IHN0YXRlLnNldChyZWNlaXZlciwgdmFsdWUpKSwgdmFsdWU7XHJcbn1cclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBfX2NsYXNzUHJpdmF0ZUZpZWxkSW4oc3RhdGUsIHJlY2VpdmVyKSB7XHJcbiAgICBpZiAocmVjZWl2ZXIgPT09IG51bGwgfHwgKHR5cGVvZiByZWNlaXZlciAhPT0gXCJvYmplY3RcIiAmJiB0eXBlb2YgcmVjZWl2ZXIgIT09IFwiZnVuY3Rpb25cIikpIHRocm93IG5ldyBUeXBlRXJyb3IoXCJDYW5ub3QgdXNlICdpbicgb3BlcmF0b3Igb24gbm9uLW9iamVjdFwiKTtcclxuICAgIHJldHVybiB0eXBlb2Ygc3RhdGUgPT09IFwiZnVuY3Rpb25cIiA/IHJlY2VpdmVyID09PSBzdGF0ZSA6IHN0YXRlLmhhcyhyZWNlaXZlcik7XHJcbn1cclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBfX2FkZERpc3Bvc2FibGVSZXNvdXJjZShlbnYsIHZhbHVlLCBhc3luYykge1xyXG4gICAgaWYgKHZhbHVlICE9PSBudWxsICYmIHZhbHVlICE9PSB2b2lkIDApIHtcclxuICAgICAgICBpZiAodHlwZW9mIHZhbHVlICE9PSBcIm9iamVjdFwiICYmIHR5cGVvZiB2YWx1ZSAhPT0gXCJmdW5jdGlvblwiKSB0aHJvdyBuZXcgVHlwZUVycm9yKFwiT2JqZWN0IGV4cGVjdGVkLlwiKTtcclxuICAgICAgICB2YXIgZGlzcG9zZSwgaW5uZXI7XHJcbiAgICAgICAgaWYgKGFzeW5jKSB7XHJcbiAgICAgICAgICAgIGlmICghU3ltYm9sLmFzeW5jRGlzcG9zZSkgdGhyb3cgbmV3IFR5cGVFcnJvcihcIlN5bWJvbC5hc3luY0Rpc3Bvc2UgaXMgbm90IGRlZmluZWQuXCIpO1xyXG4gICAgICAgICAgICBkaXNwb3NlID0gdmFsdWVbU3ltYm9sLmFzeW5jRGlzcG9zZV07XHJcbiAgICAgICAgfVxyXG4gICAgICAgIGlmIChkaXNwb3NlID09PSB2b2lkIDApIHtcclxuICAgICAgICAgICAgaWYgKCFTeW1ib2wuZGlzcG9zZSkgdGhyb3cgbmV3IFR5cGVFcnJvcihcIlN5bWJvbC5kaXNwb3NlIGlzIG5vdCBkZWZpbmVkLlwiKTtcclxuICAgICAgICAgICAgZGlzcG9zZSA9IHZhbHVlW1N5bWJvbC5kaXNwb3NlXTtcclxuICAgICAgICAgICAgaWYgKGFzeW5jKSBpbm5lciA9IGRpc3Bvc2U7XHJcbiAgICAgICAgfVxyXG4gICAgICAgIGlmICh0eXBlb2YgZGlzcG9zZSAhPT0gXCJmdW5jdGlvblwiKSB0aHJvdyBuZXcgVHlwZUVycm9yKFwiT2JqZWN0IG5vdCBkaXNwb3NhYmxlLlwiKTtcclxuICAgICAgICBpZiAoaW5uZXIpIGRpc3Bvc2UgPSBmdW5jdGlvbigpIHsgdHJ5IHsgaW5uZXIuY2FsbCh0aGlzKTsgfSBjYXRjaCAoZSkgeyByZXR1cm4gUHJvbWlzZS5yZWplY3QoZSk7IH0gfTtcclxuICAgICAgICBlbnYuc3RhY2sucHVzaCh7IHZhbHVlOiB2YWx1ZSwgZGlzcG9zZTogZGlzcG9zZSwgYXN5bmM6IGFzeW5jIH0pO1xyXG4gICAgfVxyXG4gICAgZWxzZSBpZiAoYXN5bmMpIHtcclxuICAgICAgICBlbnYuc3RhY2sucHVzaCh7IGFzeW5jOiB0cnVlIH0pO1xyXG4gICAgfVxyXG4gICAgcmV0dXJuIHZhbHVlO1xyXG5cclxufVxyXG5cclxudmFyIF9TdXBwcmVzc2VkRXJyb3IgPSB0eXBlb2YgU3VwcHJlc3NlZEVycm9yID09PSBcImZ1bmN0aW9uXCIgPyBTdXBwcmVzc2VkRXJyb3IgOiBmdW5jdGlvbiAoZXJyb3IsIHN1cHByZXNzZWQsIG1lc3NhZ2UpIHtcclxuICAgIHZhciBlID0gbmV3IEVycm9yKG1lc3NhZ2UpO1xyXG4gICAgcmV0dXJuIGUubmFtZSA9IFwiU3VwcHJlc3NlZEVycm9yXCIsIGUuZXJyb3IgPSBlcnJvciwgZS5zdXBwcmVzc2VkID0gc3VwcHJlc3NlZCwgZTtcclxufTtcclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBfX2Rpc3Bvc2VSZXNvdXJjZXMoZW52KSB7XHJcbiAgICBmdW5jdGlvbiBmYWlsKGUpIHtcclxuICAgICAgICBlbnYuZXJyb3IgPSBlbnYuaGFzRXJyb3IgPyBuZXcgX1N1cHByZXNzZWRFcnJvcihlLCBlbnYuZXJyb3IsIFwiQW4gZXJyb3Igd2FzIHN1cHByZXNzZWQgZHVyaW5nIGRpc3Bvc2FsLlwiKSA6IGU7XHJcbiAgICAgICAgZW52Lmhhc0Vycm9yID0gdHJ1ZTtcclxuICAgIH1cclxuICAgIGZ1bmN0aW9uIG5leHQoKSB7XHJcbiAgICAgICAgd2hpbGUgKGVudi5zdGFjay5sZW5ndGgpIHtcclxuICAgICAgICAgICAgdmFyIHJlYyA9IGVudi5zdGFjay5wb3AoKTtcclxuICAgICAgICAgICAgdHJ5IHtcclxuICAgICAgICAgICAgICAgIHZhciByZXN1bHQgPSByZWMuZGlzcG9zZSAmJiByZWMuZGlzcG9zZS5jYWxsKHJlYy52YWx1ZSk7XHJcbiAgICAgICAgICAgICAgICBpZiAocmVjLmFzeW5jKSByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKHJlc3VsdCkudGhlbihuZXh0LCBmdW5jdGlvbihlKSB7IGZhaWwoZSk7IHJldHVybiBuZXh0KCk7IH0pO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIGNhdGNoIChlKSB7XHJcbiAgICAgICAgICAgICAgICBmYWlsKGUpO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfVxyXG4gICAgICAgIGlmIChlbnYuaGFzRXJyb3IpIHRocm93IGVudi5lcnJvcjtcclxuICAgIH1cclxuICAgIHJldHVybiBuZXh0KCk7XHJcbn1cclxuXHJcbmV4cG9ydCBkZWZhdWx0IHtcclxuICAgIF9fZXh0ZW5kczogX19leHRlbmRzLFxyXG4gICAgX19hc3NpZ246IF9fYXNzaWduLFxyXG4gICAgX19yZXN0OiBfX3Jlc3QsXHJcbiAgICBfX2RlY29yYXRlOiBfX2RlY29yYXRlLFxyXG4gICAgX19wYXJhbTogX19wYXJhbSxcclxuICAgIF9fbWV0YWRhdGE6IF9fbWV0YWRhdGEsXHJcbiAgICBfX2F3YWl0ZXI6IF9fYXdhaXRlcixcclxuICAgIF9fZ2VuZXJhdG9yOiBfX2dlbmVyYXRvcixcclxuICAgIF9fY3JlYXRlQmluZGluZzogX19jcmVhdGVCaW5kaW5nLFxyXG4gICAgX19leHBvcnRTdGFyOiBfX2V4cG9ydFN0YXIsXHJcbiAgICBfX3ZhbHVlczogX192YWx1ZXMsXHJcbiAgICBfX3JlYWQ6IF9fcmVhZCxcclxuICAgIF9fc3ByZWFkOiBfX3NwcmVhZCxcclxuICAgIF9fc3ByZWFkQXJyYXlzOiBfX3NwcmVhZEFycmF5cyxcclxuICAgIF9fc3ByZWFkQXJyYXk6IF9fc3ByZWFkQXJyYXksXHJcbiAgICBfX2F3YWl0OiBfX2F3YWl0LFxyXG4gICAgX19hc3luY0dlbmVyYXRvcjogX19hc3luY0dlbmVyYXRvcixcclxuICAgIF9fYXN5bmNEZWxlZ2F0b3I6IF9fYXN5bmNEZWxlZ2F0b3IsXHJcbiAgICBfX2FzeW5jVmFsdWVzOiBfX2FzeW5jVmFsdWVzLFxyXG4gICAgX19tYWtlVGVtcGxhdGVPYmplY3Q6IF9fbWFrZVRlbXBsYXRlT2JqZWN0LFxyXG4gICAgX19pbXBvcnRTdGFyOiBfX2ltcG9ydFN0YXIsXHJcbiAgICBfX2ltcG9ydERlZmF1bHQ6IF9faW1wb3J0RGVmYXVsdCxcclxuICAgIF9fY2xhc3NQcml2YXRlRmllbGRHZXQ6IF9fY2xhc3NQcml2YXRlRmllbGRHZXQsXHJcbiAgICBfX2NsYXNzUHJpdmF0ZUZpZWxkU2V0OiBfX2NsYXNzUHJpdmF0ZUZpZWxkU2V0LFxyXG4gICAgX19jbGFzc1ByaXZhdGVGaWVsZEluOiBfX2NsYXNzUHJpdmF0ZUZpZWxkSW4sXHJcbiAgICBfX2FkZERpc3Bvc2FibGVSZXNvdXJjZTogX19hZGREaXNwb3NhYmxlUmVzb3VyY2UsXHJcbiAgICBfX2Rpc3Bvc2VSZXNvdXJjZXM6IF9fZGlzcG9zZVJlc291cmNlcyxcclxufTtcclxuIiwiaW1wb3J0IHtcbiAgSUFjY2Vzc29yLFxuICBJQW5pbWF0aW9uLFxuICBJQnVmZmVyLFxuICBJQnVmZmVyVmlldyxcbiAgSUltYWdlLFxuICBJTWF0ZXJpYWwsXG4gIElNZXNoLFxuICBJTm9kZSxcbiAgSVNraW4sXG4gIElUZXh0dXJlLFxufSBmcm9tICdsaWItZ2x0Zic7XG5pbXBvcnQge1xuICBBbmltYXRpb25DbGlwLFxuICBCdWZmZXJBc3NldCxcbiAgSW1hZ2VBc3NldCxcbiAgTWF0ZXJpYWwsXG4gIE1lc2gsXG4gIE5vZGUsXG4gIHJlbmRlcmVyLFxuICBTa2VsZXRvbixcbiAgVGV4dHVyZTJELFxufSBmcm9tICdjYyc7XG5pbXBvcnQgeyBCdWZmZXJWaWV3QXNzZXQgfSBmcm9tICcuL2ludGVybWVkaWF0ZXMvYnVmZmVyLXZpZXctYXNzZXQnO1xuaW1wb3J0IHsgQWNjZXNzb3JBc3NldCB9IGZyb20gJy4vaW50ZXJtZWRpYXRlcy9hY2Nlc3Nvci1hc3NldCc7XG5cbmV4cG9ydCBjb25zdCBHTFRGQXNzZXRDcmVhdG9yVHlwZSA9ICdhbGlwYXkuZ2x0Zic7XG5cbmV4cG9ydCB0eXBlIElHTFRGUmVzb3VyY2UgPSB7XG4gIG1lc2hlczogSU1lc2g7XG4gIHNraW5zOiBJU2tpbjtcbiAgYW5pbWF0aW9uczogSUFuaW1hdGlvbjtcbiAgbWF0ZXJpYWxzOiBJTWF0ZXJpYWw7XG4gIHRleHR1cmVzOiBJVGV4dHVyZTtcbiAgaW1hZ2VzOiBJSW1hZ2U7XG4gIGJ1ZmZlclZpZXdzOiBJQnVmZmVyVmlldztcbiAgYWNjZXNzb3JzOiBJQWNjZXNzb3I7XG4gIGJ1ZmZlcnM6IElCdWZmZXI7XG59O1xuXG5leHBvcnQgdHlwZSBJR0xURlJlc291cmNlS2V5cyA9IGtleW9mIElHTFRGUmVzb3VyY2U7XG5cbi8qKlxuICogcGFyc2FibGU6IGVxdWFscyByZXNvdXJjZXMgJiBub2RlXG4gKiAoZ2x0ZiBub2RlIGlzIG5vdCBhIHJlc291cmNlIGJ1dCBwYXJzYWJsZSlcbiAqL1xuZXhwb3J0IHR5cGUgSUdMVEZQYXJzYWJsZSA9IElHTFRGUmVzb3VyY2UgJiB7XG4gIG5vZGVzOiBJTm9kZTtcbn07XG5cbmV4cG9ydCB0eXBlIElHTFRGUGFyc2FibGVLZXlzID0ga2V5b2YgSUdMVEZQYXJzYWJsZTtcblxuZXhwb3J0IHR5cGUgSUdMVEZQYXJzZWQgPSB7XG4gIG1lc2hlczogTWVzaDtcbiAgc2tpbnM6IFNrZWxldG9uO1xuICBhbmltYXRpb25zOiBBbmltYXRpb25DbGlwO1xuICBtYXRlcmlhbHM6IE1hdGVyaWFsO1xuICB0ZXh0dXJlczogVGV4dHVyZTJEO1xuICBpbWFnZXM6IEltYWdlQXNzZXQ7XG4gIGJ1ZmZlclZpZXdzOiBCdWZmZXJWaWV3QXNzZXQ7XG4gIGFjY2Vzc29yczogQWNjZXNzb3JBc3NldDtcbiAgYnVmZmVyczogQnVmZmVyQXNzZXQ7XG4gIG5vZGVzOiBOb2RlO1xufTtcblxuZXhwb3J0IHR5cGUgSU1lc2hNYXRlcmlhbCA9IHtcbiAgLyoqIHRoZSBzb3VyY2UgbWF0ZXJpYWwgaW5zdGFuY2UgKi9cbiAgbWF0ZXJpYWw6IE1hdGVyaWFsO1xuICAvKiogbWFjcm9zIHNob3VsZCBiZSBvdmVycmlkZGVuIGluIG1hdGVyaWFsIGluc3RhbmNlICovXG4gIG1hY3Jvcz86IHJlbmRlcmVyLk1hY3JvUmVjb3JkO1xufTtcbiIsImltcG9ydCB7IElHTFRGUGFyc2FibGVLZXlzIH0gZnJvbSAnLi4vLi4vZGVmaW5lcyc7XG5cbi8qKiDop6PmnpDlmajnsbvlnosgKi9cbmV4cG9ydCBlbnVtIEVQYXJzZXJUeXBlIHtcbiAgLyoqIOWIqeeUqOaVsOaNriwg5LuO6Zu25Yib6YCg5paw5Lqn54mp55qE6Kej5p6Q5Zmo6KeG5Li6IGNyZWF0b3IgICovXG4gIENyZWF0b3IgPSAxLFxuICAvKiog6LSf6LSj5ZyoKCBDcmVhdG9yIOeahCAp5Lqn54mp5LiK5YGa5b+F6KaB5aKe5by6ICovXG4gIFBvc3RFeHRlbnNpb24gPSAyLFxufVxuXG4vKipcbiAqIOaKveixoeino+aekOWZqOWfuuexuzogZGF0YS1jcmVhdG9yLCBwb3N0LWV4dGVuc2lvbiDlhbHlkIzln7rnsbtcbiAqL1xuZXhwb3J0IGFic3RyYWN0IGNsYXNzIEFic3RyYWN0UGFyc2VyPEsgZXh0ZW5kcyBJR0xURlBhcnNhYmxlS2V5cz4ge1xuICBjb25zdHJ1Y3RvcihcbiAgICAvKiog6Kej5p6Q5Zmo57G75Z6LICAqL1xuICAgIHB1YmxpYyByZWFkb25seSB0eXBlOiBFUGFyc2VyVHlwZSxcbiAgICAvKiog5aSE55CG5ZOq5LiqIGdsVEYg5a2X5q61ICAqL1xuICAgIHB1YmxpYyByZWFkb25seSB0YXJnZXRGaWVsZDogS1xuICApIHt9XG59XG4iLCJpbXBvcnQgeyBhc3NldE1hbmFnZXIgfSBmcm9tICdjYyc7XG5pbXBvcnQge1xuICBHTFRGQXNzZXRDcmVhdG9yVHlwZSxcbiAgSUdMVEZQYXJzYWJsZSxcbiAgSUdMVEZQYXJzYWJsZUtleXMsXG4gIElHTFRGUGFyc2VkLFxuICBJR0xURlJlc291cmNlS2V5cyxcbn0gZnJvbSAnLi4vLi4vZGVmaW5lcyc7XG5cbmltcG9ydCB7IEFic3RyYWN0UGFyc2VyLCBFUGFyc2VyVHlwZSB9IGZyb20gJy4vYWJzdHJhY3QtcGFyc2VyJztcbmltcG9ydCB7IF9sb2dnZXIgfSBmcm9tICcuLi8uLi9taXNjL19sb2dnZXInO1xuaW1wb3J0IHsgSUluZGV4ZWRFbGVtZW50IH0gZnJvbSAnbGliLWdsdGYnO1xuaW1wb3J0IHsgSUdMVEZBc3NldCB9IGZyb20gJy4uL2dsdGYtYXNzZXQtaSc7XG5pbXBvcnQgeyBHTFRGQ29udGV4dEZDQyB9IGZyb20gJy4uL2dsdGYtY29udGV4dC1mY2MnO1xuaW1wb3J0IHsgSUdMVEZBc3NldE9wdGlvbnMgfSBmcm9tICcuLi8uLi9nbHRmLWFzc2V0LW9wdGlvbnMnO1xuXG5jb25zdCBfX2VtcHR5T3B0cyA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbmV4cG9ydCBhYnN0cmFjdCBjbGFzcyBEYXRhQ3JlYXRvcjxcbiAgSyBleHRlbmRzIElHTFRGUGFyc2FibGVLZXlzXG4+IGV4dGVuZHMgQWJzdHJhY3RQYXJzZXI8Sz4ge1xuICBjb25zdHJ1Y3RvcihcbiAgICBpbkZpZWxkOiBLLFxuICAgIC8qKiBvcHRpb25hbDogY3JlYXRvciDlr7nlupTnmoTmianlsZXlkI0sIOWmguaenOaXoOihqOekuuaYr+m7mOiupCBjcmVhdG9yICovXG4gICAgcHVibGljIHJlYWRvbmx5IGV4dGVuc2lvbk5hbWU6IHN0cmluZyB8IHVuZGVmaW5lZFxuICApIHtcbiAgICBzdXBlcihFUGFyc2VyVHlwZS5DcmVhdG9yLCBpbkZpZWxkKTtcbiAgfVxuXG4gIGdldCBsYWJlbCgpIHtcbiAgICBjb25zdCB7IHRhcmdldEZpZWxkLCBleHRlbnNpb25OYW1lIH0gPSB0aGlzO1xuICAgIGlmIChleHRlbnNpb25OYW1lKSByZXR1cm4gYERhdGFDcmVhdG9yOiR7dGFyZ2V0RmllbGR9ICggJHtleHRlbnNpb25OYW1lfSApYDtcbiAgICByZXR1cm4gYERhdGFDcmVhdG9yOiR7dGFyZ2V0RmllbGR9YDtcbiAgfVxuXG4gIGV4ZWMoXG4gICAgLyoqIGdsdGYg5Y6f5aeL5a+56LGhICovXG4gICAgaW5FbGVtZW50OiBJSW5kZXhlZEVsZW1lbnQ8SUdMVEZQYXJzYWJsZVtLXT4sXG4gICAgLyoqIOi1hOa6kCBvd25lciAqL1xuICAgIGluQXNzZXQ6IElHTFRGQXNzZXQsXG4gICAgLyoqIOWOn+WniyBnbHRmIGNvbnRleHQgKi9cbiAgICBpbkN0eDogR0xURkNvbnRleHRGQ0MsXG4gICAgLyoqIGFzc2V0IG9wdGlvbnMgKi9cbiAgICBpbk9wdHM6IElHTFRGQXNzZXRPcHRpb25zXG4gICkge1xuICAgIHJldHVybiB0aGlzLnBhcnNlKGluRWxlbWVudCwgaW5Bc3NldCwgaW5DdHgsIGluT3B0cyk7XG4gIH1cblxuICAvLyB0aGUgcmVhbCBwYXJzZSBmdW5jdGlvbiwgc2hvdWxkIGJlIGltcGxlbWVudGVkIGJ5IHN1YiBjbGFzc2VzXG4gIGFic3RyYWN0IHBhcnNlKFxuICAgIC8qKiBnbHRmIOWOn+Wni+WvueixoSAqL1xuICAgIGluRWxlbWVudDogSUluZGV4ZWRFbGVtZW50PElHTFRGUGFyc2FibGVbS10+LFxuICAgIC8qKiDotYTmupAgb3duZXIgKi9cbiAgICBpbkFzc2V0OiBJR0xURkFzc2V0LFxuICAgIC8qKiDljp/lp4sgZ2x0ZiBjb250ZXh0ICovXG4gICAgaW5DdHg6IEdMVEZDb250ZXh0RkNDLFxuICAgIC8qKiBhc3NldCBvcHRpb25zICovXG4gICAgaW5PcHRzOiBJR0xURkFzc2V0T3B0aW9uc1xuICApOiBQcm9taXNlPElHTFRGUGFyc2VkW0tdPjtcbn1cblxuLyoqXG4gKiDpnIDopoHpnaAgYGFzc2V0TWFuYWdlci5mYWN0b3J5LmNyZWF0ZSguLi4pYCDku6PnkIbmiafooYznmoQgY3JlYXRvci5cbiAqIOS7hemAgueUqOS6jijpg6jliIYpIHJlc291cmNlIOino+aekC4gKCBLIGV4dGVuZHMgSUdMVEZSZXNvdXJjZUtleXMgLCBub3QgSUdMVEZQYXJzYWJsZUtleXMgKVxuICovXG5leHBvcnQgYWJzdHJhY3QgY2xhc3MgRmFjdG9yeVByb3h5Q3JlYXRvcjxcbiAgSyBleHRlbmRzIElHTFRGUmVzb3VyY2VLZXlzXG4+IGV4dGVuZHMgRGF0YUNyZWF0b3I8Sz4ge1xuICBwcml2YXRlIF9yZWdpc3RlcmVkID0gZmFsc2U7XG4gIGdldCBsYWJlbCgpIHtcbiAgICBjb25zdCB7IHRhcmdldEZpZWxkLCBleHRlbnNpb25OYW1lIH0gPSB0aGlzO1xuICAgIGlmIChleHRlbnNpb25OYW1lKVxuICAgICAgcmV0dXJuIGBGYWN0b3J5UHJveHlDcmVhdG9yOiR7dGFyZ2V0RmllbGR9ICggJHtleHRlbnNpb25OYW1lfSApYDtcbiAgICByZXR1cm4gYEZhY3RvcnlQcm94eUNyZWF0b3I6JHt0YXJnZXRGaWVsZH1gO1xuICB9XG5cbiAgZXhlYyhcbiAgICAvKiogZ2x0ZiDljp/lp4vlr7nosaEgKi9cbiAgICBpbkVsZW1lbnQ6IElJbmRleGVkRWxlbWVudDxJR0xURlBhcnNhYmxlW0tdPixcbiAgICAvKiog6LWE5rqQIG93bmVyICovXG4gICAgaW5Bc3NldDogSUdMVEZBc3NldCxcbiAgICAvKiog5Y6f5aeLIGdsdGYgY29udGV4dCAqL1xuICAgIGluQ3R4OiBHTFRGQ29udGV4dEZDQyxcbiAgICAvKiogYXNzZXQgb3B0aW9ucyAqL1xuICAgIGluT3B0czogSUdMVEZBc3NldE9wdGlvbnNcbiAgKSB7XG4gICAgaWYgKCF0aGlzLl9yZWdpc3RlcmVkKSB0aGlzLl9yZWdpc3RlckludG9GYWN0b3J5KCk7XG4gICAgcmV0dXJuIG5ldyBQcm9taXNlPElHTFRGUGFyc2VkW0tdPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICBjb25zdCB7IHRhcmdldEZpZWxkIH0gPSB0aGlzO1xuICAgICAgYXNzZXRNYW5hZ2VyLmZhY3RvcnkuY3JlYXRlKFxuICAgICAgICBpbkFzc2V0Lm1ha2VBc3NldElkKHRhcmdldEZpZWxkLCBpbkVsZW1lbnQuaW5kZXgpLFxuICAgICAgICB7IGVsZW1lbnQ6IGluRWxlbWVudCwgYXNzZXQ6IGluQXNzZXQsIGN0eDogaW5DdHgsIG9wdHM6IGluT3B0cyB9LFxuICAgICAgICB0aGlzLl9nZXRGYWN0b3J5UmVnaXN0ZXJUeXBlKCksXG4gICAgICAgIF9fZW1wdHlPcHRzLFxuICAgICAgICAoZXJyLCBvdXQpID0+IHtcbiAgICAgICAgICBpZiAoZXJyKSByZXR1cm4gcmVqZWN0KGVycik7XG4gICAgICAgICAgcmV0dXJuIHJlc29sdmUob3V0IGFzIElHTFRGUGFyc2VkW0tdKTtcbiAgICAgICAgfVxuICAgICAgKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgX3JlZ2lzdGVySW50b0ZhY3RvcnkoKSB7XG4gICAgdGhpcy5fcmVnaXN0ZXJlZCA9IHRydWU7XG4gICAgYXNzZXRNYW5hZ2VyLmZhY3RvcnkucmVnaXN0ZXIoXG4gICAgICB0aGlzLl9nZXRGYWN0b3J5UmVnaXN0ZXJUeXBlKCksXG4gICAgICAoX2lkLCB7IGVsZW1lbnQsIGFzc2V0LCBjdHgsIG9wdHMgfSwgX29wdHMsIG9uQ29tcGxldGUpID0+IHtcbiAgICAgICAgdGhpcy5wYXJzZShlbGVtZW50LCBhc3NldCwgY3R4LCBvcHRzKVxuICAgICAgICAgIC50aGVuKChyZXN1bHQpID0+IG9uQ29tcGxldGUobnVsbCwgcmVzdWx0KSlcbiAgICAgICAgICAuY2F0Y2goKGVycikgPT4gb25Db21wbGV0ZShlcnIpKTtcbiAgICAgIH1cbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBfZ2V0RmFjdG9yeVJlZ2lzdGVyVHlwZSgpIHtcbiAgICBjb25zdCB7IHRhcmdldEZpZWxkLCBleHRlbnNpb25OYW1lIH0gPSB0aGlzO1xuICAgIGlmIChleHRlbnNpb25OYW1lKVxuICAgICAgcmV0dXJuIGAke0dMVEZBc3NldENyZWF0b3JUeXBlfS4ke3RhcmdldEZpZWxkfS4ke2V4dGVuc2lvbk5hbWV9YDtcbiAgICByZXR1cm4gYCR7R0xURkFzc2V0Q3JlYXRvclR5cGV9LiR7dGFyZ2V0RmllbGR9YDtcbiAgfVxufVxuIiwiaW1wb3J0IHsgZGlyZWN0b3IgfSBmcm9tICdjYyc7XG5cbmNvbnN0IHRpbWVGb3JtYXR0ZXIgPSBuZXcgSW50bC5EYXRlVGltZUZvcm1hdCgnemgtQ04nLCB7XG4gIGhvdXI6ICdudW1lcmljJyxcbiAgbWludXRlOiAnbnVtZXJpYycsXG4gIHNlY29uZDogJ251bWVyaWMnLFxuICBmcmFjdGlvbmFsU2Vjb25kRGlnaXRzOiAzLFxufSk7XG5cbmV4cG9ydCBlbnVtIEVMb2dUeXBlIHtcbiAgTm9uZSA9IDAsXG4gIExvZyA9IDBiMDAxLFxuICBXYXJuID0gMGIwMTAsXG4gIEVycm9yID0gMGIxMDAsXG59XG5cbmNvbnN0IF9fZGVmYXVsdFRhZyA9ICdfbG9nZ2VyJztcbi8qKlxuICogZGVidWcgbG9nZ2VyXG4gKiBfbG9nZ2VyKCkuZ2V0KCk/Lm91dCgnbWVzc2FnZS4uLicpO1xuICovXG5leHBvcnQgY2xhc3MgX2xvZ2dlciB7XG4gIHByaXZhdGUgc3RhdGljIF9pbnN0YW5jZXM6IE1hcDxzdHJpbmcsIF9sb2dnZXI+ID0gbmV3IE1hcCgpO1xuXG4gIHByaXZhdGUgc3RhdGljIF9sb2dUeXBlOiBFTG9nVHlwZSA9IDA7XG5cbiAgcHJpdmF0ZSBfdGFnOiBzdHJpbmc7XG5cbiAgcHJpdmF0ZSBfdDA6IG51bWJlciA9IDA7XG5cbiAgY29uc3RydWN0b3IoaW5UYWc6IHN0cmluZykge1xuICAgIHRoaXMuX3RhZyA9IGluVGFnO1xuICAgIHRoaXMuX2xvZyA9IHRoaXMuX2xvZy5iaW5kKHRoaXMpO1xuICAgIHRoaXMuX3dhcm4gPSB0aGlzLl93YXJuLmJpbmQodGhpcyk7XG4gICAgdGhpcy5fZXJyb3IgPSB0aGlzLl9lcnJvci5iaW5kKHRoaXMpO1xuICAgIHRoaXMuX3N0YXJ0UmVjb3JkID0gdGhpcy5fc3RhcnRSZWNvcmQuYmluZCh0aGlzKTtcbiAgICB0aGlzLl9yZWNvcmQgPSB0aGlzLl9yZWNvcmQuYmluZCh0aGlzKTtcbiAgfVxuXG4gIHN0YXRpYyBlbmFibGUoXG4gICAgaW5UeXBlOiBFTG9nVHlwZSA9IEVMb2dUeXBlLkxvZyB8IEVMb2dUeXBlLldhcm4gfCBFTG9nVHlwZS5FcnJvclxuICApIHtcbiAgICB0aGlzLl9sb2dUeXBlID0gaW5UeXBlO1xuICB9XG5cbiAgc3RhdGljIGdldChpblRhZz86IHN0cmluZykge1xuICAgIGlmICghaW5UYWcpIGluVGFnID0gX19kZWZhdWx0VGFnO1xuICAgIGNvbnN0IGxvZ2dlciA9IHRoaXMuX2luc3RhbmNlcy5nZXQoaW5UYWcpO1xuICAgIGlmIChsb2dnZXIpIHJldHVybiBsb2dnZXI7XG4gICAgY29uc3QgbmV3TG9nZ2VyID0gbmV3IF9sb2dnZXIoaW5UYWcpO1xuICAgIHRoaXMuX2luc3RhbmNlcy5zZXQoaW5UYWcsIG5ld0xvZ2dlcik7XG4gICAgcmV0dXJuIG5ld0xvZ2dlcjtcbiAgfVxuXG4gIHN0YXRpYyBsb2coaW5UYWc/OiBzdHJpbmcpIHtcbiAgICByZXR1cm4gdGhpcy5nZXQoaW5UYWcpLmxvZygpO1xuICB9XG5cbiAgc3RhdGljIHdhcm4oaW5UYWc/OiBzdHJpbmcpIHtcbiAgICByZXR1cm4gdGhpcy5nZXQoaW5UYWcpLndhcm4oKTtcbiAgfVxuXG4gIHN0YXRpYyBlcnJvcihpblRhZz86IHN0cmluZykge1xuICAgIHJldHVybiB0aGlzLmdldChpblRhZykuZXJyb3IoKTtcbiAgfVxuXG4gIHN0YXRpYyByZWNvcmRlcihpblRhZz86IHN0cmluZykge1xuICAgIHJldHVybiB0aGlzLmdldChpblRhZykucmVjb3JkZXIoKTtcbiAgfVxuXG4gIGxvZygpIHtcbiAgICBpZiAoX2xvZ2dlci5fbG9nVHlwZSAmIEVMb2dUeXBlLkxvZykgcmV0dXJuIHsgb3V0OiB0aGlzLl9sb2cgfTtcbiAgICByZXR1cm4gdW5kZWZpbmVkO1xuICB9XG5cbiAgd2FybigpIHtcbiAgICBpZiAoX2xvZ2dlci5fbG9nVHlwZSAmIEVMb2dUeXBlLldhcm4pIHJldHVybiB7IG91dDogdGhpcy5fd2FybiB9O1xuICAgIHJldHVybiB1bmRlZmluZWQ7XG4gIH1cblxuICBlcnJvcigpIHtcbiAgICBpZiAoX2xvZ2dlci5fbG9nVHlwZSAmIEVMb2dUeXBlLkVycm9yKSByZXR1cm4geyBvdXQ6IHRoaXMuX2Vycm9yIH07XG4gICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgfVxuXG4gIHJlY29yZGVyKCkge1xuICAgIGlmIChfbG9nZ2VyLl9sb2dUeXBlICYgRUxvZ1R5cGUuTG9nKVxuICAgICAgcmV0dXJuIHsgb3V0OiB0aGlzLl9yZWNvcmQsIHN0YXJ0OiB0aGlzLl9zdGFydFJlY29yZCB9O1xuICAgIHJldHVybiB1bmRlZmluZWQ7XG4gIH1cblxuICBwcm90ZWN0ZWQgX2xvZyguLi5pbkFyZ3M6IGFueSkge1xuICAgIGNvbnNvbGUubG9nKHRoaXMuX2hlYWQoKSwgLi4uaW5BcmdzKTtcbiAgfVxuXG4gIHByb3RlY3RlZCBfd2FybiguLi5pbkFyZ3M6IGFueSkge1xuICAgIGNvbnNvbGUud2Fybih0aGlzLl9oZWFkKCksIC4uLmluQXJncyk7XG4gIH1cblxuICBwcm90ZWN0ZWQgX2Vycm9yKC4uLmluQXJnczogYW55KSB7XG4gICAgY29uc29sZS5lcnJvcih0aGlzLl9oZWFkKCksIC4uLmluQXJncyk7XG4gIH1cblxuICBwcm90ZWN0ZWQgX3N0YXJ0UmVjb3JkKC4uLmluQXJnczogYW55KSB7XG4gICAgdGhpcy5fdDAgPSBEYXRlLm5vdygpO1xuICAgIHJldHVybiB0aGlzLl9yZWNvcmQoLi4uaW5BcmdzKTtcbiAgfVxuXG4gIHByb3RlY3RlZCBfcmVjb3JkKC4uLmluQXJnczogYW55KSB7XG4gICAgY29uc3QgZCA9IERhdGUubm93KCkgLSB0aGlzLl90MDtcbiAgICBjb25zb2xlLmxvZyh0aGlzLl9oZWFkKCksIGAoJHtkfW1zKWAsIC4uLmluQXJncyk7XG4gIH1cblxuICBwcml2YXRlIF9oZWFkKCkge1xuICAgIGNvbnN0IG5vdyA9IERhdGUubm93KCk7XG4gICAgcmV0dXJuIGBbJHtkaXJlY3Rvci5nZXRUb3RhbEZyYW1lcygpfV1bJHt0aW1lRm9ybWF0dGVyLmZvcm1hdChub3cpfV1bJHtcbiAgICAgIHRoaXMuX3RhZ1xuICAgIH1dYDtcbiAgfVxufVxuIiwiaW1wb3J0IHsgSUluZGV4ZWRFbGVtZW50IH0gZnJvbSAnbGliLWdsdGYnO1xuaW1wb3J0IHsgSUdMVEZQYXJzYWJsZSwgSUdMVEZQYXJzYWJsZUtleXMsIElHTFRGUGFyc2VkIH0gZnJvbSAnLi4vLi4vZGVmaW5lcyc7XG5pbXBvcnQgeyBBYnN0cmFjdFBhcnNlciwgRVBhcnNlclR5cGUgfSBmcm9tICcuL2Fic3RyYWN0LXBhcnNlcic7XG5pbXBvcnQgeyBHTFRGQ29udGV4dEZDQyB9IGZyb20gJy4uL2dsdGYtY29udGV4dC1mY2MnO1xuXG4vKiog5oyH5a6aIHBvc3RFeHRlbnNpb24ucnVuIOeahOi/kOihjOacuuWItiAqL1xuZXhwb3J0IGVudW0gRVBvc3RFeHRlbnNpb25TdHJhdGVneSB7XG4gIE1hdGNoRXh0ZW5zaW9uLFxuICBNYXRjaFNvdXJjZVR5cGUsXG59XG5cbi8qKlxuICog57G75Z6L5Li6IFBvc3RFeHRlbnNpb24g55qEIEFzc2V0UGFyc2VyXG4gKi9cbmV4cG9ydCBhYnN0cmFjdCBjbGFzcyBQb3N0RXh0ZW5zaW9uPFxuICBLIGV4dGVuZHMgSUdMVEZQYXJzYWJsZUtleXNcbj4gZXh0ZW5kcyBBYnN0cmFjdFBhcnNlcjxLPiB7XG4gIGNvbnN0cnVjdG9yKFxuICAgIGluRmllbGQ6IEssXG4gICAgLyoqIHBvc3RFeHRlbnNpb24g5a+55bqU55qE5omp5bGV5ZCNICovXG4gICAgcHVibGljIHJlYWRvbmx5IGV4dGVuc2lvbk5hbWU6IHN0cmluZyxcbiAgICAvKiogcG9zdEV4dGVuc2lvbiDov5DooYznrZbnlaU6IGV4dGVuc2lvbk5hbWUg5Yy56YWN5omN6L+Q6KGMIOaIliBzb3VyY2VLZXkg5Yy56YWN5bCx6L+Q6KGMICovXG4gICAgcHVibGljIHJlYWRvbmx5IHN0cmF0ZWd5OiBFUG9zdEV4dGVuc2lvblN0cmF0ZWd5XG4gICkge1xuICAgIHN1cGVyKEVQYXJzZXJUeXBlLlBvc3RFeHRlbnNpb24sIGluRmllbGQpO1xuICB9XG5cbiAgZ2V0IGxhYmVsKCkge1xuICAgIGNvbnN0IHsgdGFyZ2V0RmllbGQsIGV4dGVuc2lvbk5hbWUgfSA9IHRoaXM7XG4gICAgcmV0dXJuIGBQb3N0RXh0ZW5zaW9uOiR7dGFyZ2V0RmllbGR9ICggJHtleHRlbnNpb25OYW1lfSApYDtcbiAgfVxuXG4gIGFic3RyYWN0IHBhcnNlKFxuICAgIGluRWxlbWVudDogSUluZGV4ZWRFbGVtZW50PElHTFRGUGFyc2FibGVbS10+LFxuICAgIG91dDogSUdMVEZQYXJzZWRbS10sXG4gICAgLyoqIOWOn+WniyBnbHRmIGNvbnRleHQgKi9cbiAgICBpbkN0eDogR0xURkNvbnRleHRGQ0NcbiAgKTogdm9pZDtcbn1cbiIsImltcG9ydCB7IElHTFRGUGFyc2FibGUsIElHTFRGUGFyc2FibGVLZXlzLCBJR0xURlBhcnNlZCB9IGZyb20gJy4uLy4uL2RlZmluZXMnO1xuaW1wb3J0IHsgX2xvZ2dlciB9IGZyb20gJy4uLy4uL21pc2MvX2xvZ2dlcic7XG5pbXBvcnQgeyBFUG9zdEV4dGVuc2lvblN0cmF0ZWd5LCBQb3N0RXh0ZW5zaW9uIH0gZnJvbSAnLi9wb3N0LWV4dGVuc2lvbic7XG5pbXBvcnQgeyBEYXRhQ3JlYXRvciB9IGZyb20gJy4vZGF0YS1jcmVhdG9yJztcbmltcG9ydCB7IElJbmRleGVkRWxlbWVudCB9IGZyb20gJ2xpYi1nbHRmJztcbmltcG9ydCB7IEdMVEZDb250ZXh0RkNDIH0gZnJvbSAnLi4vZ2x0Zi1jb250ZXh0LWZjYyc7XG5pbXBvcnQgeyBJR0xURkFzc2V0IH0gZnJvbSAnLi4vZ2x0Zi1hc3NldC1pJztcbmltcG9ydCB7IElHTFRGQXNzZXRPcHRpb25zIH0gZnJvbSAnLi4vLi4vZ2x0Zi1hc3NldC1vcHRpb25zJztcblxuY29uc3QgX19kZWZhdWx0Q3JlYXRvckV4dGVuc2lvbk5hbWUgPSAnZGVmYXVsdCc7XG5cbmV4cG9ydCBjbGFzcyBQYXJzZXJNYW5hZ2VyIHtcbiAgcHJpdmF0ZSBzdGF0aWMgX3NoYXJlZEluc3RhbmNlPzogUGFyc2VyTWFuYWdlcjtcblxuICAvKiogZ2V0IGdsb2JhbCBpbnN0YW5jZSAqL1xuICBzdGF0aWMgZ2V0KCkge1xuICAgIGlmICghdGhpcy5fc2hhcmVkSW5zdGFuY2UpIHRoaXMuX3NoYXJlZEluc3RhbmNlID0gbmV3IFBhcnNlck1hbmFnZXIoKTtcbiAgICByZXR1cm4gdGhpcy5fc2hhcmVkSW5zdGFuY2U7XG4gIH1cblxuICBwcml2YXRlIF9yZWdpc3RlcmVkQ3JlYXRvcnM6IFBhcnRpYWw8e1xuICAgIFtLIGluIElHTFRGUGFyc2FibGVLZXlzXTogTWFwPHN0cmluZywgRGF0YUNyZWF0b3I8Sz4+O1xuICB9PiA9IHt9O1xuXG4gIHByaXZhdGUgX3JlZ2lzdGVyZWRQb3N0RXh0ZW5zaW9uczogUGFydGlhbDx7XG4gICAgW0sgaW4gSUdMVEZQYXJzYWJsZUtleXNdOiBNYXA8c3RyaW5nLCBQb3N0RXh0ZW5zaW9uPEs+PjtcbiAgfT4gPSB7fTtcblxuICBwcml2YXRlIF9yZWdpc3RlcmVkRXh0ZW5zaW9uczogU2V0PHN0cmluZz4gPSBuZXcgU2V0KCk7XG5cbiAgaGFzUmVnaXN0ZXJlZEV4dGVuc2lvbihpbkV4dGVuc2lvbjogc3RyaW5nKSB7XG4gICAgcmV0dXJuIHRoaXMuX3JlZ2lzdGVyZWRFeHRlbnNpb25zLmhhcyhpbkV4dGVuc2lvbik7XG4gIH1cblxuICByZWdpc3RlckNyZWF0b3I8SyBleHRlbmRzIElHTFRGUGFyc2FibGVLZXlzPihpbkNyZWF0b3I6IERhdGFDcmVhdG9yPEs+KSB7XG4gICAgY29uc3QgeyB0YXJnZXRGaWVsZCwgZXh0ZW5zaW9uTmFtZSB9ID0gaW5DcmVhdG9yO1xuXG4gICAgY29uc3QgeyBfcmVnaXN0ZXJlZENyZWF0b3JzLCBfcmVnaXN0ZXJlZEV4dGVuc2lvbnMgfSA9IHRoaXM7XG5cbiAgICBjb25zdCBtYXAgPSBfcmVnaXN0ZXJlZENyZWF0b3JzW3RhcmdldEZpZWxkXSB8fCBuZXcgTWFwKCk7XG4gICAgX3JlZ2lzdGVyZWRDcmVhdG9yc1t0YXJnZXRGaWVsZF0gPSBtYXA7XG5cbiAgICBjb25zdCBleHQgPSBleHRlbnNpb25OYW1lIHx8IF9fZGVmYXVsdENyZWF0b3JFeHRlbnNpb25OYW1lO1xuICAgIGlmIChtYXAuaGFzKGV4dCkpXG4gICAgICBfbG9nZ2VyXG4gICAgICAgIC53YXJuKCdnbHRmLWFzc2V0LWNvcmUnKVxuICAgICAgICA/Lm91dChgcmVwbGFjZSBhc3NldCBjcmVhdG9yICR7dGFyZ2V0RmllbGR9LiR7ZXh0fWApO1xuXG4gICAgbWFwLnNldChleHQsIGluQ3JlYXRvcik7XG5cbiAgICBfcmVnaXN0ZXJlZEV4dGVuc2lvbnMuYWRkKGV4dCk7XG5cbiAgICBfbG9nZ2VyLmxvZygnZ2x0Zi1hc3NldC1jb3JlJyk/Lm91dChgcmVnaXN0ZXJlZCAke2luQ3JlYXRvci5sYWJlbH1gKTtcbiAgfVxuXG4gIC8qKiDms6jlhowgcG9zdEV4dGVuc2lvbiAqL1xuICByZWdpc3RlclBvc3RFeHRlbnNpb248SyBleHRlbmRzIElHTFRGUGFyc2FibGVLZXlzPihcbiAgICBpbkV4dGVuc2lvbjogUG9zdEV4dGVuc2lvbjxLPlxuICApIHtcbiAgICBjb25zdCB7IF9yZWdpc3RlcmVkUG9zdEV4dGVuc2lvbnMsIF9yZWdpc3RlcmVkRXh0ZW5zaW9ucyB9ID0gdGhpcztcbiAgICBjb25zdCB7IHRhcmdldEZpZWxkLCBleHRlbnNpb25OYW1lIH0gPSBpbkV4dGVuc2lvbjtcblxuICAgIGNvbnN0IG1hcCA9IF9yZWdpc3RlcmVkUG9zdEV4dGVuc2lvbnNbdGFyZ2V0RmllbGRdIHx8IG5ldyBNYXAoKTtcbiAgICBfcmVnaXN0ZXJlZFBvc3RFeHRlbnNpb25zW3RhcmdldEZpZWxkXSA9IG1hcDtcblxuICAgIGlmIChtYXAuaGFzKGV4dGVuc2lvbk5hbWUpKVxuICAgICAgX2xvZ2dlclxuICAgICAgICAud2FybignZ2x0Zi1hc3NldC1jb3JlJylcbiAgICAgICAgPy5vdXQoYHJlcGxhY2UgcG9zdEV4dGVuc2lvbiAke3RhcmdldEZpZWxkfS4ke2V4dGVuc2lvbk5hbWV9YCk7XG5cbiAgICBtYXAuc2V0KGV4dGVuc2lvbk5hbWUsIGluRXh0ZW5zaW9uKTtcbiAgICBfcmVnaXN0ZXJlZEV4dGVuc2lvbnMuYWRkKGV4dGVuc2lvbk5hbWUpO1xuXG4gICAgX2xvZ2dlci5sb2coJ2dsdGYtYXNzZXQtY29yZScpPy5vdXQoYHJlZ2lzdGVyZWQgJHtpbkV4dGVuc2lvbi5sYWJlbH1gKTtcbiAgfVxuXG4gIGZpbmRDcmVhdG9yPEsgZXh0ZW5kcyBJR0xURlBhcnNhYmxlS2V5cz4oXG4gICAgaW5LZXk6IEssXG4gICAgaW5FbGVtZW50OiBJR0xURlBhcnNhYmxlW0tdLFxuICAgIGluQ3R4OiBHTFRGQ29udGV4dEZDQ1xuICApIHtcbiAgICBjb25zdCB7IF9yZWdpc3RlcmVkQ3JlYXRvcnMgfSA9IHRoaXM7XG4gICAgY29uc3QgcmVnaXN0ZXJlZENyZWF0b3JzID0gX3JlZ2lzdGVyZWRDcmVhdG9yc1tpbktleV07XG4gICAgY29uc3QgeyBleHRlbnNpb25zIH0gPSBpbkVsZW1lbnQ7XG5cbiAgICBpZiAoZXh0ZW5zaW9ucykge1xuICAgICAgZm9yIChjb25zdCBrZXkgaW4gZXh0ZW5zaW9ucykge1xuICAgICAgICBpZiAoIWluQ3R4Lmhhc0V4dGVuc2lvbkZsYWcoa2V5KSkgY29udGludWU7XG4gICAgICAgIGNvbnN0IHBhcnNlciA9IHJlZ2lzdGVyZWRDcmVhdG9ycz8uZ2V0KGtleSk7XG4gICAgICAgIGlmIChwYXJzZXIpIHJldHVybiBwYXJzZXI7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHJlZ2lzdGVyZWRDcmVhdG9ycz8uZ2V0KF9fZGVmYXVsdENyZWF0b3JFeHRlbnNpb25OYW1lKTtcbiAgfVxuXG4gIGFzeW5jIHJ1bkNyZWF0b3I8SyBleHRlbmRzIElHTFRGUGFyc2FibGVLZXlzPihcbiAgICBpbktleTogSyxcbiAgICBpbkVsZW1lbnQ6IElJbmRleGVkRWxlbWVudDxJR0xURlBhcnNhYmxlW0tdPixcbiAgICBpbkFzc2V0OiBJR0xURkFzc2V0LFxuICAgIGluQ3R4OiBHTFRGQ29udGV4dEZDQyxcbiAgICBpbk9wdHM6IElHTFRGQXNzZXRPcHRpb25zXG4gICkge1xuICAgIGNvbnN0IGNyZWF0b3IgPSB0aGlzLmZpbmRDcmVhdG9yKGluS2V5LCBpbkVsZW1lbnQudmFsdWUsIGluQ3R4KTtcbiAgICBpZiAoIWNyZWF0b3IpXG4gICAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QoXG4gICAgICAgIG5ldyBFcnJvcihgYXNzZXQgY3JlYXRvciBub3QgZm91bmQgZm9yIGtleSBcIiR7aW5LZXl9XCJgKVxuICAgICAgKTtcblxuICAgIHJldHVybiBjcmVhdG9yLmV4ZWMoaW5FbGVtZW50LCBpbkFzc2V0LCBpbkN0eCwgaW5PcHRzKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBUT0RPOlxuICAgKiDlvZPliY0gcG9zdFByb2Nlc3Mg6YC76L6R5LuF5pSv5oyB5ZCM5q2l6YC76L6RKCDljIXmi6zmiYDmnIkgcG9zdFByb2Nlc3Nvci5wYXJzZSguLi4pIOW/hemhu+eri+WNs+e7k+aenCApXG4gICAqIOWQjue7reaUueaIkOaUr+aMgeW8guatpSFcbiAgICovXG4gIHJ1blBvc3RFeHRlbnNpb248SyBleHRlbmRzIElHTFRGUGFyc2FibGVLZXlzPihcbiAgICBpbktleTogSyxcbiAgICBpbkVsZW1lbnQ6IElJbmRleGVkRWxlbWVudDxJR0xURlBhcnNhYmxlW0tdPixcbiAgICBvdXRQYXJzZWQ6IElHTFRGUGFyc2VkW0tdLFxuICAgIGluQ3R4OiBHTFRGQ29udGV4dEZDQ1xuICApIHtcbiAgICBjb25zdCB7IF9yZWdpc3RlcmVkUG9zdEV4dGVuc2lvbnMgfSA9IHRoaXM7XG4gICAgY29uc3QgcG9zdEV4dHMgPSBfcmVnaXN0ZXJlZFBvc3RFeHRlbnNpb25zW2luS2V5XTtcbiAgICBjb25zdCB7IGV4dGVuc2lvbnM6IGluRXh0ZW5zaW9ucyB9ID0gaW5FbGVtZW50LnZhbHVlO1xuXG4gICAgY29uc3QgZmxhZ2dlZEV4dHMgPSBpbkN0eC5leHRlbnNpb25GbGFncztcblxuICAgIGZvciAoY29uc3Qga2V5IG9mIGZsYWdnZWRFeHRzLmtleXMoKSkge1xuICAgICAgY29uc3QgcG9zdEV4dCA9IHBvc3RFeHRzPy5nZXQoa2V5KTtcbiAgICAgIGlmICghcG9zdEV4dCkgY29udGludWU7XG4gICAgICBpZiAoXG4gICAgICAgIHBvc3RFeHQuc3RyYXRlZ3kgPT09IEVQb3N0RXh0ZW5zaW9uU3RyYXRlZ3kuTWF0Y2hTb3VyY2VUeXBlIHx8XG4gICAgICAgIChpbkV4dGVuc2lvbnMgJiYga2V5IGluIGluRXh0ZW5zaW9ucylcbiAgICAgIClcbiAgICAgICAgcG9zdEV4dC5wYXJzZShpbkVsZW1lbnQsIG91dFBhcnNlZCwgaW5DdHgpO1xuICAgIH1cbiAgICByZXR1cm4gb3V0UGFyc2VkO1xuICB9XG59XG5cbi8qKlxuICogY2xhc3MgZGVjb3JhdG9yIHVzZWQgdG8gcmVnaXN0ZXIgZ2x0ZiBhc3NldENyZWF0b3JcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQ3JlYXRvcjxLIGV4dGVuZHMgSUdMVEZQYXJzYWJsZUtleXM+KFxuICBpblNvdXJjZUtleTogSyxcbiAgaW5FeHRlbnNpb25OYW1lPzogc3RyaW5nXG4pIHtcbiAgcmV0dXJuIChcbiAgICBpbkNsYXNzOiBuZXcgKGtleTogSywgZXh0ZW5zaW9uOiBzdHJpbmcgfCB1bmRlZmluZWQpID0+IERhdGFDcmVhdG9yPEs+XG4gICkgPT4ge1xuICAgIFBhcnNlck1hbmFnZXIuZ2V0KCkucmVnaXN0ZXJDcmVhdG9yKFxuICAgICAgbmV3IGluQ2xhc3MoaW5Tb3VyY2VLZXksIGluRXh0ZW5zaW9uTmFtZSlcbiAgICApO1xuICB9O1xufVxuXG4vKipcbiAqIGNsYXNzIGRlY29yYXRvciB1c2VkIHRvIHJlZ2lzdGVyIGdsdGYgcG9zdEV4dGVuc2lvblxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJQb3N0RXh0ZW5zaW9uPEsgZXh0ZW5kcyBJR0xURlBhcnNhYmxlS2V5cz4oXG4gIGluU291cmNlS2V5OiBLLFxuICBpbkV4dGVuc2lvbk5hbWU6IHN0cmluZyxcbiAgaW5TdHJhdGVneTogRVBvc3RFeHRlbnNpb25TdHJhdGVneSA9IEVQb3N0RXh0ZW5zaW9uU3RyYXRlZ3kuTWF0Y2hFeHRlbnNpb25cbikge1xuICByZXR1cm4gKFxuICAgIGluQ2xhc3M6IG5ldyAoXG4gICAgICBrZXk6IEssXG4gICAgICBleHRlbnNpb246IHN0cmluZyxcbiAgICAgIHN0cmF0ZWd5OiBFUG9zdEV4dGVuc2lvblN0cmF0ZWd5XG4gICAgKSA9PiBQb3N0RXh0ZW5zaW9uPEs+XG4gICkgPT4ge1xuICAgIFBhcnNlck1hbmFnZXIuZ2V0KCkucmVnaXN0ZXJQb3N0RXh0ZW5zaW9uKFxuICAgICAgbmV3IGluQ2xhc3MoaW5Tb3VyY2VLZXksIGluRXh0ZW5zaW9uTmFtZSwgaW5TdHJhdGVneSlcbiAgICApO1xuICB9O1xufVxuIiwiaW1wb3J0IHsgTWF0NCwgU2tlbGV0b24gfSBmcm9tICdjYyc7XG5cbmltcG9ydCB7IElJbmRleGVkRWxlbWVudCwgSVNraW4gfSBmcm9tICdsaWItZ2x0Zic7XG5pbXBvcnQgeyBGYWN0b3J5UHJveHlDcmVhdG9yIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL2RhdGEtY3JlYXRvcic7XG5pbXBvcnQgeyByZWdpc3RlckNyZWF0b3IgfSBmcm9tICcuLi8uLi9jb3JlL2RhdGEtcGFyc2UvcGFyc2VyLW1hbmFnZXInO1xuaW1wb3J0IHsgSUdMVEZBc3NldCB9IGZyb20gJy4uLy4uL2NvcmUvZ2x0Zi1hc3NldC1pJztcbmltcG9ydCB7IEdMVEZDb250ZXh0RkNDIH0gZnJvbSAnLi4vLi4vY29yZS9nbHRmLWNvbnRleHQtZmNjJztcblxuQHJlZ2lzdGVyQ3JlYXRvcignc2tpbnMnKVxuZXhwb3J0IGNsYXNzIFNraW5QYXJzZXIgZXh0ZW5kcyBGYWN0b3J5UHJveHlDcmVhdG9yPCdza2lucyc+IHtcbiAgYXN5bmMgcGFyc2UoXG4gICAgaW5FbGVtZW50OiBJSW5kZXhlZEVsZW1lbnQ8SVNraW4+LFxuICAgIGluQXNzZXQ6IElHTFRGQXNzZXQsXG4gICAgaW5DdHg6IEdMVEZDb250ZXh0RkNDXG4gICkge1xuICAgIC8vIGdsdGZTa2luLnNrZWxldG9uOiDmjIkgY29jb3Mg5b2T5YmN6KGM5Li65p2lLCBza2VsZXRvbiByb290IOebtOaOpeaYr+acgOWkluWxguaguS4gKOi/meagt+S5n+acgOaWueS+vylcbiAgICBjb25zdCB7IGludmVyc2VCaW5kTWF0cmljZXMsIGpvaW50czogZ2x0ZkpvaW50cywgbmFtZSB9ID0gaW5FbGVtZW50LnZhbHVlO1xuXG4gICAgY29uc3Qgam9pbnRzID0gZ2x0ZkpvaW50cy5tYXAoKGpvaW50KSA9PiBpbkN0eC5ub2RlUGF0aChqb2ludCkgfHwgJycpO1xuICAgIGxldCBiaW5kUG9zZXM6IE1hdDRbXTtcbiAgICBpZiAoaW52ZXJzZUJpbmRNYXRyaWNlcyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBjb25zdCB7IGRhdGEgfSA9IGF3YWl0IGluQXNzZXQubG9hZEFzc2V0KFxuICAgICAgICAnYWNjZXNzb3JzJyxcbiAgICAgICAgaW52ZXJzZUJpbmRNYXRyaWNlc1xuICAgICAgKTtcbiAgICAgIGJpbmRQb3NlcyA9IFtdO1xuICAgICAgLy8g5pWw5o2u5a6e5rWL5pi+56S6OiBjb2NvcyDnmoQgYmluZFBvc2Ug562J5LqOIGdsdGYuaWJtLi4uICjlj43nmoQ/KVxuICAgICAgZm9yIChsZXQgaSA9IDAsIGwgPSBkYXRhLmxlbmd0aCAvIDE2OyBpICE9PSBsOyArK2kpIHtcbiAgICAgICAgYmluZFBvc2VzLnB1c2goTWF0NC5mcm9tQXJyYXkobmV3IE1hdDQoKSwgZGF0YSwgaSAqIDE2KSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGJpbmRQb3NlcyA9IGpvaW50cy5tYXAoKCkgPT4gTWF0NC5pZGVudGl0eShuZXcgTWF0NCgpKSk7XG4gICAgfVxuICAgIGNvbnN0IG91dCA9IG5ldyBTa2VsZXRvbihuYW1lKTtcbiAgICBvdXQuam9pbnRzID0gam9pbnRzO1xuICAgIG91dC5iaW5kcG9zZXMgPSBiaW5kUG9zZXM7XG4gICAgcmV0dXJuIG91dDtcbiAgfVxufVxuIiwiaW1wb3J0IHtcbiAgX19wcml2YXRlLFxuICBhbmltYXRpb24sXG4gIEFuaW1hdGlvbkNsaXAsXG4gIGpzLFxuICBNZXNoUmVuZGVyZXIsXG4gIFJlYWxDdXJ2ZSxcbn0gZnJvbSAnY2MnO1xuXG5pbXBvcnQge1xuICBJQW5pbWF0aW9uLFxuICBJQW5pbWF0aW9uQ2hhbm5lbCxcbiAgSUFuaW1hdGlvblNhbXBsZXIsXG4gIElJbmRleGVkRWxlbWVudCxcbiAgSW1tdXRhYmxlLFxufSBmcm9tICdsaWItZ2x0Zic7XG5pbXBvcnQgeyBfbG9nZ2VyIH0gZnJvbSAnLi4vLi4vbWlzYy9fbG9nZ2VyJztcblxuaW1wb3J0IHsgRmFjdG9yeVByb3h5Q3JlYXRvciB9IGZyb20gJy4uLy4uL2NvcmUvZGF0YS1wYXJzZS9kYXRhLWNyZWF0b3InO1xuaW1wb3J0IHsgcmVnaXN0ZXJDcmVhdG9yIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL3BhcnNlci1tYW5hZ2VyJztcbmltcG9ydCB7IElHTFRGQXNzZXQgfSBmcm9tICcuLi8uLi9jb3JlL2dsdGYtYXNzZXQtaSc7XG5pbXBvcnQgeyBHTFRGQ29udGV4dEZDQyB9IGZyb20gJy4uLy4uL2NvcmUvZ2x0Zi1jb250ZXh0LWZjYyc7XG5cbnR5cGUgRXhvdGljTm9kZUFuaW1hdGlvbiA9XG4gIF9fcHJpdmF0ZS5fY29jb3NfYW5pbWF0aW9uX2V4b3RpY19hbmltYXRpb25fZXhvdGljX2FuaW1hdGlvbl9fRXhvdGljTm9kZUFuaW1hdGlvbjtcblxudHlwZSBFeG90aWNBbmltYXRpb24gPSB7XG4gIGFkZE5vZGVBbmltYXRpb24ocGF0aDogc3RyaW5nKTogRXhvdGljTm9kZUFuaW1hdGlvbjtcbn07XG5cbnR5cGUgUmVhbEFycmF5VHJhY2sgPSB7fSAmIGFuaW1hdGlvbi5UcmFjaztcblxuY29uc3QgX19FeG90aWNBbmltYXRpb25Db25zdHJ1Y3RvciA9IGpzLmdldENsYXNzQnlOYW1lKFxuICAnY2MuYW5pbWF0aW9uLkV4b3RpY0FuaW1hdGlvbidcbik7XG5cbmNvbnN0IF9fUmVhbEFycmF5VHJhY2tDb25zdHJ1Y3RvciA9IGpzLmdldENsYXNzQnlOYW1lKFxuICAnY2MuYW5pbWF0aW9uLlJlYWxBcnJheVRyYWNrJ1xuKTtcblxuY29uc3QgX19SZWFsQ2hhbm5lbENvbnN0cnVjdG9yID0ganMuZ2V0Q2xhc3NCeU5hbWUoJ2NjLmFuaW1hdGlvbi5DaGFubmVsJyk7XG5cbnR5cGUgSUFuaW1hdGlvblBhcnNlZERhdGEgPSB7XG4gIGV4b3RpY0FuaW1hdGlvbjogRXhvdGljQW5pbWF0aW9uO1xuICBkdXJhdGlvbjogbnVtYmVyO1xuICBjYWNoZWROb2RlQW5pbWF0aW9uczogTWFwPHN0cmluZywgRXhvdGljTm9kZUFuaW1hdGlvbj47XG4gIHdlaWdodHNUcmFja3M6IGFuaW1hdGlvbi5UcmFja1tdO1xufTtcblxuQHJlZ2lzdGVyQ3JlYXRvcignYW5pbWF0aW9ucycpXG5leHBvcnQgY2xhc3MgQW5pbWF0aW9uUGFyc2VyIGV4dGVuZHMgRmFjdG9yeVByb3h5Q3JlYXRvcjwnYW5pbWF0aW9ucyc+IHtcbiAgYXN5bmMgcGFyc2UoXG4gICAgaW5FbGVtZW50OiBJSW5kZXhlZEVsZW1lbnQ8SUFuaW1hdGlvbj4sXG4gICAgaW5Bc3NldDogSUdMVEZBc3NldCxcbiAgICBpbkN0eDogR0xURkNvbnRleHRGQ0NcbiAgKSB7XG4gICAgY29uc3QgeyBuYW1lLCBjaGFubmVscywgc2FtcGxlcnMgfSA9IGluRWxlbWVudC52YWx1ZTtcblxuICAgIGNvbnN0IHBhcnNlZERhdGE6IElBbmltYXRpb25QYXJzZWREYXRhID0ge1xuICAgICAgZXhvdGljQW5pbWF0aW9uOiBuZXcgX19FeG90aWNBbmltYXRpb25Db25zdHJ1Y3RvcigpIGFzIEV4b3RpY0FuaW1hdGlvbixcbiAgICAgIGNhY2hlZE5vZGVBbmltYXRpb25zOiBuZXcgTWFwKCksXG4gICAgICB3ZWlnaHRzVHJhY2tzOiBbXSxcbiAgICAgIGR1cmF0aW9uOiAwLFxuICAgIH07XG5cbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIGNoYW5uZWxzLm1hcCgoY2hhbm5lbCwgaSkgPT5cbiAgICAgICAgcGFyc2VDaGFubmVsKGNoYW5uZWwsIGksIHNhbXBsZXJzLCBpbkFzc2V0LCBpbkN0eCwgcGFyc2VkRGF0YSlcbiAgICAgIClcbiAgICApO1xuXG4gICAgLy8gVE9ETzogaW50ZXJwb2xhdGlvbiAoaW4gZWFjaCBjaGFubmVsKSwgZnJhbWVSYXRlPz9cbiAgICBjb25zdCBvdXQgPSBuZXcgQW5pbWF0aW9uQ2xpcChuYW1lKTtcbiAgICAob3V0IGFzIGFueSkuX2V4b3RpY0FuaW1hdGlvbiA9IHBhcnNlZERhdGEuZXhvdGljQW5pbWF0aW9uO1xuICAgIGZvciAoY29uc3QgdHJhY2sgb2YgcGFyc2VkRGF0YS53ZWlnaHRzVHJhY2tzKSBvdXQuYWRkVHJhY2sodHJhY2spO1xuICAgIG91dC5lbmFibGVUcnNCbGVuZGluZyA9IHRydWU7IC8vPz8/XG4gICAgb3V0LmR1cmF0aW9uID0gcGFyc2VkRGF0YS5kdXJhdGlvbjtcbiAgICBvdXQud3JhcE1vZGUgPSBBbmltYXRpb25DbGlwLldyYXBNb2RlLkxvb3A7XG4gICAgcmV0dXJuIG91dDtcbiAgfVxufVxuXG5jb25zdCBwYXJzZUNoYW5uZWwgPSBhc3luYyAoXG4gIGluQ2hhbm5lbDogSW1tdXRhYmxlPElBbmltYXRpb25DaGFubmVsPixcbiAgaW5JbmRleDogbnVtYmVyLFxuICBpblNhbXBsZXJzOiBJbW11dGFibGU8SUFuaW1hdGlvblNhbXBsZXJbXT4sXG4gIGluQXNzZXQ6IElHTFRGQXNzZXQsXG4gIGluQ3R4OiBHTFRGQ29udGV4dEZDQyxcbiAgb3V0UGFyc2VkRGF0YTogSUFuaW1hdGlvblBhcnNlZERhdGFcbikgPT4ge1xuICBjb25zdCB7IHNhbXBsZXI6IGdsdGZTYW1wbGVyLCB0YXJnZXQ6IGdsdGZUYXJnZXQgfSA9IGluQ2hhbm5lbDtcbiAgY29uc3QgeyBub2RlLCBwYXRoOiBnbHRmUGF0aCB9ID0gZ2x0ZlRhcmdldDtcbiAgaWYgKG5vZGUgPT09IHVuZGVmaW5lZClcbiAgICB0aHJvdyBuZXcgRXJyb3IoYGNoYW5uZWxbJHtpbkluZGV4fV0udGFyZ2V0IGhhcyBubyBub2RlYCk7XG5cbiAgY29uc3QgdGFyZ2V0UGF0aCA9IGluQ3R4Lm5vZGVQYXRoKG5vZGUpO1xuICBpZiAoIXRhcmdldFBhdGgpXG4gICAgdGhyb3cgbmV3IEVycm9yKGBubyB2YWxpZCBwYXRoIGZvdW5kIGZvciBjaGFubmVsWyR7aW5JbmRleH1dLnRhcmdldGApO1xuXG4gIGNvbnN0IHNhbXBsZXIgPSBpblNhbXBsZXJzW2dsdGZTYW1wbGVyXTtcbiAgaWYgKCFzYW1wbGVyKVxuICAgIHRocm93IG5ldyBFcnJvcihgYmFkIGFuaW1hdGlvbiwgbm8gc2FtcGxlcnNbJHtnbHRmU2FtcGxlcn1dIGZvdW5kYCk7XG5cbiAgY29uc3QgeyBpbnB1dCwgaW50ZXJwb2xhdGlvbiA9ICdMSU5FQVInLCBvdXRwdXQgfSA9IHNhbXBsZXI7XG5cbiAgY29uc3QgW3sgZGF0YTogdGltZXMgfSwgeyBkYXRhOiB2YWx1ZXMgfV0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgaW5Bc3NldC5sb2FkQXNzZXQoJ2FjY2Vzc29ycycsIGlucHV0KSxcbiAgICBpbkFzc2V0LmxvYWRBc3NldCgnYWNjZXNzb3JzJywgb3V0cHV0KSxcbiAgXSk7XG5cbiAgaWYgKFxuICAgICEodGltZXMgaW5zdGFuY2VvZiBGbG9hdDMyQXJyYXkgfHwgdGltZXMgaW5zdGFuY2VvZiBGbG9hdDY0QXJyYXkpIHx8XG4gICAgISh2YWx1ZXMgaW5zdGFuY2VvZiBGbG9hdDMyQXJyYXkgfHwgdmFsdWVzIGluc3RhbmNlb2YgRmxvYXQ2NEFycmF5KVxuICApXG4gICAgdGhyb3cgbmV3IEVycm9yKFxuICAgICAgYGJhZCBkYXRhIHR5cGUgZm9yIGNoYW5uZWxbJHtpbkluZGV4fV06IGlucHV0IG9yIG91dHB1dCBub3QgZmxvYXQgYXJyYXkuLi5gXG4gICAgKTtcblxuICAvLyBkdXJhdGlvblxuICBjb25zdCBjaGFubmVsRW5kVGltZSA9IHRpbWVzW3RpbWVzLmxlbmd0aCAtIDFdIHx8IDA7XG4gIGlmIChjaGFubmVsRW5kVGltZSA+IG91dFBhcnNlZERhdGEuZHVyYXRpb24pXG4gICAgb3V0UGFyc2VkRGF0YS5kdXJhdGlvbiA9IGNoYW5uZWxFbmRUaW1lO1xuXG4gIHN3aXRjaCAoZ2x0ZlBhdGgpIHtcbiAgICBjYXNlICdyb3RhdGlvbic6XG4gICAgICBnZXRPckNyZWF0ZU5vZGVBbmltYXRpb24oXG4gICAgICAgIHRhcmdldFBhdGgsXG4gICAgICAgIG91dFBhcnNlZERhdGEuY2FjaGVkTm9kZUFuaW1hdGlvbnMsXG4gICAgICAgIG91dFBhcnNlZERhdGEuZXhvdGljQW5pbWF0aW9uXG4gICAgICApLmNyZWF0ZVJvdGF0aW9uKHRpbWVzLCB2YWx1ZXMpO1xuICAgICAgYnJlYWs7XG5cbiAgICBjYXNlICdzY2FsZSc6XG4gICAgICBnZXRPckNyZWF0ZU5vZGVBbmltYXRpb24oXG4gICAgICAgIHRhcmdldFBhdGgsXG4gICAgICAgIG91dFBhcnNlZERhdGEuY2FjaGVkTm9kZUFuaW1hdGlvbnMsXG4gICAgICAgIG91dFBhcnNlZERhdGEuZXhvdGljQW5pbWF0aW9uXG4gICAgICApLmNyZWF0ZVNjYWxlKHRpbWVzLCB2YWx1ZXMpO1xuICAgICAgYnJlYWs7XG5cbiAgICBjYXNlICd0cmFuc2xhdGlvbic6XG4gICAgICBnZXRPckNyZWF0ZU5vZGVBbmltYXRpb24oXG4gICAgICAgIHRhcmdldFBhdGgsXG4gICAgICAgIG91dFBhcnNlZERhdGEuY2FjaGVkTm9kZUFuaW1hdGlvbnMsXG4gICAgICAgIG91dFBhcnNlZERhdGEuZXhvdGljQW5pbWF0aW9uXG4gICAgICApLmNyZWF0ZVBvc2l0aW9uKHRpbWVzLCB2YWx1ZXMpO1xuICAgICAgYnJlYWs7XG5cbiAgICBjYXNlICd3ZWlnaHRzJzpcbiAgICAgIGNvbnN0IHRyYWNrID0gY3JlYXRlV2VpZ2h0c1RyYWNrKHRhcmdldFBhdGgsIFsuLi50aW1lc10sIHZhbHVlcyk7XG4gICAgICBpZiAodHJhY2spIG91dFBhcnNlZERhdGEud2VpZ2h0c1RyYWNrcy5wdXNoKHRyYWNrKTtcbiAgICAgIGJyZWFrO1xuXG4gICAgZGVmYXVsdDpcbiAgICAgIF9sb2dnZXJcbiAgICAgICAgLndhcm4oJ3BhcnNlci5hbmknKVxuICAgICAgICA/Lm91dChgaWdub3JlZCBpbnZhbGlkIGFuaW1hdGlvbiB0YXJnZXQgcGF0aCAgXCIke2dsdGZQYXRofVwiYCk7XG4gICAgICBicmVhaztcbiAgfVxufTtcblxuY29uc3QgZ2V0T3JDcmVhdGVOb2RlQW5pbWF0aW9uID0gKFxuICBpblRhcmdldFBhdGg6IHN0cmluZyxcbiAgaW5NYXA6IE1hcDxzdHJpbmcsIEV4b3RpY05vZGVBbmltYXRpb24+LFxuICBpbkFuaTogRXhvdGljQW5pbWF0aW9uXG4pID0+IHtcbiAgY29uc3QgY2FjaGUgPSBpbk1hcC5nZXQoaW5UYXJnZXRQYXRoKTtcbiAgaWYgKGNhY2hlKSByZXR1cm4gY2FjaGU7XG4gIGNvbnN0IG5ld0NhY2hlID0gaW5BbmkuYWRkTm9kZUFuaW1hdGlvbihpblRhcmdldFBhdGgpO1xuICBpbk1hcC5zZXQoaW5UYXJnZXRQYXRoLCBuZXdDYWNoZSk7XG4gIHJldHVybiBuZXdDYWNoZTtcbn07XG5cbmNvbnN0IGNyZWF0ZVdlaWdodHNUcmFjayA9IChcbiAgaW5UYXJnZXRQYXRoOiBzdHJpbmcsXG4gIGluVGltZXM6IG51bWJlcltdLFxuICBpblZhbHVlczogQXJyYXlMaWtlPG51bWJlcj5cbikgPT4ge1xuICBjb25zdCBuQ2hhbm5lbHMgPSBpblRpbWVzLmxlbmd0aCA/IGluVmFsdWVzLmxlbmd0aCAvIGluVGltZXMubGVuZ3RoIDogMDtcbiAgaWYgKCFuQ2hhbm5lbHMpIHJldHVybiB1bmRlZmluZWQ7XG5cbiAgLy8gbmV3IHRyYWNrIVxuICBjb25zdCB0cmFjayA9IG5ldyBfX1JlYWxBcnJheVRyYWNrQ29uc3RydWN0b3IoKSBhcyBSZWFsQXJyYXlUcmFjaztcblxuICBjb25zdCB0cmFja1BhdGggPSBuZXcgYW5pbWF0aW9uLlRyYWNrUGF0aCgpO1xuICB0cmFja1BhdGgudG9IaWVyYXJjaHkoaW5UYXJnZXRQYXRoKTtcbiAgdHJhY2tQYXRoLnRvQ29tcG9uZW50KE1lc2hSZW5kZXJlcik7XG5cbiAgdHJhY2sucGF0aCA9IHRyYWNrUGF0aDtcbiAgdHJhY2sucHJveHkgPSBuZXcgYW5pbWF0aW9uLk1vcnBoV2VpZ2h0c0FsbFZhbHVlUHJveHkoKTtcblxuICBmb3IgKGxldCBpID0gMCwgaWwgPSBuQ2hhbm5lbHM7IGkgIT09IGlsOyArK2kpIHtcbiAgICBjb25zdCBjdXJ2ZSA9IG5ldyBSZWFsQ3VydmUoKTtcbiAgICBjb25zdCBjaGFuZWxWYWx1ZXM6IG51bWJlcltdID0gW107XG5cbiAgICBmb3IgKGxldCBqID0gMCwgamwgPSBpblRpbWVzLmxlbmd0aDsgaiAhPT0gamw7ICsraikge1xuICAgICAgY2hhbmVsVmFsdWVzLnB1c2goaW5WYWx1ZXNbaiAqIG5DaGFubmVscyArIGldKTtcbiAgICB9XG4gICAgY3VydmUuYXNzaWduU29ydGVkKGluVGltZXMsIGNoYW5lbFZhbHVlcyk7XG4gICAgY29uc3QgdHJhY2tDaGFubmVsID0gbmV3IF9fUmVhbENoYW5uZWxDb25zdHJ1Y3RvcihjdXJ2ZSk7XG5cbiAgICAodHJhY2sgYXMgYW55KS5fY2hhbm5lbHNbaV0gPSB0cmFja0NoYW5uZWw7XG4gIH1cblxuICByZXR1cm4gdHJhY2s7XG59O1xuIiwiaW1wb3J0IHsgSUJsb2IgfSBmcm9tICcuL2Jsb2InO1xuXG4vKipcbiAqIOeUseWkluWxguebtOaOpeaPkOS+m1wi5Y2VYnVmZmVyXCLnmoTmg4XlhrUuXG4gKiBtZXNoIGluZGljZXMg5ZKMIGludGVybGVhdmluZyBhdHRyaWJ1dGVzIOS4pOenjeaDheWGtei1sOi/meS4qiBibG9iLlxuICovXG5leHBvcnQgY2xhc3MgRGlyZWN0QnVmZmVyQmxvYiBpbXBsZW1lbnRzIElCbG9iIHtcbiAgcHVibGljIHJlYWRvbmx5IHRhZz86IHN0cmluZztcblxuICBwcml2YXRlIF9idWZmZXI6IEFycmF5QnVmZmVyTGlrZTtcbiAgcHJpdmF0ZSBfYnl0ZU9mZnNldDogbnVtYmVyO1xuICBwcml2YXRlIF9jb3VudDogbnVtYmVyO1xuICBwcml2YXRlIF9zdHJpZGU6IG51bWJlcjtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBpbkJ1ZmZlcjogQXJyYXlCdWZmZXJMaWtlLFxuICAgIGluQnl0ZU9mZnNldDogbnVtYmVyLFxuICAgIGluQ291bnQ6IG51bWJlcixcbiAgICBpblN0cmlkZTogbnVtYmVyLFxuICAgIGluVGFnPzogc3RyaW5nXG4gICkge1xuICAgIHRoaXMuX2J1ZmZlciA9IGluQnVmZmVyO1xuICAgIHRoaXMuX2J5dGVPZmZzZXQgPSBpbkJ5dGVPZmZzZXQ7XG4gICAgdGhpcy5fY291bnQgPSBpbkNvdW50O1xuICAgIHRoaXMuX3N0cmlkZSA9IGluU3RyaWRlO1xuICAgIHRoaXMudGFnID0gaW5UYWc7XG4gIH1cblxuICBnZXRDb3VudCgpIHtcbiAgICByZXR1cm4gdGhpcy5fY291bnQ7XG4gIH1cblxuICBnZXRCeXRlT2Zmc2V0KCkge1xuICAgIHJldHVybiB0aGlzLl9ieXRlT2Zmc2V0O1xuICB9XG5cbiAgZ2V0Qnl0ZUxlbmd0aCgpIHtcbiAgICByZXR1cm4gdGhpcy5fc3RyaWRlICogdGhpcy5fY291bnQ7XG4gIH1cblxuICBnZXRTdHJpZGUoKSB7XG4gICAgcmV0dXJuIHRoaXMuX3N0cmlkZTtcbiAgfVxuXG4gIGdldERpcmVjdEJ1ZmZlcigpIHtcbiAgICByZXR1cm4gdGhpcy5fYnVmZmVyO1xuICB9XG5cbiAgd3JpdGUoaW5CdWZmZXI6IEFycmF5QnVmZmVyLCBpbk9mZnNldDogbnVtYmVyKSB7XG4gICAgY29uc3QgeyBfYnVmZmVyLCBfYnl0ZU9mZnNldCB9ID0gdGhpcztcbiAgICBjb25zdCBteURhdGEgPSBuZXcgVWludDhBcnJheShfYnVmZmVyLCBfYnl0ZU9mZnNldCwgdGhpcy5nZXRCeXRlTGVuZ3RoKCkpO1xuICAgIG5ldyBVaW50OEFycmF5KGluQnVmZmVyKS5zZXQobXlEYXRhLCBpbk9mZnNldCk7XG4gIH1cbn1cbiIsImltcG9ydCB7IElCbG9iIH0gZnJvbSAnLi9ibG9iJztcbmltcG9ydCB7IE1lc2ggfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBfbG9nZ2VyIH0gZnJvbSAnLi4vbWlzYy9fbG9nZ2VyJztcblxuZXhwb3J0IGNsYXNzIEJsb2JDb21iaW5lciB7XG4gIHByaXZhdGUgX2NhY2hlZEJsb2JzOiBNYXA8SUJsb2IsIE1lc2guSUJ1ZmZlclZpZXc+ID0gbmV3IE1hcCgpO1xuXG4gIGFkZChpbkJsb2I6IElCbG9iKSB7XG4gICAgY29uc3QgeyBfY2FjaGVkQmxvYnMgfSA9IHRoaXM7XG4gICAgY29uc3QgY2FjaGVkVmlldyA9IF9jYWNoZWRCbG9icy5nZXQoaW5CbG9iKTtcbiAgICBpZiAoY2FjaGVkVmlldykge1xuICAgICAgX2xvZ2dlci53YXJuKCdibG9iLWNvbWJpbmVyJyk/Lm91dCgnQmxvYkNvbWJpbmVyLmFkZCBkdXBsaWNhdGVkLi4uJyk7XG4gICAgICByZXR1cm4gY2FjaGVkVmlldztcbiAgICB9XG4gICAgY29uc3QgdmlldzogTWVzaC5JQnVmZmVyVmlldyA9IHtcbiAgICAgIGNvdW50OiBpbkJsb2IuZ2V0Q291bnQoKSxcbiAgICAgIG9mZnNldDogaW5CbG9iLmdldEJ5dGVPZmZzZXQoKSxcbiAgICAgIGxlbmd0aDogaW5CbG9iLmdldEJ5dGVMZW5ndGgoKSxcbiAgICAgIHN0cmlkZTogaW5CbG9iLmdldFN0cmlkZSgpLFxuICAgIH07XG4gICAgX2NhY2hlZEJsb2JzLnNldChpbkJsb2IsIHZpZXcpO1xuICAgIHJldHVybiB2aWV3O1xuICB9XG5cbiAgY29tYmluZShpblRhZz86IHN0cmluZykge1xuICAgIGNvbnN0IHVuaXFEaXJlY3RCdWZmZXIgPSB0aGlzLl9nZXRVbmlxdWVEaXJlY3RCdWZmZXIoKTtcbiAgICBpZiAodW5pcURpcmVjdEJ1ZmZlcikgcmV0dXJuIG5ldyBVaW50OEFycmF5KHVuaXFEaXJlY3RCdWZmZXIpO1xuXG4gICAgLy8g55Sf5oiQ5pawYnVmZmVy5bm26L+U5ZueXG4gICAgY29uc3QgeyBfY2FjaGVkQmxvYnMgfSA9IHRoaXM7XG4gICAgbGV0IHRvdGFsTGVuID0gMDtcblxuICAgIGNvbnN0IGRhdGFUb1dyaXRlOiB7XG4gICAgICBibG9iOiBJQmxvYjtcbiAgICAgIG9mZnNldDogbnVtYmVyO1xuICAgIH1bXSA9IFtdO1xuXG4gICAgZm9yIChjb25zdCBbYmxvYiwgdmlld10gb2YgX2NhY2hlZEJsb2JzKSB7XG4gICAgICBkYXRhVG9Xcml0ZS5wdXNoKHsgYmxvYiwgb2Zmc2V0OiB0b3RhbExlbiB9KTtcbiAgICAgIC8vIHJlc2V0IGJ1ZmZlclZpZXcgb2Zmc2V0LlxuICAgICAgdmlldy5vZmZzZXQgPSB0b3RhbExlbjtcbiAgICAgIHRvdGFsTGVuICs9IGJsb2IuZ2V0Qnl0ZUxlbmd0aCgpO1xuICAgICAgLy8gW0lOIFFVRVNUSU9OXSDlvoXnoJTnqbY6IOaYr+WQpuacieW/heimgSBwYWRkaW5nP1xuICAgICAgY29uc3QgcmVtYWluZGVyID0gdG90YWxMZW4gJSA0O1xuICAgICAgaWYgKHJlbWFpbmRlciAhPT0gMCkgdG90YWxMZW4gKz0gNCAtIHJlbWFpbmRlcjtcbiAgICB9XG4gICAgLy8gX2xvZ2dlclxuICAgIC8vICAgLndhcm4oJ2Jsb2ItY29tYmluZXInKVxuICAgIC8vICAgPy5vdXQoXG4gICAgLy8gICAgIGB0cnkgZGlyZWN0bHkgdXNlIGludGVybGVhdmluZyBmYWlsZWQke1xuICAgIC8vICAgICAgIGluVGFnID8gYCBcIiR7aW5UYWd9XCJgIDogJydcbiAgICAvLyAgICAgfSwgd2lsbCBmb3JjZSBjb3B5IGJ1ZmZlcnMuLi5gXG4gICAgLy8gICApO1xuXG4gICAgY29uc3QgYWIgPSBuZXcgQXJyYXlCdWZmZXIodG90YWxMZW4pO1xuXG4gICAgZm9yIChjb25zdCB7IGJsb2IsIG9mZnNldCB9IG9mIGRhdGFUb1dyaXRlKSB7XG4gICAgICBibG9iLndyaXRlKGFiLCBvZmZzZXQpO1xuICAgIH1cblxuICAgIHJldHVybiBuZXcgVWludDhBcnJheShhYik7XG4gIH1cblxuICBwcml2YXRlIF9nZXRVbmlxdWVEaXJlY3RCdWZmZXIoKSB7XG4gICAgY29uc3QgeyBfY2FjaGVkQmxvYnMgfSA9IHRoaXM7XG4gICAgbGV0IGZvdW5kQnVmZmVyOiBBcnJheUJ1ZmZlckxpa2UgfCB1bmRlZmluZWQgPSB1bmRlZmluZWQ7XG4gICAgZm9yIChjb25zdCBibG9iIG9mIF9jYWNoZWRCbG9icy5rZXlzKCkpIHtcbiAgICAgIGNvbnN0IGJsb2JCdWZmZXIgPSBibG9iLmdldERpcmVjdEJ1ZmZlcigpO1xuICAgICAgaWYgKGJsb2JCdWZmZXIgPT09IG51bGwpIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICBpZiAoZm91bmRCdWZmZXIgPT09IHVuZGVmaW5lZCkgZm91bmRCdWZmZXIgPSBibG9iQnVmZmVyO1xuICAgICAgZWxzZSBpZiAoZm91bmRCdWZmZXIgIT09IGJsb2JCdWZmZXIpIHJldHVybiB1bmRlZmluZWQ7XG4gICAgfVxuICAgIHJldHVybiBmb3VuZEJ1ZmZlcjtcbiAgfVxufVxuIiwiaW1wb3J0IHsgRVNhbXBsZXJGaWx0ZXIsIEVTYW1wbGVyV3JhcCB9IGZyb20gJ2xpYi1nbHRmJztcbmltcG9ydCB7IENvbG9yLCBkaXJlY3RvciwgZ2Z4LCBUZXh0dXJlMkQsIFZlYzMgfSBmcm9tICdjYyc7XG5cbmV4cG9ydCBjbGFzcyBIZWxwZXIge1xuICAvKiogZ2x0ZiBjb2xvciAobnVtYmVyWzRdKSB0byBjb2NvcyBDb2xvciAqL1xuICBzdGF0aWMgbjRUb0NvbG9yKGluQXJyYXk6IEFycmF5TGlrZTxudW1iZXI+KSB7XG4gICAgcmV0dXJuIG5ldyBDb2xvcihcbiAgICAgIGluQXJyYXlbMF0gKiAyNTUsXG4gICAgICBpbkFycmF5WzFdICogMjU1LFxuICAgICAgaW5BcnJheVsyXSAqIDI1NSxcbiAgICAgIGluQXJyYXkubGVuZ3RoID4gMyA/IGluQXJyYXlbM10gKiAyNTUgOiAyNTVcbiAgICApO1xuICB9XG5cbiAgLyoqIGdsdGYgYWxwaGFNb2RlIHRvIGNvY29zIGJsZW5kVGFyZ2V0ICovXG4gIHN0YXRpYyBhbHBoYU1vZGVUb0JsZW5kVGFyZ2V0KGluQWxwaGFNb2RlOiAnT1BBUVVFJyB8ICdNQVNLJyB8ICdCTEVORCcpIHtcbiAgICBjb25zdCB7IEJsZW5kRmFjdG9yIH0gPSBnZng7XG4gICAgc3dpdGNoIChpbkFscGhhTW9kZSkge1xuICAgICAgY2FzZSAnQkxFTkQnOlxuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGJsZW5kOiB0cnVlLFxuICAgICAgICAgIGJsZW5kRHN0OiBCbGVuZEZhY3Rvci5PTkVfTUlOVVNfU1JDX0FMUEhBLFxuICAgICAgICAgIGJsZW5kRHN0QWxwaGE6IEJsZW5kRmFjdG9yLk9ORV9NSU5VU19TUkNfQUxQSEEsXG4gICAgICAgICAgYmxlbmRTcmM6IEJsZW5kRmFjdG9yLlNSQ19BTFBIQSxcbiAgICAgICAgfTtcbiAgICAgIGNhc2UgJ01BU0snOlxuICAgICAgLy8gIFRPRE86TUFTS1xuICAgICAgZGVmYXVsdDpcbiAgICAgICAgcmV0dXJuIHt9O1xuICAgIH1cbiAgfVxuXG4gIC8qKiBnbHRmIHNhbXBsZXIgd3JhcCB0byBjb2NvcyBzYW1wbGVyV3JhcCAqL1xuICBzdGF0aWMgd3JhcFRvQ29jb3NXcmFwKGluV3JhcDogRVNhbXBsZXJXcmFwKSB7XG4gICAgc3dpdGNoIChpbldyYXApIHtcbiAgICAgIGNhc2UgRVNhbXBsZXJXcmFwLkNMQU1QX1RPX0VER0U6XG4gICAgICAgIHJldHVybiBUZXh0dXJlMkQuV3JhcE1vZGUuQ0xBTVBfVE9fRURHRTtcbiAgICAgIGNhc2UgRVNhbXBsZXJXcmFwLk1JUlJPUkVEX1JFUEVBVDpcbiAgICAgICAgcmV0dXJuIFRleHR1cmUyRC5XcmFwTW9kZS5NSVJST1JFRF9SRVBFQVQ7XG4gICAgICBkZWZhdWx0OlxuICAgICAgICByZXR1cm4gVGV4dHVyZTJELldyYXBNb2RlLlJFUEVBVDtcbiAgICB9XG4gIH1cblxuICAvKiogZ2x0ZiBzYW1wbGVyIGZpbHRlciB0byBjb2NvcyBzYW1wbGVyRmlsdGVyICovXG4gIHN0YXRpYyBmaWx0ZXJUb0NvY29zRmlsdGVyKGluRmlsdGVyOiBFU2FtcGxlckZpbHRlcikge1xuICAgIHN3aXRjaCAoaW5GaWx0ZXIpIHtcbiAgICAgIGNhc2UgRVNhbXBsZXJGaWx0ZXIuTElORUFSOlxuICAgICAgY2FzZSBFU2FtcGxlckZpbHRlci5MSU5FQVJfTUlQTUFQX0xJTkVBUjpcbiAgICAgIGNhc2UgRVNhbXBsZXJGaWx0ZXIuTElORUFSX01JUE1BUF9ORUFSRVNUOlxuICAgICAgICByZXR1cm4gVGV4dHVyZTJELkZpbHRlci5MSU5FQVI7XG4gICAgICBjYXNlIEVTYW1wbGVyRmlsdGVyLk5FQVJFU1Q6XG4gICAgICBjYXNlIEVTYW1wbGVyRmlsdGVyLk5FQVJFU1RfTUlQTUFQX0xJTkVBUjpcbiAgICAgIGNhc2UgRVNhbXBsZXJGaWx0ZXIuTkVBUkVTVF9NSVBNQVBfTkVBUkVTVDpcbiAgICAgICAgcmV0dXJuIFRleHR1cmUyRC5GaWx0ZXIuTkVBUkVTVDtcbiAgICB9XG4gIH1cblxuICBzdGF0aWMgYXJlQXJyYXlzRXF1YWw8VD4oaW5BOiBBcnJheUxpa2U8VD4sIGluQjogQXJyYXlMaWtlPFQ+KSB7XG4gICAgaWYgKGluQSA9PT0gaW5CKSByZXR1cm4gdHJ1ZTtcbiAgICBpZiAoaW5BLmxlbmd0aCAhPT0gaW5CLmxlbmd0aCkgcmV0dXJuIGZhbHNlO1xuICAgIGZvciAobGV0IGkgPSAwLCBsID0gaW5BLmxlbmd0aDsgaSAhPT0gbDsgKytpKSB7XG4gICAgICBpZiAoaW5BW2ldICE9PSBpbkJbaV0pIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBzdGF0aWMgbWVyZ2VNaW5NYXgoXG4gICAgaW5NZXRob2Q6ICdtaW4nIHwgJ21heCcsXG4gICAgaW5WYWx1ZTogVmVjMyB8IEFycmF5TGlrZTxudW1iZXI+LFxuICAgIG91dD86IFZlYzNcbiAgKSB7XG4gICAgbGV0IGluWCwgaW5ZLCBpblo7XG4gICAgaWYgKGluVmFsdWUgaW5zdGFuY2VvZiBWZWMzKSB7XG4gICAgICBpblggPSBpblZhbHVlLng7XG4gICAgICBpblkgPSBpblZhbHVlLnk7XG4gICAgICBpblogPSBpblZhbHVlLno7XG4gICAgfSBlbHNlIHtcbiAgICAgIGluWCA9IGluVmFsdWVbMF07XG4gICAgICBpblkgPSBpblZhbHVlWzFdO1xuICAgICAgaW5aID0gaW5WYWx1ZVsyXTtcbiAgICB9XG5cbiAgICBjb25zdCBtZXRob2QgPSBpbk1ldGhvZCA9PT0gJ21pbicgPyBNYXRoLm1pbiA6IE1hdGgubWF4O1xuICAgIGlmICghb3V0KSByZXR1cm4gbmV3IFZlYzMoaW5YLCBpblksIGluWik7XG4gICAgZWxzZVxuICAgICAgcmV0dXJuIG91dC5zZXQoXG4gICAgICAgIG1ldGhvZChvdXQueCwgaW5YKSxcbiAgICAgICAgbWV0aG9kKG91dC55LCBpblkpLFxuICAgICAgICBtZXRob2Qob3V0LnosIGluWilcbiAgICAgICk7XG4gIH1cblxuICBzdGF0aWMgc3RySGFzaChpblN0cjogc3RyaW5nKSB7XG4gICAgbGV0IGhhc2ggPSAwO1xuICAgIGNvbnN0IGluTGVuID0gaW5TdHIubGVuZ3RoO1xuICAgIGlmIChpbkxlbiA9PT0gMCkgcmV0dXJuIGhhc2g7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBpbkxlbjsgaSsrKSB7XG4gICAgICBjb25zdCBjaHIgPSBpblN0ci5jaGFyQ29kZUF0KGkpO1xuICAgICAgaGFzaCA9IChoYXNoIDw8IDUpIC0gaGFzaCArIGNocjtcbiAgICAgIGhhc2ggfD0gMDsgLy8gQ29udmVydCB0byAzMmJpdCBpbnRlZ2VyXG4gICAgfVxuICAgIHJldHVybiBoYXNoO1xuICB9XG5cbiAgc3RhdGljIGlzQUJhc2U2NFVybChpblN0cjogc3RyaW5nKSB7XG4gICAgcmV0dXJuIC9eZGF0YTooLis/KTtiYXNlNjQsLy50ZXN0KGluU3RyKTtcbiAgfVxuXG4gIHN0YXRpYyBkYXRhVXJsVmFsdWUoaW5Vcmw6IHN0cmluZykge1xuICAgIGNvbnN0IGV4ZWMgPSAvXmRhdGE6KC4rPyk7YmFzZTY0LC8uZXhlYyhpblVybCk7XG4gICAgaWYgKCFleGVjKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gaW5Vcmwuc3Vic3RyaW5nKGV4ZWNbMF0ubGVuZ3RoKTtcbiAgfVxuXG4gIHN0YXRpYyBpc0hEUigpIHtcbiAgICByZXR1cm4gISFkaXJlY3Rvci5yb290Py5waXBlbGluZS5waXBlbGluZVNjZW5lRGF0YS5pc0hEUjtcbiAgfVxufVxuIiwiaW1wb3J0IHsgc3lzIH0gZnJvbSAnY2MnO1xuaW1wb3J0IHsgSUJsb2IgfSBmcm9tICcuL2Jsb2InO1xuaW1wb3J0IHsgSVR5cGVkQXJyYXkgfSBmcm9tICdsaWItZ2x0Zic7XG5cbnR5cGUgTXlDYWNoZURhdGEgPSB7XG4gIGRhdGE6IElUeXBlZEFycmF5O1xuICBuQ29tcG9uZW50czogbnVtYmVyO1xufTtcblxuLyoqXG4gKiBQYWNraW5nIG11bHRpcGxlIGRhdGEgaW50byBhbiBpbnRlcmxlYXZpbmcgYmxvYiAoQXJyYXlCdWZmZXIpLlxuICogVXNlZCBmb3IgbWFraW5nIGEgcHJpbWl0aXZlIGRhdGEgd2hlbiBjcmVhdGluZyBhIE1lc2ggYXMgY29jb3MgcmVxdWlyZWQuXG4gKi9cbmV4cG9ydCBjbGFzcyBJbnRlcmxlYXZpbmdEYXRhQmxvYiBpbXBsZW1lbnRzIElCbG9iIHtcbiAgcHVibGljIHJlYWRvbmx5IHRhZz86IHN0cmluZztcblxuICBwcml2YXRlIF9jYWNoZWREYXRhOiBNeUNhY2hlRGF0YVtdID0gW107XG5cbiAgcHJpdmF0ZSBfY291bnQ6IG51bWJlciA9IDA7XG5cbiAgY29uc3RydWN0b3IoaW5UYWc/OiBzdHJpbmcpIHtcbiAgICB0aGlzLnRhZyA9IGluVGFnO1xuICB9XG5cbiAgZ2V0Q291bnQoKSB7XG4gICAgcmV0dXJuIHRoaXMuX2NvdW50O1xuICB9XG5cbiAgZ2V0U3RyaWRlKCkge1xuICAgIGNvbnN0IHsgX2NhY2hlZERhdGEgfSA9IHRoaXM7XG4gICAgbGV0IHN0cmlkZSA9IDA7XG4gICAgZm9yIChjb25zdCBjYWNoZSBvZiBfY2FjaGVkRGF0YSkge1xuICAgICAgY29uc3QgeyBkYXRhLCBuQ29tcG9uZW50cyB9ID0gY2FjaGU7XG4gICAgICBzdHJpZGUgKz0gZGF0YS5CWVRFU19QRVJfRUxFTUVOVCAqIG5Db21wb25lbnRzO1xuICAgIH1cbiAgICByZXR1cm4gc3RyaWRlO1xuICB9XG5cbiAgZ2V0Qnl0ZU9mZnNldCgpIHtcbiAgICByZXR1cm4gMDtcbiAgfVxuXG4gIGdldEJ5dGVMZW5ndGgoKSB7XG4gICAgcmV0dXJuIHRoaXMuX2NvdW50ICogdGhpcy5nZXRTdHJpZGUoKTtcbiAgfVxuXG4gIGdldERpcmVjdEJ1ZmZlcigpIHtcbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIGFkZChpbkRhdGE6IElUeXBlZEFycmF5LCBpbk5Db21wb25lbnRzOiBudW1iZXIpIHtcbiAgICB0aGlzLl9jYWNoZWREYXRhLnB1c2goeyBkYXRhOiBpbkRhdGEsIG5Db21wb25lbnRzOiBpbk5Db21wb25lbnRzIH0pO1xuICAgIHRoaXMuX2NvdW50ID0gTWF0aC5tYXgodGhpcy5fY291bnQsIGluRGF0YS5sZW5ndGggLyBpbk5Db21wb25lbnRzKTtcbiAgfVxuXG4gIHdyaXRlKGluQnVmZmVyOiBBcnJheUJ1ZmZlciwgaW5PZmZzZXQ6IG51bWJlcikge1xuICAgIGNvbnN0IHsgX2NhY2hlZERhdGEgfSA9IHRoaXM7XG4gICAgY29uc3QgdGFyZ2V0VmlldyA9IG5ldyBEYXRhVmlldyhpbkJ1ZmZlciwgaW5PZmZzZXQsIHRoaXMuZ2V0Qnl0ZUxlbmd0aCgpKTtcbiAgICBjb25zdCBzdHJpZGUgPSB0aGlzLmdldFN0cmlkZSgpO1xuICAgIGNvbnN0IHsgaXNMaXR0bGVFbmRpYW4gfSA9IHN5cztcbiAgICBsZXQgb2Zmc2V0ID0gMDtcbiAgICBmb3IgKGNvbnN0IHsgZGF0YSwgbkNvbXBvbmVudHMgfSBvZiBfY2FjaGVkRGF0YSkge1xuICAgICAgY29uc3QgbWV0aG9kID0gSW50ZXJsZWF2aW5nRGF0YUJsb2IuX2dldFNldHRpbmdNZXRob2QoZGF0YSk7XG4gICAgICBjb25zdCBlbGVtZW50U2l6ZSA9IGRhdGEuQllURVNfUEVSX0VMRU1FTlQgKiBuQ29tcG9uZW50cztcbiAgICAgIGZvciAobGV0IGkgPSAwLCBsID0gdGhpcy5nZXRDb3VudCgpOyBpICE9PSBsOyArK2kpIHtcbiAgICAgICAgY29uc3Qgc3RhcnQgPSBpICogc3RyaWRlICsgb2Zmc2V0O1xuICAgICAgICBmb3IgKGxldCBqID0gMCwgamwgPSBuQ29tcG9uZW50czsgaiAhPT0gamw7ICsraikge1xuICAgICAgICAgIHRhcmdldFZpZXdbbWV0aG9kXShcbiAgICAgICAgICAgIHN0YXJ0ICsgZGF0YS5CWVRFU19QRVJfRUxFTUVOVCAqIGosXG4gICAgICAgICAgICBkYXRhW25Db21wb25lbnRzICogaSArIGpdLFxuICAgICAgICAgICAgaXNMaXR0bGVFbmRpYW5cbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBvZmZzZXQgKz0gZWxlbWVudFNpemU7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGF0aWMgX2dldFNldHRpbmdNZXRob2QoaW5EYXRhOiBJVHlwZWRBcnJheSkge1xuICAgIHN3aXRjaCAoaW5EYXRhLmNvbnN0cnVjdG9yKSB7XG4gICAgICBjYXNlIEludDhBcnJheTpcbiAgICAgICAgcmV0dXJuICdzZXRJbnQ4JztcbiAgICAgIGNhc2UgVWludDhBcnJheTpcbiAgICAgICAgcmV0dXJuICdzZXRVaW50OCc7XG4gICAgICBjYXNlIEludDE2QXJyYXk6XG4gICAgICAgIHJldHVybiAnc2V0SW50MTYnO1xuICAgICAgY2FzZSBVaW50MTZBcnJheTpcbiAgICAgICAgcmV0dXJuICdzZXRVaW50MTYnO1xuICAgICAgY2FzZSBVaW50MzJBcnJheTpcbiAgICAgICAgcmV0dXJuICdzZXRVaW50MzInO1xuICAgICAgY2FzZSBGbG9hdDMyQXJyYXk6XG4gICAgICAgIHJldHVybiAnc2V0RmxvYXQzMic7XG4gICAgICBkZWZhdWx0OlxuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYHNldHRpbmcgbWV0aG9kIG5vdCBmb3VuZCBmb3I6ICR7aW5EYXRhLmNvbnN0cnVjdG9yfWApO1xuICAgIH1cbiAgfVxufVxuIiwiaW1wb3J0IHtcbiAgRUFjY2Vzc29yQ29tcG9uZW50VHlwZSxcbiAgRUFjY2Vzc29yVHlwZSxcbiAgR0xURixcbiAgR0xURkNvbnRleHRDb3JlLFxuICBJQWNjZXNzb3IsXG4gIEltbXV0YWJsZSxcbn0gZnJvbSAnbGliLWdsdGYnO1xuXG5pbXBvcnQgeyBnZngsIHN5cywgVmVjMyB9IGZyb20gJ2NjJztcbmltcG9ydCB7IEhlbHBlciB9IGZyb20gJy4vaGVscGVyJztcbmltcG9ydCB7IEludGVybGVhdmluZ0RhdGFCbG9iIH0gZnJvbSAnLi4vYmxvYi9pbnRlcmxlYXZpbmctZGF0YS1ibG9iJztcbmltcG9ydCB7IERpcmVjdEJ1ZmZlckJsb2IgfSBmcm9tICcuLi9ibG9iL2RpcmVjdC1idWZmZXItYmxvYic7XG5pbXBvcnQgeyBfbG9nZ2VyIH0gZnJvbSAnLi9fbG9nZ2VyJztcbmltcG9ydCB7IElHTFRGQXNzZXQgfSBmcm9tICcuLi9jb3JlL2dsdGYtYXNzZXQtaSc7XG5cbi8qKlxuICog5b2T5YmN5pSv5oyB55qEIGFjY2Vzc29yIOWIsCBnZnguRm9ybWF0IOagvOW8j+aYoOWwhC5cbiAqIOS4jeWujOaVtCwg5ZCO5pyf6YCa6L+H5rWL6K+V6KGl5YWFLlxuICovXG5jb25zdCBfX2FjY2Vzc29yVG9HRlhGb3JtYXRNYXA6IE1hcDxzdHJpbmcsIGdmeC5Gb3JtYXQ+ID0gbmV3IE1hcChbXG4gIC8vIHNjYWxhciBmbG9hdFxuICBbYFNDQUxBUl8ke0VBY2Nlc3NvckNvbXBvbmVudFR5cGUuRkxPQVR9YCwgZ2Z4LkZvcm1hdC5SMzJGXSxcbiAgLy8gdGV4Y29vcmQuLi5cbiAgW2BWRUMyXyR7RUFjY2Vzc29yQ29tcG9uZW50VHlwZS5GTE9BVH1gLCBnZnguRm9ybWF0LlJHMzJGXSxcbiAgLy8gcG9zaXRpb24sIG5vcm1hbC4uLlxuICBbYFZFQzNfJHtFQWNjZXNzb3JDb21wb25lbnRUeXBlLkZMT0FUfWAsIGdmeC5Gb3JtYXQuUkdCMzJGXSxcbiAgLy8gdGFuZ2VudCwgd2VpZ2h0cywgY29sb3IuLi5cbiAgW2BWRUM0XyR7RUFjY2Vzc29yQ29tcG9uZW50VHlwZS5GTE9BVH1gLCBnZnguRm9ybWF0LlJHQkEzMkZdLFxuICAvLyBzb21lIGNvbG9yID9cbiAgW2BWRUM0XyR7RUFjY2Vzc29yQ29tcG9uZW50VHlwZS5VTlNJR05FRF9CWVRFfWAsIGdmeC5Gb3JtYXQuUkdCQThVSV0sXG4gIC8vIGpvaW50cy4uLlxuICBbYFZFQzRfJHtFQWNjZXNzb3JDb21wb25lbnRUeXBlLlVOU0lHTkVEX1NIT1JUfWAsIGdmeC5Gb3JtYXQuUkdCQTE2VUldLFxuXG4gIC8vIHRlc3Q6IEtIUl9tZXNoX3F1YW50aXphdGlvblxuICAvLyBbYFZFQzNfJHtFQWNjZXNzb3JDb21wb25lbnRUeXBlLkJZVEV9YCwgZ2Z4LkZvcm1hdC5SR0I4SV0sXG4gIC8vIFtgVkVDM18ke0VBY2Nlc3NvckNvbXBvbmVudFR5cGUuVU5TSUdORURfU0hPUlR9YCwgZ2Z4LkZvcm1hdC5SR0I4VUldLFxuICAvLyBbYFZFQzNfJHtFQWNjZXNzb3JDb21wb25lbnRUeXBlLlNIT1JUfWAsIGdmeC5Gb3JtYXQuUkdCOFNOXSxcbl0pO1xuXG4vKipcbiAqIGF0dHJpYnV0ZSBuYW1pbmcgY29udmVyc2lvbiBmcm9tIGdsdGYgdG8gY29jb3MuXG4gKi9cbmNvbnN0IF9fZ2Z4QXR0cmlidXRlTmFtZU1hcDogTWFwPHN0cmluZywgZ2Z4LkF0dHJpYnV0ZU5hbWU+ID0gbmV3IE1hcChbXG4gIFsnUE9TSVRJT04nLCBnZnguQXR0cmlidXRlTmFtZS5BVFRSX1BPU0lUSU9OXSxcbiAgWydOT1JNQUwnLCBnZnguQXR0cmlidXRlTmFtZS5BVFRSX05PUk1BTF0sXG4gIFsnVEVYQ09PUkRfMCcsIGdmeC5BdHRyaWJ1dGVOYW1lLkFUVFJfVEVYX0NPT1JEXSxcbiAgWydURVhDT09SRF8xJywgZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9URVhfQ09PUkQxXSxcbiAgWydURVhDT09SRF8yJywgZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9URVhfQ09PUkQyXSxcbiAgWydURVhDT09SRF8zJywgZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9URVhfQ09PUkQzXSxcbiAgWydURVhDT09SRF80JywgZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9URVhfQ09PUkQ0XSxcbiAgWydURVhDT09SRF81JywgZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9URVhfQ09PUkQ1XSxcbiAgWydURVhDT09SRF82JywgZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9URVhfQ09PUkQ2XSxcbiAgWydURVhDT09SRF83JywgZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9URVhfQ09PUkQ3XSxcbiAgWydURVhDT09SRF84JywgZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9URVhfQ09PUkQ4XSxcbiAgWydUQU5HRU5UJywgZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9UQU5HRU5UXSxcbiAgWydKT0lOVFNfMCcsIGdmeC5BdHRyaWJ1dGVOYW1lLkFUVFJfSk9JTlRTXSxcbiAgWydXRUlHSFRTXzAnLCBnZnguQXR0cmlidXRlTmFtZS5BVFRSX1dFSUdIVFNdLFxuICBbJ0NPTE9SJywgZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9DT0xPUl0sXG4gIFsnQ09MT1JfMCcsIGdmeC5BdHRyaWJ1dGVOYW1lLkFUVFJfQ09MT1JdLFxuICBbJ0NPTE9SXzEnLCBnZnguQXR0cmlidXRlTmFtZS5BVFRSX0NPTE9SMV0sXG4gIFsnQ09MT1JfMicsIGdmeC5BdHRyaWJ1dGVOYW1lLkFUVFJfQ09MT1IyXSxcbl0pO1xuXG4vKiogRXhwYW5kZWQgQXR0cmlidXRlICovXG5leHBvcnQgdHlwZSBJRXhBdHRyaWJ1dGUgPSB7XG4gIC8qKiBnZnguQXR0cmlidXRlICovXG4gIGF0dHJpYnV0ZTogZ2Z4LkF0dHJpYnV0ZTtcblxuICAvKiogZ2Z4LkF0dHJpYnV0ZU5hbWUgICovXG4gIG5hbWU/OiBnZnguQXR0cmlidXRlTmFtZTtcblxuICAvKiogaW5kZXggb2YgdGhpcyBpbiBnbHRmLmFjY2Vzc29ycyAgKi9cbiAgaW5kZXg6IG51bWJlcjtcblxuICAvKiogdGhlIHNvdXJjZSBhY2Nlc3NvciAqL1xuICBhY2Nlc3NvcjogSUFjY2Vzc29yO1xufTtcblxuY29uc3QgX19leEF0dHJpYnV0ZVNvcnRlciA9IChcbiAgYTogSW1tdXRhYmxlPElFeEF0dHJpYnV0ZT4sXG4gIGI6IEltbXV0YWJsZTxJRXhBdHRyaWJ1dGU+XG4pID0+IChhLmFjY2Vzc29yLmJ5dGVPZmZzZXQgfHwgMCkgLSAoYi5hY2Nlc3Nvci5ieXRlT2Zmc2V0IHx8IDApO1xuXG5jb25zdCBfX2pvaW50TWFwU29ydGVyID0gKGE6IG51bWJlciwgYjogbnVtYmVyKSA9PiBhIC0gYjtcblxuZXhwb3J0IGNsYXNzIEF0dHJpYnV0ZVV0aWxzIHtcbiAgc3RhdGljIGhhc1ZlcnRleENvbG9yKGluQXR0cmlidXRlczogeyBbbmFtZTogc3RyaW5nXTogbnVtYmVyIH0pIHtcbiAgICByZXR1cm4gaW5BdHRyaWJ1dGVzWydDT0xPUl8wJ10gIT09IHVuZGVmaW5lZDtcbiAgfVxuXG4gIHN0YXRpYyBoYXNOb3JtYWwoaW5BdHRyaWJ1dGVzOiB7IFtuYW1lOiBzdHJpbmddOiBudW1iZXIgfSkge1xuICAgIHJldHVybiBpbkF0dHJpYnV0ZXNbJ05PUk1BTCddICE9PSB1bmRlZmluZWQ7XG4gIH1cblxuICBzdGF0aWMgaGFzVGFuZ2VudChpbkF0dHJpYnV0ZXM6IHsgW25hbWU6IHN0cmluZ106IG51bWJlciB9KSB7XG4gICAgcmV0dXJuIGluQXR0cmlidXRlc1snVEFOR0VOVCddICE9PSB1bmRlZmluZWQ7XG4gIH1cblxuICAvKipcbiAgICogZ2x0ZiBwcmltaXRpdmUuYXR0cmlidXRlcyB0byBJRXhBdHRyaWJ1dGVbXS5cbiAgICogVW5zdXBwb3J0ZWQgYXR0cmlidXRlcyBhcmUgZmlsdGVyZWQgb3V0LlxuICAgKi9cbiAgc3RhdGljIGV4cGFuZChcbiAgICBpbkF0dHJpYnV0ZXM6IEltbXV0YWJsZTx7XG4gICAgICBbbmFtZTogc3RyaW5nXTogbnVtYmVyO1xuICAgIH0+LFxuICAgIGluQ3R4OiBHTFRGQ29udGV4dENvcmVcbiAgKTogSW1tdXRhYmxlPElFeEF0dHJpYnV0ZT5bXSB7XG4gICAgY29uc3Qgb3V0OiBJbW11dGFibGU8SUV4QXR0cmlidXRlPltdID0gW107XG5cbiAgICBmb3IgKGNvbnN0IGtleSBpbiBpbkF0dHJpYnV0ZXMpIHtcbiAgICAgIGNvbnN0IGluZGV4ID0gaW5BdHRyaWJ1dGVzW2tleV07XG5cbiAgICAgIGxldCBhY2Nlc3NvciA9IGluQ3R4LmdldCgnYWNjZXNzb3JzJywgaW5kZXgpO1xuICAgICAgaWYgKCFhY2Nlc3NvcilcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKFxuICAgICAgICAgIGBleHBhbmRBdHRyaWJ1dGVzIGZhaWxlZDogYWNjZXNzb3JbJHtpbmRleH1dIGZvciBrZXkgXCIke2tleX1cIiBub3QgZm91bmRgXG4gICAgICAgICk7XG5cbiAgICAgIGNvbnN0IHsgdHlwZSwgY29tcG9uZW50VHlwZSwgbm9ybWFsaXplZCB9ID0gYWNjZXNzb3I7XG5cbiAgICAgIGNvbnN0IGZvcm1hdCA9IHRoaXMudG9HRlhGb3JtYXQodHlwZSwgY29tcG9uZW50VHlwZSk7XG4gICAgICBpZiAoZm9ybWF0ID09PSB1bmRlZmluZWQpIHtcbiAgICAgICAgX2xvZ2dlclxuICAgICAgICAgIC53YXJuKCdleC1hdHRyJylcbiAgICAgICAgICA/Lm91dChcbiAgICAgICAgICAgIGBpZ25vcmVkIHVuc3VwcG9ydGVkIGFjY2Vzc29yIChhdHRyaWJ1dGU6XCIke2tleX1cIikgey4uLiwgdHlwZTogJHt0eXBlfSwgY29tcG9uZW50VHlwZTogJHtjb21wb25lbnRUeXBlfX06IGNvdWxkbid0IGRlcml2ZSBpdHMgZ2Z4LkZvcm1hdDogYCxcbiAgICAgICAgICAgIGFjY2Vzc29yXG4gICAgICAgICAgKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGdmeEF0dHJOYW1lID0gX19nZnhBdHRyaWJ1dGVOYW1lTWFwLmdldChrZXkpO1xuICAgICAgaWYgKGdmeEF0dHJOYW1lID09PSB1bmRlZmluZWQpXG4gICAgICAgIF9sb2dnZXJcbiAgICAgICAgICAud2FybignZXgtYXR0cicpXG4gICAgICAgICAgPy5vdXQoXG4gICAgICAgICAgICBgYXR0cmlidXRlIG5hbWluZyBjb252ZXJzaW9uIGZhaWxlZCBmb3IgXCIke2tleX1cIiwgd2lsbCB0cnkgdXNlIGRpcmVjdGx5LCBidXQgbWF5IGxlYWQgdG8gaXNzdWVzIGxhdGVyIDotKGBcbiAgICAgICAgICApO1xuXG4gICAgICBvdXQucHVzaCh7XG4gICAgICAgIGluZGV4LFxuICAgICAgICBhY2Nlc3NvcixcbiAgICAgICAgbmFtZTogZ2Z4QXR0ck5hbWUsXG4gICAgICAgIGF0dHJpYnV0ZTogbmV3IGdmeC5BdHRyaWJ1dGUoZ2Z4QXR0ck5hbWUgfHwga2V5LCBmb3JtYXQsIG5vcm1hbGl6ZWQpLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gc29ydGluZyB2aWEgYWNjZXNzb3Igb2Zmc2V0XG4gICAgb3V0LnNvcnQoX19leEF0dHJpYnV0ZVNvcnRlcik7XG5cbiAgICByZXR1cm4gb3V0O1xuICB9XG5cbiAgc3RhdGljIGFzeW5jIGZvcmNlTm9ybWFsaXplV2VpZ2h0cyhcbiAgICBpbkV4QXR0cmlidXRlczogSW1tdXRhYmxlPElFeEF0dHJpYnV0ZT5bXSxcbiAgICBpbkFzc2V0OiBJR0xURkFzc2V0XG4gICkge1xuICAgIGZvciAoY29uc3QgeyBuYW1lLCBhY2Nlc3NvciB9IG9mIGluRXhBdHRyaWJ1dGVzKSB7XG4gICAgICBpZiAobmFtZSA9PT0gZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9XRUlHSFRTKSB7XG4gICAgICAgIGNvbnN0IHtcbiAgICAgICAgICBieXRlT2Zmc2V0OiBhQnl0ZU9mZnNldCA9IDAsXG4gICAgICAgICAgYnVmZmVyVmlldzogYUJ1ZmZlclZpZXcsXG4gICAgICAgICAgY291bnQ6IGFDb3VudCxcbiAgICAgICAgICB0eXBlOiBhVHlwZSxcbiAgICAgICAgICBjb21wb25lbnRUeXBlOiBhQ29tcG9uZW50VHlwZSxcbiAgICAgICAgICBzcGFyc2UsXG4gICAgICAgIH0gPSBhY2Nlc3NvcjtcblxuICAgICAgICBpZiAoc3BhcnNlKVxuICAgICAgICAgIF9sb2dnZXJcbiAgICAgICAgICAgIC5lcnJvcigpXG4gICAgICAgICAgICA/Lm91dCgnVE9ETzogZm9yY2VOb3JtYWxpemVXZWlnaHRzIG9uIHNwYXJzZSBhY2Nlc3NvciEnKTtcblxuICAgICAgICBpZiAoXG4gICAgICAgICAgYUJ1ZmZlclZpZXcgPT09IHVuZGVmaW5lZCB8fFxuICAgICAgICAgIGFDb21wb25lbnRUeXBlICE9PSBFQWNjZXNzb3JDb21wb25lbnRUeXBlLkZMT0FUIHx8XG4gICAgICAgICAgYVR5cGUgIT09IEVBY2Nlc3NvclR5cGUuVkVDNFxuICAgICAgICApXG4gICAgICAgICAgY29udGludWU7XG5cbiAgICAgICAgY29uc3QgZGF0YVR5cGUgPSBHTFRGLmdldENvbXBvbmVudFR5cGVkQXJyYXkoYUNvbXBvbmVudFR5cGUpO1xuICAgICAgICBjb25zdCBkYXRhVHlwZVNpemUgPSBkYXRhVHlwZS5CWVRFU19QRVJfRUxFTUVOVDtcbiAgICAgICAgY29uc3QgbkNvbXBvbmVudHMgPSBHTFRGLmdldE51bUNvbXBvbmVudHMoYVR5cGUpO1xuICAgICAgICBjb25zdCBlbGVtZW50U2l6ZSA9IGRhdGFUeXBlU2l6ZSAqIG5Db21wb25lbnRzO1xuXG4gICAgICAgIGNvbnN0IHsgZGF0YSwgYnl0ZVN0cmlkZSA9IGVsZW1lbnRTaXplIH0gPSBhd2FpdCBpbkFzc2V0LmxvYWRBc3NldChcbiAgICAgICAgICAnYnVmZmVyVmlld3MnLFxuICAgICAgICAgIGFCdWZmZXJWaWV3XG4gICAgICAgICk7XG5cbiAgICAgICAgY29uc3QgZGF0YVZpZXcgPSBuZXcgRGF0YVZpZXcoXG4gICAgICAgICAgZGF0YS5idWZmZXIsXG4gICAgICAgICAgZGF0YS5ieXRlT2Zmc2V0LFxuICAgICAgICAgIGRhdGEuYnl0ZUxlbmd0aFxuICAgICAgICApO1xuICAgICAgICBjb25zdCBsaXR0bGVFbmRpYW4gPSBzeXMuaXNMaXR0bGVFbmRpYW47XG5cbiAgICAgICAgZm9yIChsZXQgaSA9IDAsIGwgPSBhQ291bnQ7IGkgIT09IGw7ICsraSkge1xuICAgICAgICAgIGNvbnN0IG9mZnNldCA9IGFCeXRlT2Zmc2V0ICsgYnl0ZVN0cmlkZSAqIGk7XG4gICAgICAgICAgY29uc3QgYSA9IGRhdGFWaWV3LmdldEZsb2F0MzIob2Zmc2V0LCBsaXR0bGVFbmRpYW4pO1xuICAgICAgICAgIGNvbnN0IGIgPSBkYXRhVmlldy5nZXRGbG9hdDMyKG9mZnNldCArIGRhdGFUeXBlU2l6ZSwgbGl0dGxlRW5kaWFuKTtcbiAgICAgICAgICBjb25zdCBjID0gZGF0YVZpZXcuZ2V0RmxvYXQzMihcbiAgICAgICAgICAgIG9mZnNldCArIGRhdGFUeXBlU2l6ZSAqIDIsXG4gICAgICAgICAgICBsaXR0bGVFbmRpYW5cbiAgICAgICAgICApO1xuICAgICAgICAgIGNvbnN0IGQgPSBkYXRhVmlldy5nZXRGbG9hdDMyKFxuICAgICAgICAgICAgb2Zmc2V0ICsgZGF0YVR5cGVTaXplICogMyxcbiAgICAgICAgICAgIGxpdHRsZUVuZGlhblxuICAgICAgICAgICk7XG4gICAgICAgICAgY29uc3Qgc3VtID0gYSArIGIgKyBjICsgZDtcbiAgICAgICAgICBpZiAoc3VtIDwgMC45OTk5OTkpIGNvbnRpbnVlO1xuXG4gICAgICAgICAgZGF0YVZpZXcuc2V0RmxvYXQzMihvZmZzZXQsIGEgLyBzdW0sIGxpdHRsZUVuZGlhbik7XG4gICAgICAgICAgZGF0YVZpZXcuc2V0RmxvYXQzMihvZmZzZXQgKyBkYXRhVHlwZVNpemUsIGIgLyBzdW0sIGxpdHRsZUVuZGlhbik7XG4gICAgICAgICAgZGF0YVZpZXcuc2V0RmxvYXQzMihvZmZzZXQgKyBkYXRhVHlwZVNpemUgKiAyLCBjIC8gc3VtLCBsaXR0bGVFbmRpYW4pO1xuICAgICAgICAgIGRhdGFWaWV3LnNldEZsb2F0MzIob2Zmc2V0ICsgZGF0YVR5cGVTaXplICogMywgZCAvIHN1bSwgbGl0dGxlRW5kaWFuKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHN0YXRpYyBhc3luYyBjcmVhdGVBdHRyaWJ1dGVzQmxvYihcbiAgICBpbkV4QXR0cmlidXRlczogSW1tdXRhYmxlPElFeEF0dHJpYnV0ZT5bXSxcbiAgICBpbkFzc2V0OiBJR0xURkFzc2V0LFxuICAgIGluVHJ5VXNlSW50ZXJsZWF2aW5nRGlyZWN0bHk/OiBib29sZWFuXG4gICkge1xuICAgIGNvbnN0IGludGVybGVhdmVSZXN1bHQgPSBpblRyeVVzZUludGVybGVhdmluZ0RpcmVjdGx5XG4gICAgICA/IGF3YWl0IEF0dHJpYnV0ZVV0aWxzLl90cnlDcmVhdGVEaXJlY3RJbnRlcmxlYXZpbmdCbG9iKFxuICAgICAgICAgIGluRXhBdHRyaWJ1dGVzLFxuICAgICAgICAgIGluQXNzZXRcbiAgICAgICAgKVxuICAgICAgOiB1bmRlZmluZWQ7XG5cbiAgICBpZiAoaW50ZXJsZWF2ZVJlc3VsdCkgcmV0dXJuIGludGVybGVhdmVSZXN1bHQ7XG5cbiAgICByZXR1cm4gQXR0cmlidXRlVXRpbHMuX2F0dHJpYnV0ZXNUb0ludGVybGVhdmluZ0RhdGFCbG9iKFxuICAgICAgaW5FeEF0dHJpYnV0ZXMsXG4gICAgICBpbkFzc2V0XG4gICAgKTtcbiAgfVxuXG4gIHN0YXRpYyBhc3luYyBjcmVhdGVKb2ludE1hcChcbiAgICBpbkV4QXR0cmlidXRlczogSW1tdXRhYmxlPElFeEF0dHJpYnV0ZT5bXSxcbiAgICBpbkFzc2V0OiBJR0xURkFzc2V0XG4gICkge1xuICAgIGZvciAoY29uc3QgeyBpbmRleCwgbmFtZSB9IG9mIGluRXhBdHRyaWJ1dGVzKSB7XG4gICAgICBpZiAobmFtZSAhPT0gZ2Z4LkF0dHJpYnV0ZU5hbWUuQVRUUl9KT0lOVFMpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgeyBkYXRhIH0gPSBhd2FpdCBpbkFzc2V0LmxvYWRBc3NldCgnYWNjZXNzb3JzJywgaW5kZXgpO1xuICAgICAgY29uc3QgdW5pcVNldDogU2V0PG51bWJlcj4gPSBuZXcgU2V0KCk7XG4gICAgICBmb3IgKGNvbnN0IHZhbHVlIG9mIGRhdGEpIHVuaXFTZXQuYWRkKHZhbHVlKTtcbiAgICAgIHJldHVybiBbLi4udW5pcVNldF0uc29ydChfX2pvaW50TWFwU29ydGVyKTtcbiAgICB9XG4gICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgfVxuXG4gIC8qKlxuICAgKiDmo4Dmn6UgYXR0cmlidXRlcyDmmK/lkKbmmK/lpKnnhLYgaW50ZXJsZWF2aW5nIOaOkuWIl+eahCwg5aaC5p6c5pivOiDnm7TmjqXov5Tlm54gRGlyZWN0QnVmZmVyQmxvYiwg5ZCm5YiZ6L+U5ZueIHVuZGVmaW5lZC5cbiAgICog5p2h5Lu2OlxuICAgKiAxLiDmiYDmnIkgYWNjZXNzb3JzIOaMh+WQkeWQjOS4gCBidWZmZXJWaWV3XG4gICAqIDIuIOiuoeeul+WHuueahCBzdHJpZGUg5LiO5a6e6ZmF5Yy56YWNXG4gICAqIDMuIOayoeaciSBzcGFyc2UgYWNjZXNzb3JzXG4gICAqL1xuICBwcml2YXRlIHN0YXRpYyBhc3luYyBfdHJ5Q3JlYXRlRGlyZWN0SW50ZXJsZWF2aW5nQmxvYihcbiAgICBpbkV4QXR0cmlidXRlczogSW1tdXRhYmxlPElFeEF0dHJpYnV0ZT5bXSxcbiAgICBpbkFzc2V0OiBJR0xURkFzc2V0XG4gICkge1xuICAgIGxldCBidWZmZXJJbmZvOiB7XG4gICAgICBjb3VudDogbnVtYmVyO1xuICAgICAgYnVmZmVyVmlldzogbnVtYmVyIHwgdW5kZWZpbmVkO1xuICAgICAgYU9mZnNldDogbnVtYmVyO1xuICAgICAgc3RyaWRlOiBudW1iZXI7XG4gICAgfSB8IG51bGwgPSBudWxsO1xuXG4gICAgZm9yIChjb25zdCB7XG4gICAgICBhY2Nlc3Nvcjoge1xuICAgICAgICBidWZmZXJWaWV3OiBhQnVmZmVyVmlldyxcbiAgICAgICAgY291bnQ6IGFDb3VudCxcbiAgICAgICAgdHlwZTogYVR5cGUsXG4gICAgICAgIGNvbXBvbmVudFR5cGU6IGFDb21wb25lbnRUeXBlLFxuICAgICAgICBzcGFyc2UsXG4gICAgICAgIGJ5dGVPZmZzZXQ6IGFCeXRlT2Zmc2V0ID0gMCxcbiAgICAgIH0sXG4gICAgfSBvZiBpbkV4QXR0cmlidXRlcykge1xuICAgICAgLy8g5aaC5p6c5pivIHNwYXJzZSBhY2Nlc3Nvciwg6KeG5Li66Z2eIGludGVybGVhdmluZy5cbiAgICAgIGlmIChzcGFyc2UpIHJldHVybiB1bmRlZmluZWQ7XG5cbiAgICAgIGlmICghYnVmZmVySW5mbykge1xuICAgICAgICBidWZmZXJJbmZvID0ge1xuICAgICAgICAgIGNvdW50OiBhQ291bnQsXG4gICAgICAgICAgYnVmZmVyVmlldzogYUJ1ZmZlclZpZXcsXG4gICAgICAgICAgYU9mZnNldDogYUJ5dGVPZmZzZXQsXG4gICAgICAgICAgc3RyaWRlOiBHTFRGLmdldEFjY2Vzc29yRWxlbWVudFNpemUoYVR5cGUsIGFDb21wb25lbnRUeXBlKSxcbiAgICAgICAgfTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGlmIChcbiAgICAgICAgYUNvdW50ICE9PSBidWZmZXJJbmZvLmNvdW50IHx8XG4gICAgICAgIGFCdWZmZXJWaWV3ICE9PSBidWZmZXJJbmZvLmJ1ZmZlclZpZXcgfHxcbiAgICAgICAgYUJ5dGVPZmZzZXQgLSBidWZmZXJJbmZvLmFPZmZzZXQgIT09IGJ1ZmZlckluZm8uc3RyaWRlXG4gICAgICApXG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG5cbiAgICAgIGJ1ZmZlckluZm8uc3RyaWRlICs9IEdMVEYuZ2V0QWNjZXNzb3JFbGVtZW50U2l6ZShhVHlwZSwgYUNvbXBvbmVudFR5cGUpO1xuICAgIH1cblxuICAgIGlmICghYnVmZmVySW5mbykgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICBjb25zdCB7XG4gICAgICBidWZmZXJWaWV3OiBiQnVmZmVyVmlldyxcbiAgICAgIHN0cmlkZTogYlN0cmlkZSxcbiAgICAgIGFPZmZzZXQsXG4gICAgICBjb3VudCxcbiAgICB9ID0gYnVmZmVySW5mbztcblxuICAgIGlmIChiQnVmZmVyVmlldyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gdW5kZWZpbmVkO1xuICAgIGNvbnN0IHsgZGF0YTogdkRhdGEsIGJ5dGVTdHJpZGU6IHZTdHJpZGUgfSA9IGF3YWl0IGluQXNzZXQubG9hZEFzc2V0KFxuICAgICAgJ2J1ZmZlclZpZXdzJyxcbiAgICAgIGJCdWZmZXJWaWV3XG4gICAgKTtcblxuICAgIGlmIChiU3RyaWRlICE9PSB2U3RyaWRlKSByZXR1cm4gdW5kZWZpbmVkO1xuXG4gICAgcmV0dXJuIG5ldyBEaXJlY3RCdWZmZXJCbG9iKFxuICAgICAgdkRhdGEuYnVmZmVyLFxuICAgICAgdkRhdGEuYnl0ZU9mZnNldCArIGFPZmZzZXQsXG4gICAgICBjb3VudCxcbiAgICAgIGJTdHJpZGVcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGF0aWMgYXN5bmMgX2F0dHJpYnV0ZXNUb0ludGVybGVhdmluZ0RhdGFCbG9iKFxuICAgIGluQXR0cmlidXRlczogSW1tdXRhYmxlPElFeEF0dHJpYnV0ZT5bXSxcbiAgICBpbkFzc2V0OiBJR0xURkFzc2V0XG4gICkge1xuICAgIGNvbnN0IGJsb2IgPSBuZXcgSW50ZXJsZWF2aW5nRGF0YUJsb2IoKTtcbiAgICBjb25zdCBwYXJzZWRBY2Nlc3NvcnMgPSBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIGluQXR0cmlidXRlcy5tYXAoKHsgaW5kZXggfSkgPT4gaW5Bc3NldC5sb2FkQXNzZXQoJ2FjY2Vzc29ycycsIGluZGV4KSlcbiAgICApO1xuXG4gICAgaW5BdHRyaWJ1dGVzLmZvckVhY2goKHsgYWNjZXNzb3I6IHsgdHlwZSB9IH0sIGkpID0+IHtcbiAgICAgIGNvbnN0IHsgZGF0YSB9ID0gcGFyc2VkQWNjZXNzb3JzW2ldO1xuICAgICAgYmxvYi5hZGQoZGF0YSwgR0xURi5nZXROdW1Db21wb25lbnRzKHR5cGUpKTtcbiAgICB9KTtcbiAgICByZXR1cm4gYmxvYjtcbiAgfVxuXG4gIHN0YXRpYyB0b0dGWEZvcm1hdCA9IChcbiAgICBpbkFjY2Vzc29yVHlwZTogRUFjY2Vzc29yVHlwZSxcbiAgICBpbkNvbXBvbmVudFR5cGU6IEVBY2Nlc3NvckNvbXBvbmVudFR5cGVcbiAgKSA9PiB7XG4gICAgcmV0dXJuIF9fYWNjZXNzb3JUb0dGWEZvcm1hdE1hcC5nZXQoYCR7aW5BY2Nlc3NvclR5cGV9XyR7aW5Db21wb25lbnRUeXBlfWApO1xuICB9O1xuXG4gIHN0YXRpYyBnZXRNaW5NYXhQb3NpdGlvbnMoaW5BdHRyaWJ1dGVzOiBJbW11dGFibGU8SUV4QXR0cmlidXRlPltdKSB7XG4gICAgbGV0IG1pblBvc2l0aW9uOiBWZWMzIHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkO1xuICAgIGxldCBtYXhQb3NpdGlvbjogVmVjMyB8IHVuZGVmaW5lZCA9IHVuZGVmaW5lZDtcblxuICAgIGZvciAoY29uc3QgZXhBdHRyaWJ1dGUgb2YgaW5BdHRyaWJ1dGVzKSB7XG4gICAgICBjb25zdCB7XG4gICAgICAgIGF0dHJpYnV0ZTogeyBuYW1lIH0sXG4gICAgICAgIGFjY2Vzc29yOiB7IG1pbiwgbWF4IH0sXG4gICAgICB9ID0gZXhBdHRyaWJ1dGU7XG4gICAgICBpZiAobmFtZSAhPT0gJ2FfcG9zaXRpb24nKSBjb250aW51ZTtcbiAgICAgIGlmIChtaW4pIG1pblBvc2l0aW9uID0gSGVscGVyLm1lcmdlTWluTWF4KCdtaW4nLCBtaW4sIG1pblBvc2l0aW9uKTtcbiAgICAgIGlmIChtYXgpIG1heFBvc2l0aW9uID0gSGVscGVyLm1lcmdlTWluTWF4KCdtYXgnLCBtYXgsIG1heFBvc2l0aW9uKTtcbiAgICB9XG5cbiAgICByZXR1cm4geyBtaW5Qb3NpdGlvbiwgbWF4UG9zaXRpb24gfTtcbiAgfVxufVxuIiwiaW1wb3J0IHtcbiAgRUFjY2Vzc29yVHlwZSxcbiAgR0xURixcbiAgR0xURkNvbnRleHRDb3JlLFxuICBJSW5kZXhlZEVsZW1lbnQsXG4gIElNZXNoLFxuICBJTWVzaFByaW1pdGl2ZSxcbiAgSW1tdXRhYmxlLFxufSBmcm9tICdsaWItZ2x0Zic7XG5pbXBvcnQgeyBnZngsIE1lc2gsIFN1Yk1lc2hNb3JwaCwgVmVjMyB9IGZyb20gJ2NjJztcbmltcG9ydCB7IElCbG9iIH0gZnJvbSAnLi4vLi4vYmxvYi9ibG9iJztcbmltcG9ydCB7IERpcmVjdEJ1ZmZlckJsb2IgfSBmcm9tICcuLi8uLi9ibG9iL2RpcmVjdC1idWZmZXItYmxvYic7XG5pbXBvcnQgeyBCbG9iQ29tYmluZXIgfSBmcm9tICcuLi8uLi9ibG9iL2Jsb2ItY29tYmluZXInO1xuaW1wb3J0IHsgSGVscGVyIH0gZnJvbSAnLi4vLi4vbWlzYy9oZWxwZXInO1xuaW1wb3J0IHsgQXR0cmlidXRlVXRpbHMsIElFeEF0dHJpYnV0ZSB9IGZyb20gJy4uLy4uL21pc2MvYXR0cmlidXRlLXV0aWxzJztcbmltcG9ydCB7IF9sb2dnZXIgfSBmcm9tICcuLi8uLi9taXNjL19sb2dnZXInO1xuaW1wb3J0IHsgSW50ZXJsZWF2aW5nRGF0YUJsb2IgfSBmcm9tICcuLi8uLi9ibG9iL2ludGVybGVhdmluZy1kYXRhLWJsb2InO1xuaW1wb3J0IHsgRmFjdG9yeVByb3h5Q3JlYXRvciB9IGZyb20gJy4uLy4uL2NvcmUvZGF0YS1wYXJzZS9kYXRhLWNyZWF0b3InO1xuaW1wb3J0IHsgcmVnaXN0ZXJDcmVhdG9yIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL3BhcnNlci1tYW5hZ2VyJztcbmltcG9ydCB7IElHTFRGQXNzZXQgfSBmcm9tICcuLi8uLi9jb3JlL2dsdGYtYXNzZXQtaSc7XG5pbXBvcnQgeyBJR0xURkFzc2V0T3B0aW9ucyB9IGZyb20gJy4uLy4uL2dsdGYtYXNzZXQtb3B0aW9ucyc7XG5cbnR5cGUgSVBhcnNlZFByaW1pdGl2ZURhdGEgPSB7XG4gIGF0dHJpYnV0ZURhdGE6IElQYXJzZWRBdHRyaWJ1dGVEYXRhO1xuICBwcmltaXRpdmVNb2RlOiBnZnguUHJpbWl0aXZlTW9kZTtcbiAgaW5kaWNlc0RhdGE/OiBJQmxvYjtcbiAgdGFyZ2V0c0RhdGE/OiBJUGFyc2VkVGFyZ2V0c0RhdGE7XG59O1xuXG50eXBlIElQYXJzZWRBdHRyaWJ1dGVEYXRhID0ge1xuICBibG9iOiBJQmxvYjtcbiAgYXR0cmlidXRlczogZ2Z4LkF0dHJpYnV0ZVtdO1xuICBtaW5Qb3NpdGlvbj86IFZlYzM7XG4gIG1heFBvc2l0aW9uPzogVmVjMztcbiAgam9pbnRNYXA/OiBudW1iZXJbXTtcbn07XG5cbnR5cGUgSVBhcnNlZFRhcmdldHNEYXRhID0ge1xuICBhdHRyaWJ1dGVzOiBnZnguQXR0cmlidXRlTmFtZVtdO1xuICB0YXJnZXRzOiB7XG4gICAgYmxvYnM6IElCbG9iW107XG4gIH1bXTtcbn07XG5cbi8qKiBnbHRmIHByaW1pdGl2ZSBtb2RlIHRvIGNvY29zIFByaW1pdGl2ZU1vZGUgKi9cbmNvbnN0IF9fZW5naW5lUHJpbWl0aXZlTW9kZU1hcDogTWFwPG51bWJlciwgZ2Z4LlByaW1pdGl2ZU1vZGU+ID0gbmV3IE1hcChbXG4gIFswLCBnZnguUHJpbWl0aXZlTW9kZS5QT0lOVF9MSVNUXSxcbiAgWzEsIGdmeC5QcmltaXRpdmVNb2RlLkxJTkVfTElTVF0sXG4gIFsyLCBnZnguUHJpbWl0aXZlTW9kZS5MSU5FX0xPT1BdLFxuICBbMywgZ2Z4LlByaW1pdGl2ZU1vZGUuTElORV9TVFJJUF0sXG4gIFs0LCBnZnguUHJpbWl0aXZlTW9kZS5UUklBTkdMRV9MSVNUXSxcbiAgWzUsIGdmeC5QcmltaXRpdmVNb2RlLlRSSUFOR0xFX1NUUklQXSxcbiAgWzYsIGdmeC5QcmltaXRpdmVNb2RlLlRSSUFOR0xFX0ZBTl0sXG5dKTtcblxuQHJlZ2lzdGVyQ3JlYXRvcignbWVzaGVzJylcbmV4cG9ydCBjbGFzcyBNZXNoUGFyc2VyIGV4dGVuZHMgRmFjdG9yeVByb3h5Q3JlYXRvcjwnbWVzaGVzJz4ge1xuICBhc3luYyBwYXJzZShcbiAgICBpbkVsZW1lbnQ6IElJbmRleGVkRWxlbWVudDxJTWVzaD4sXG4gICAgaW5Bc3NldDogSUdMVEZBc3NldCxcbiAgICBpbkN0eDogR0xURkNvbnRleHRDb3JlLFxuICAgIGluT3B0czogSUdMVEZBc3NldE9wdGlvbnNcbiAgKSB7XG4gICAgY29uc3QgY29tYmluZXIgPSBuZXcgQmxvYkNvbWJpbmVyKCk7XG4gICAgY29uc3QgdmVydGV4QnVuZGxlczogTWVzaC5JVmVydGV4QnVuZGxlW10gPSBbXTtcbiAgICBjb25zdCBwcmltaXRpdmVzOiBNZXNoLklTdWJNZXNoW10gPSBbXTtcbiAgICBjb25zdCBqb2ludE1hcHM6IG51bWJlcltdW10gPSBbXTtcbiAgICBsZXQgbWluUG9zaXRpb246IFZlYzMgfCB1bmRlZmluZWQgPSB1bmRlZmluZWQ7XG4gICAgbGV0IG1heFBvc2l0aW9uOiBWZWMzIHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkO1xuXG4gICAgY29uc3Qge1xuICAgICAgcHJpbWl0aXZlczogZ2x0ZlByaW1pdGl2ZXMsXG4gICAgICBuYW1lLFxuICAgICAgd2VpZ2h0cyxcbiAgICAgIGV4dHJhcyxcbiAgICB9ID0gaW5FbGVtZW50LnZhbHVlO1xuXG4gICAgY29uc3QgcGFyc2VkUHJpbWl0aXZlcyA9IGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgZ2x0ZlByaW1pdGl2ZXMubWFwKChnbHRmUHJpbWl0aXZlKSA9PlxuICAgICAgICBwYXJzZVByaW1pdGl2ZShnbHRmUHJpbWl0aXZlLCBpbkFzc2V0LCBpbkN0eCwgaW5PcHRzKVxuICAgICAgKVxuICAgICk7XG5cbiAgICBwYXJzZWRQcmltaXRpdmVzLmZvckVhY2goKHByaW1pdGl2ZURhdGEpID0+IHtcbiAgICAgIGNvbnN0IHsgYXR0cmlidXRlRGF0YSwgaW5kaWNlc0RhdGEsIHByaW1pdGl2ZU1vZGUgfSA9IHByaW1pdGl2ZURhdGE7XG5cbiAgICAgIGNvbnN0IHtcbiAgICAgICAgbWluUG9zaXRpb246IGFNaW5Qb3NpdGlvbixcbiAgICAgICAgbWF4UG9zaXRpb246IGFNYXhQb3NpdGlvbixcbiAgICAgICAgYmxvYixcbiAgICAgICAgYXR0cmlidXRlcyxcbiAgICAgICAgam9pbnRNYXAsXG4gICAgICB9ID0gYXR0cmlidXRlRGF0YTtcblxuICAgICAgLy8gbWluIC8gbWF4XG4gICAgICBpZiAoYU1pblBvc2l0aW9uKVxuICAgICAgICBtaW5Qb3NpdGlvbiA9IEhlbHBlci5tZXJnZU1pbk1heCgnbWluJywgYU1pblBvc2l0aW9uLCBtaW5Qb3NpdGlvbik7XG4gICAgICBpZiAoYU1heFBvc2l0aW9uKVxuICAgICAgICBtYXhQb3NpdGlvbiA9IEhlbHBlci5tZXJnZU1pbk1heCgnbWF4JywgYU1heFBvc2l0aW9uLCBtYXhQb3NpdGlvbik7XG5cbiAgICAgIC8vIGF0dHJpYnV0ZXMgYnVmZmVyXG4gICAgICBjb25zdCBhdHRyVmlldyA9IGNvbWJpbmVyLmFkZChibG9iKTtcblxuICAgICAgLy8gbmV3IHByaW1pdGl2ZSAoc3ViTWVzaClcbiAgICAgIGNvbnN0IHByaW1pdGl2ZTogTWVzaC5JU3ViTWVzaCA9IHtcbiAgICAgICAgcHJpbWl0aXZlTW9kZSxcbiAgICAgICAgdmVydGV4QnVuZGVsSW5kaWNlczogW3ZlcnRleEJ1bmRsZXMubGVuZ3RoXSxcbiAgICAgIH07XG5cbiAgICAgIC8vIGluZGljZXNcbiAgICAgIGlmIChpbmRpY2VzRGF0YSkgcHJpbWl0aXZlLmluZGV4VmlldyA9IGNvbWJpbmVyLmFkZChpbmRpY2VzRGF0YSk7XG5cbiAgICAgIC8vIGpvaW50TWFwXG4gICAgICBpZiAoam9pbnRNYXApXG4gICAgICAgIHByaW1pdGl2ZS5qb2ludE1hcEluZGV4ID0gcHVzaFVuaXF1ZUpvaW50TWFwKGpvaW50TWFwLCBqb2ludE1hcHMpO1xuXG4gICAgICB2ZXJ0ZXhCdW5kbGVzLnB1c2goeyB2aWV3OiBhdHRyVmlldywgYXR0cmlidXRlcyB9KTtcbiAgICAgIHByaW1pdGl2ZXMucHVzaChwcmltaXRpdmUpO1xuICAgIH0pO1xuXG4gICAgbGV0IHN1Yk1lc2hNb3JwaHM6IFN1Yk1lc2hNb3JwaFtdID0gW107XG5cbiAgICAvLyDkuI3noa7lrprmmK/lkKblv4XopoE6IOS/nemZqei1t+ingWJz5pS+5pyA5ZCOLlxuICAgIHBhcnNlZFByaW1pdGl2ZXMuZm9yRWFjaCgocHJpbWl0aXZlRGF0YSkgPT4ge1xuICAgICAgY29uc3QgeyB0YXJnZXRzRGF0YSB9ID0gcHJpbWl0aXZlRGF0YTtcbiAgICAgIGlmICghdGFyZ2V0c0RhdGEpIHJldHVybjtcbiAgICAgIGNvbnN0IHsgdGFyZ2V0czogYmxvYlRhcmdldHMsIGF0dHJpYnV0ZXMgfSA9IHRhcmdldHNEYXRhO1xuICAgICAgY29uc3QgdGFyZ2V0cyA9IGJsb2JUYXJnZXRzLm1hcCgoeyBibG9icyB9KSA9PiB7XG4gICAgICAgIHJldHVybiB7IGRpc3BsYWNlbWVudHM6IGJsb2JzLm1hcCgoYmxvYikgPT4gY29tYmluZXIuYWRkKGJsb2IpKSB9O1xuICAgICAgfSk7XG4gICAgICBzdWJNZXNoTW9ycGhzLnB1c2goeyBhdHRyaWJ1dGVzLCB0YXJnZXRzIH0pO1xuICAgIH0pO1xuXG4gICAgY29uc3QgbW9ycGggPSBzdWJNZXNoTW9ycGhzLmxlbmd0aFxuICAgICAgPyB7XG4gICAgICAgICAgc3ViTWVzaE1vcnBocyxcbiAgICAgICAgICB3ZWlnaHRzOiB3ZWlnaHRzID8gWy4uLndlaWdodHNdIDogdW5kZWZpbmVkLFxuICAgICAgICAgIHRhcmdldE5hbWVzOiBleHRyYXM/LnRhcmdldE5hbWVzIHx8IHVuZGVmaW5lZCxcbiAgICAgICAgfVxuICAgICAgOiB1bmRlZmluZWQ7XG5cbiAgICBjb25zdCBtZXNoID0gbmV3IE1lc2goKTtcbiAgICBpZiAobmFtZSkgbWVzaC5uYW1lID0gbmFtZTtcbiAgICBtZXNoLnJlc2V0KHtcbiAgICAgIHN0cnVjdDoge1xuICAgICAgICB2ZXJ0ZXhCdW5kbGVzLFxuICAgICAgICBwcmltaXRpdmVzLFxuICAgICAgICBtaW5Qb3NpdGlvbixcbiAgICAgICAgbWF4UG9zaXRpb24sXG4gICAgICAgIG1vcnBoLFxuICAgICAgICBqb2ludE1hcHM6IGpvaW50TWFwcy5sZW5ndGggPyBqb2ludE1hcHMgOiB1bmRlZmluZWQsXG4gICAgICB9LFxuICAgICAgZGF0YTogY29tYmluZXIuY29tYmluZShuYW1lKSxcbiAgICB9KTtcblxuICAgIC8vIGJ1ZmZlciDnm7TpgJrmqKHlvI/kuIssICDnu5nkuIDkuKrlgYcgaGFzaCwg5ZCm5YiZIGNvY29zIOm7mOiupOeulyBoYXNoIOmCo+S4qumAu+i+keaciemXrumimCAo5YWx5LqrIGJ1ZmZlciDnmoQgbWVzaCBoYXNoIOebuOWQjClcbiAgICBpZiAoIWluT3B0cy5mb3JjZUNvcHlBdHRyaWJ1dGVCdWZmZXJzKSB7XG4gICAgICBjb25zdCB7IGluZGV4IH0gPSBpbkVsZW1lbnQ7XG4gICAgICBjb25zdCBhc3NldElkID0gaW5Bc3NldC5tYWtlQXNzZXRJZCh0aGlzLnRhcmdldEZpZWxkLCBpbmRleCk7XG4gICAgICBjb25zdCBoYXNoID0gSGVscGVyLnN0ckhhc2goYXNzZXRJZCk7XG4gICAgICAobWVzaCBhcyBhbnkpLl9oYXNoID0gaGFzaDtcbiAgICB9XG5cbiAgICByZXR1cm4gbWVzaDtcbiAgfVxufVxuXG5jb25zdCBwYXJzZVByaW1pdGl2ZSA9IGFzeW5jIChcbiAgaW5QcmltaXRpdmU6IEltbXV0YWJsZTxJTWVzaFByaW1pdGl2ZT4sXG4gIGluQXNzZXQ6IElHTFRGQXNzZXQsXG4gIGluQ3R4OiBHTFRGQ29udGV4dENvcmUsXG4gIGluT3B0czogSUdMVEZBc3NldE9wdGlvbnNcbik6IFByb21pc2U8SVBhcnNlZFByaW1pdGl2ZURhdGE+ID0+IHtcbiAgY29uc3Qge1xuICAgIGF0dHJpYnV0ZXM6IHByaW1BdHRyaWJ1dGVzLFxuICAgIGluZGljZXM6IHByaW1JbmRpY2VzLFxuICAgIHRhcmdldHM6IHByaW1UYXJnZXRzLFxuICAgIG1vZGUgPSA0LFxuICB9ID0gaW5QcmltaXRpdmU7XG5cbiAgY29uc3QgcHJpbWl0aXZlTW9kZSA9IF9fZW5naW5lUHJpbWl0aXZlTW9kZU1hcC5nZXQobW9kZSk7XG4gIGlmIChwcmltaXRpdmVNb2RlID09PSB1bmRlZmluZWQpXG4gICAgdGhyb3cgbmV3IEVycm9yKGB1bnN1cHBvcnRlZCBwcmltaXRpdmUgbW9kZTogJHttb2RlfWApO1xuXG4gIGNvbnN0IFthdHRyaWJ1dGVEYXRhLCBpbmRpY2VzRGF0YSwgdGFyZ2V0c0RhdGFdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgIC8vIHByaW1pdGl2ZSBhdHRyaWJ1dGVzXG4gICAgcGFyc2VBdHRyaWJ1dGVzKHByaW1BdHRyaWJ1dGVzLCBpbkFzc2V0LCBpbkN0eCwgaW5PcHRzKSxcbiAgICAvLyBpbmRpY2VzXG4gICAgcHJpbUluZGljZXMgIT09IHVuZGVmaW5lZFxuICAgICAgPyBwYXJzZUluZGljZXMocHJpbUluZGljZXMsIGluQXNzZXQsIGluQ3R4KVxuICAgICAgOiB1bmRlZmluZWQsXG4gICAgLy8gdGFyZ2V0c1xuICAgIHByaW1UYXJnZXRzICE9PSB1bmRlZmluZWRcbiAgICAgID8gcGFyc2VUYXJnZXRzKHByaW1UYXJnZXRzLCBpbkFzc2V0LCBpbkN0eClcbiAgICAgIDogdW5kZWZpbmVkLFxuICBdKTtcblxuICByZXR1cm4geyBhdHRyaWJ1dGVEYXRhLCBwcmltaXRpdmVNb2RlLCB0YXJnZXRzRGF0YSwgaW5kaWNlc0RhdGEgfTtcbn07XG5cbmNvbnN0IHBhcnNlQXR0cmlidXRlcyA9IGFzeW5jIChcbiAgaW5BdHRyaWJ1dGVzOiBJbW11dGFibGU8e1xuICAgIFtuYW1lOiBzdHJpbmddOiBudW1iZXI7XG4gIH0+LFxuICBpbkFzc2V0OiBJR0xURkFzc2V0LFxuICBpbkN0eDogR0xURkNvbnRleHRDb3JlLFxuICBpbk9wdHM6IElHTFRGQXNzZXRPcHRpb25zXG4pOiBQcm9taXNlPElQYXJzZWRBdHRyaWJ1dGVEYXRhPiA9PiB7XG4gIGNvbnN0IGV4QXR0cmlidXRlcyA9IEF0dHJpYnV0ZVV0aWxzLmV4cGFuZChpbkF0dHJpYnV0ZXMsIGluQ3R4KTtcblxuICBpZiAoaW5PcHRzLmZvcmNlTm9ybWFsaXplV2VpZ2h0cykge1xuICAgIGF3YWl0IEF0dHJpYnV0ZVV0aWxzLmZvcmNlTm9ybWFsaXplV2VpZ2h0cyhleEF0dHJpYnV0ZXMsIGluQXNzZXQpO1xuICB9XG5cbiAgLy8gbWluL21heCBwb3NpdGlvblxuICBjb25zdCB7IG1pblBvc2l0aW9uLCBtYXhQb3NpdGlvbiB9ID1cbiAgICBBdHRyaWJ1dGVVdGlscy5nZXRNaW5NYXhQb3NpdGlvbnMoZXhBdHRyaWJ1dGVzKTtcblxuICBjb25zdCBhdHRyaWJ1dGVzID0gZXhBdHRyaWJ1dGVzLm1hcCgoeyBhdHRyaWJ1dGUgfSkgPT4gYXR0cmlidXRlKTtcblxuICBjb25zdCBbYmxvYiwgam9pbnRNYXBdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgIC8vIGRhdGEgdG8gYmxvYlxuICAgIEF0dHJpYnV0ZVV0aWxzLmNyZWF0ZUF0dHJpYnV0ZXNCbG9iKFxuICAgICAgZXhBdHRyaWJ1dGVzLFxuICAgICAgaW5Bc3NldCxcbiAgICAgICFpbk9wdHMuZm9yY2VDb3B5QXR0cmlidXRlQnVmZmVyc1xuICAgICksXG5cbiAgICAvLyBqb2ludE1hcFxuICAgIGluT3B0cy5wYXJzZUpvaW50TWFwc1xuICAgICAgPyBBdHRyaWJ1dGVVdGlscy5jcmVhdGVKb2ludE1hcChleEF0dHJpYnV0ZXMsIGluQXNzZXQpXG4gICAgICA6IHVuZGVmaW5lZCxcbiAgXSk7XG5cbiAgcmV0dXJuIHsgYmxvYiwgYXR0cmlidXRlcywgbWluUG9zaXRpb24sIG1heFBvc2l0aW9uLCBqb2ludE1hcCB9O1xufTtcblxuY29uc3QgcGFyc2VJbmRpY2VzID0gYXN5bmMgKFxuICBpbkluZGljZXNJbmRleDogbnVtYmVyLFxuICBpbkFzc2V0OiBJR0xURkFzc2V0LFxuICBpbkN0eDogR0xURkNvbnRleHRDb3JlXG4pID0+IHtcbiAgcmV0dXJuIGFjY2Vzc29yVG9CbG9iKGluSW5kaWNlc0luZGV4LCBpbkFzc2V0LCBpbkN0eCk7XG59O1xuXG5jb25zdCBwYXJzZVRhcmdldHMgPSBhc3luYyAoXG4gIGluVGFyZ2V0czogSW1tdXRhYmxlPHsgW25hbWU6IHN0cmluZ106IG51bWJlciB9W10+LFxuICBpbkFzc2V0OiBJR0xURkFzc2V0LFxuICBpbkN0eDogR0xURkNvbnRleHRDb3JlXG4pID0+IHtcbiAgY29uc3QgdGFza3MgPSBbXTtcbiAgZm9yIChjb25zdCBpblRhcmdldCBvZiBpblRhcmdldHMpIHtcbiAgICB0YXNrcy5wdXNoKHBhcnNlVGFyZ2V0KGluVGFyZ2V0LCBpbkFzc2V0LCBpbkN0eCkpO1xuICB9XG4gIGNvbnN0IHJlc3VsdCA9IGF3YWl0IFByb21pc2UuYWxsKHRhc2tzKTtcblxuICBjb25zdCBhdHRyaWJ1dGVzID0gcmVzdWx0Lmxlbmd0aCA/IHJlc3VsdFswXS5hdHRyaWJ1dGVzIDogW107XG5cbiAgY29uc3QgdGFyZ2V0cyA9IHJlc3VsdC5tYXAoKHsgYXR0cmlidXRlczogdGFyZ2V0QXR0cmlidXRlcywgYmxvYnMgfSkgPT4ge1xuICAgIGlmICghSGVscGVyLmFyZUFycmF5c0VxdWFsKGF0dHJpYnV0ZXMsIHRhcmdldEF0dHJpYnV0ZXMpKVxuICAgICAgdGhyb3cgbmV3IEVycm9yKFxuICAgICAgICBgYmFkIHRhcmdldHM6IGF0dHJpYnV0ZXMgbm90IGVxdWFsOiBbJHthdHRyaWJ1dGVzLmpvaW4oXG4gICAgICAgICAgJywnXG4gICAgICAgICl9XSwgWyR7dGFyZ2V0QXR0cmlidXRlcy5qb2luKCcsJyl9XWBcbiAgICAgICk7XG5cbiAgICByZXR1cm4geyBibG9icyB9O1xuICB9KTtcblxuICByZXR1cm4geyBhdHRyaWJ1dGVzLCB0YXJnZXRzIH07XG59O1xuXG5jb25zdCBwYXJzZVRhcmdldCA9IGFzeW5jIChcbiAgaW5UYXJnZXQ6IEltbXV0YWJsZTx7IFtuYW1lOiBzdHJpbmddOiBudW1iZXIgfT4sXG4gIGluQXNzZXQ6IElHTFRGQXNzZXQsXG4gIGluQ3R4OiBHTFRGQ29udGV4dENvcmVcbikgPT4ge1xuICBjb25zdCBleEF0dHJpYnV0ZXMgPSBBdHRyaWJ1dGVVdGlscy5leHBhbmQoaW5UYXJnZXQsIGluQ3R4KTtcbiAgY29uc3QgdmFsaWRhdGVzOiBSZXF1aXJlZDxJbW11dGFibGU8SUV4QXR0cmlidXRlPj5bXSA9IFtdO1xuXG4gIGZvciAoY29uc3QgZXhBdHRyaWJ1dGUgb2YgZXhBdHRyaWJ1dGVzKSB7XG4gICAgY29uc3QgeyBuYW1lLCBhdHRyaWJ1dGUgfSA9IGV4QXR0cmlidXRlO1xuICAgIGlmIChuYW1lID09PSB1bmRlZmluZWQpIHtcbiAgICAgIF9sb2dnZXJcbiAgICAgICAgLndhcm4oJ3BhcnNlci5tZXNoJylcbiAgICAgICAgPy5vdXQoYGlnbm9yZWQgdW5zdXBwb3J0ZWQgdGFyZ2V0IGF0dHJpYnV0ZTogJHthdHRyaWJ1dGUubmFtZX1gKTtcbiAgICAgIGNvbnRpbnVlO1xuICAgIH1cbiAgICB2YWxpZGF0ZXMucHVzaCh7IC4uLmV4QXR0cmlidXRlLCBuYW1lIH0pO1xuICB9XG5cbiAgY29uc3QgYXR0cmlidXRlczogZ2Z4LkF0dHJpYnV0ZU5hbWVbXSA9IFtdO1xuICBjb25zdCBibG9icyA9IGF3YWl0IFByb21pc2UuYWxsKFxuICAgIHZhbGlkYXRlcy5tYXAoKHsgbmFtZSwgaW5kZXggfSkgPT4ge1xuICAgICAgYXR0cmlidXRlcy5wdXNoKG5hbWUpO1xuICAgICAgcmV0dXJuIGFjY2Vzc29yVG9CbG9iKGluZGV4LCBpbkFzc2V0LCBpbkN0eCwgRUFjY2Vzc29yVHlwZS5TQ0FMQVIpO1xuICAgIH0pXG4gICk7XG5cbiAgcmV0dXJuIHsgYXR0cmlidXRlcywgYmxvYnMgfTtcbn07XG5cbi8qKlxuICogQ3JlYXRlIGEgYmxvYiB2aWEgYSBzaW5nbGUgYWNjZXNzb3JcbiAqL1xuY29uc3QgYWNjZXNzb3JUb0Jsb2IgPSBhc3luYyAoXG4gIGluQWNjZXNzb3JJbmRleDogbnVtYmVyLFxuICBpbkFzc2V0OiBJR0xURkFzc2V0LFxuICBpbkN0eDogR0xURkNvbnRleHRDb3JlLFxuICAvKiog5b2T5YmNIGNvY29zIGJzIHRhcmdldCDnsbvlnovlv4XpobvmmK8gc2NhbGFyIC0gLSEgKi9cbiAgaW5Gb3JjZUFjY2Vzc29yVHlwZT86IEVBY2Nlc3NvclR5cGUsXG4gIGluVGFnPzogc3RyaW5nXG4pID0+IHtcbiAgY29uc3QgYWNjZXNzb3IgPSBpbkN0eC5nZXQoJ2FjY2Vzc29ycycsIGluQWNjZXNzb3JJbmRleCk7XG4gIGlmICghYWNjZXNzb3IpXG4gICAgdGhyb3cgbmV3IEVycm9yKFxuICAgICAgYGFjY2Vzc29yVG9CbG9iIGZhaWxlZDogYWNjZXNzb3JzWyR7aW5BY2Nlc3NvckluZGV4fV0gbm90IGZvdW5kYFxuICAgICk7XG5cbiAgY29uc3Qge1xuICAgIGNvdW50OiBhQ291bnQsXG4gICAgYnVmZmVyVmlldzogYUJ1ZmZlclZpZXcsXG4gICAgYnl0ZU9mZnNldDogYUJ5dGVPZmZzZXQgPSAwLFxuICAgIHNwYXJzZTogYVNwYXJzZSxcbiAgICB0eXBlOiBhVHlwZSxcbiAgICBjb21wb25lbnRUeXBlOiBhQ29tcG9uZW50VHlwZSxcbiAgfSA9IGFjY2Vzc29yO1xuXG4gIC8vIOWmguaenCBidWZmZXJWaWV3IOS4jeWtmOWcqOaIluaYryBzcGFyc2UsIOi1sCBpbnRlcmxlYXZpbmdCbG9iXG4gIGlmIChhQnVmZmVyVmlldyA9PT0gdW5kZWZpbmVkIHx8IGFTcGFyc2UpIHtcbiAgICBjb25zdCB7IGRhdGEgfSA9IGF3YWl0IGluQXNzZXQubG9hZEFzc2V0KCdhY2Nlc3NvcnMnLCBpbkFjY2Vzc29ySW5kZXgpO1xuICAgIGNvbnN0IGJsb2IgPSBuZXcgSW50ZXJsZWF2aW5nRGF0YUJsb2IoKTtcbiAgICBjb25zdCBuQ29tcG9uZW50cyA9IGluRm9yY2VBY2Nlc3NvclR5cGVcbiAgICAgID8gR0xURi5nZXROdW1Db21wb25lbnRzKGluRm9yY2VBY2Nlc3NvclR5cGUpXG4gICAgICA6IEdMVEYuZ2V0TnVtQ29tcG9uZW50cyhhVHlwZSk7XG4gICAgYmxvYi5hZGQoZGF0YSwgbkNvbXBvbmVudHMpO1xuICAgIHJldHVybiBibG9iO1xuICB9XG5cbiAgY29uc3QgYnVmZmVyVmlldyA9IGluQ3R4LmdldCgnYnVmZmVyVmlld3MnLCBhQnVmZmVyVmlldyk7XG4gIGlmICghYnVmZmVyVmlldylcbiAgICB0aHJvdyBuZXcgRXJyb3IoXG4gICAgICBgYWNjZXNzb3JUb0Jsb2IgZmFpbGVkOiBidWZmZXJWaWV3WyR7YUJ1ZmZlclZpZXd9XSBub3QgZm91bmRgXG4gICAgKTtcblxuICBjb25zdCB7IGJ1ZmZlcjogdkJ1ZmZlciwgYnl0ZU9mZnNldDogdkJ5dGVPZmZzZXQgPSAwIH0gPSBidWZmZXJWaWV3O1xuICBjb25zdCBidWZmZXJEYXRhID0gYXdhaXQgaW5Bc3NldC5sb2FkQXNzZXQoJ2J1ZmZlcnMnLCB2QnVmZmVyKTtcblxuICBsZXQgY291bnQgPSBhQ291bnQ7XG4gIGxldCBzdHJpZGUgPSBHTFRGLmdldEFjY2Vzc29yRWxlbWVudFNpemUoYVR5cGUsIGFDb21wb25lbnRUeXBlKTtcbiAgaWYgKGluRm9yY2VBY2Nlc3NvclR5cGUgIT09IHVuZGVmaW5lZCAmJiBpbkZvcmNlQWNjZXNzb3JUeXBlICE9PSBhVHlwZSkge1xuICAgIGNvbnN0IG9sZE5Db21wb25lbnRzID0gR0xURi5nZXROdW1Db21wb25lbnRzKGFUeXBlKTtcbiAgICBjb25zdCBuZXdOQ29tcG9uZW50cyA9IEdMVEYuZ2V0TnVtQ29tcG9uZW50cyhpbkZvcmNlQWNjZXNzb3JUeXBlKTtcblxuICAgIGNvdW50ID0gKG9sZE5Db21wb25lbnRzIC8gbmV3TkNvbXBvbmVudHMpICogYUNvdW50O1xuICAgIHN0cmlkZSA9IEdMVEYuZ2V0QWNjZXNzb3JFbGVtZW50U2l6ZShpbkZvcmNlQWNjZXNzb3JUeXBlLCBhQ29tcG9uZW50VHlwZSk7XG4gIH1cblxuICByZXR1cm4gbmV3IERpcmVjdEJ1ZmZlckJsb2IoXG4gICAgYnVmZmVyRGF0YS5idWZmZXIoKSxcbiAgICB2Qnl0ZU9mZnNldCArIGFCeXRlT2Zmc2V0LFxuICAgIGNvdW50LFxuICAgIHN0cmlkZSxcbiAgICBpblRhZ1xuICApO1xufTtcblxuY29uc3QgcHVzaFVuaXF1ZUpvaW50TWFwID0gKGluSm9pbnRNYXA6IG51bWJlcltdLCBpbk1hcHM6IG51bWJlcltdW10pID0+IHtcbiAgZm9yIChsZXQgaSA9IDAsIGwgPSBpbk1hcHMubGVuZ3RoOyBpICE9PSBsOyArK2kpIHtcbiAgICBjb25zdCBvbGQgPSBpbk1hcHNbaV07XG4gICAgaWYgKEhlbHBlci5hcmVBcnJheXNFcXVhbChpbkpvaW50TWFwLCBvbGQpKSByZXR1cm4gaTtcbiAgfVxuICByZXR1cm4gaW5NYXBzLnB1c2goaW5Kb2ludE1hcCkgLSAxO1xufTtcbiIsImltcG9ydCB7IElNYXRlcmlhbCwgSVRleHR1cmVJbmZvIH0gZnJvbSAnbGliLWdsdGYnO1xuaW1wb3J0IHsgQ29sb3IsIGdmeCwgTWF0ZXJpYWwsIFRleHR1cmUyRCwgVmVjMyB9IGZyb20gJ2NjJztcbmltcG9ydCB7IF9sb2dnZXIgfSBmcm9tICcuL19sb2dnZXInO1xuXG5leHBvcnQgY2xhc3MgTWF0ZXJpYWxVdGlscyB7XG4gIHByaXZhdGUgc3RhdGljIF9jYWNoZWREZWZhdWx0TWF0PzogTWF0ZXJpYWw7XG5cbiAgLyoqXG4gICAqIGRlZmF1bHQgJ3VubGl0JyBtYXRlcmlhbC5cbiAgICogQHJldHVybnNcbiAgICovXG4gIHN0YXRpYyBnZXREZWZhdWx0TWF0ZXJpYWwoKSB7XG4gICAgaWYgKCF0aGlzLl9jYWNoZWREZWZhdWx0TWF0KSB7XG4gICAgICBjb25zdCBtYXQgPSBuZXcgTWF0ZXJpYWwoKTtcbiAgICAgIG1hdC5pbml0aWFsaXplKHtcbiAgICAgICAgZWZmZWN0TmFtZTogJ2J1aWx0aW4tdW5saXQnLFxuICAgICAgICBkZWZpbmVzOiB7IFVTRV9DT0xPUjogdHJ1ZSB9LFxuICAgICAgICB0ZWNobmlxdWU6IDAsXG4gICAgICB9KTtcbiAgICAgIG1hdC5zZXRQcm9wZXJ0eSgnbWFpbkNvbG9yJywgbmV3IENvbG9yKCcjZWVlZWVlJykpO1xuICAgICAgdGhpcy5fY2FjaGVkRGVmYXVsdE1hdCA9IG1hdDtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMuX2NhY2hlZERlZmF1bHRNYXQ7XG4gIH1cblxuICBzdGF0aWMgZ2VuUmFzdGVyaXplckFuZERlcHRoU3RlbmNpbFN0YXRlKFxuICAgIGluQWxwaGFNb2RlOiAnT1BBUVVFJyB8ICdNQVNLJyB8ICdCTEVORCcsXG4gICAgaW5BbHBoYUN1dE9mZjogbnVtYmVyLFxuICAgIGluRG91YmxlU2lkZWQ6IGJvb2xlYW4sXG4gICAgb3V0UHJvcGVydGllczogTWFwPHN0cmluZywgbnVtYmVyIHwgVmVjMyB8IENvbG9yIHwgVGV4dHVyZTJEPixcbiAgICBvdXREZWZpbmVzOiBSZWNvcmQ8c3RyaW5nLCBib29sZWFuIHwgbnVtYmVyIHwgc3RyaW5nPlxuICApIHtcbiAgICBjb25zdCByYXN0ZXJpemVyU3RhdGUgPSB7IGN1bGxNb2RlOiBnZnguQ3VsbE1vZGUuQkFDSyB9O1xuICAgIGNvbnN0IGRlcHRoU3RlbmNpbFN0YXRlID0geyBkZXB0aFdyaXRlOiB0cnVlIH07XG5cbiAgICBpZiAoaW5BbHBoYU1vZGUgPT09ICdNQVNLJykge1xuICAgICAgLy8gVE9ETzog6L+Z6YeM6KaB5om+5Liq5qC35pys5ouW6L+b5Y676K+V5LiLLCDnnIvmmK/kuI3mmK/lvIDkuobov5nkuKrlro8/P1xuICAgICAgb3V0RGVmaW5lc1snVVNFX0FMUEhBX1RFU1QnXSA9IHRydWU7XG4gICAgICBvdXRQcm9wZXJ0aWVzLnNldCgnYWxwaGFUaHJlc2hvbGQnLCBpbkFscGhhQ3V0T2ZmKTtcbiAgICB9IGVsc2UgaWYgKGluQWxwaGFNb2RlID09PSAnQkxFTkQnKSB7XG4gICAgICAvLyBUT0RPOiBuZWVkcyB0byBjaGVjayBtb3JlIVxuICAgICAgZGVwdGhTdGVuY2lsU3RhdGUuZGVwdGhXcml0ZSA9IGZhbHNlO1xuICAgIH1cblxuICAgIGlmIChpbkRvdWJsZVNpZGVkKSByYXN0ZXJpemVyU3RhdGUuY3VsbE1vZGUgPSBnZnguQ3VsbE1vZGUuTk9ORTtcbiAgICByZXR1cm4geyByYXN0ZXJpemVyU3RhdGUsIGRlcHRoU3RlbmNpbFN0YXRlIH07XG4gIH1cblxuICBzdGF0aWMgc2V0dXBUZXhDb29yZChcbiAgICBpbkNvb3JkOiBudW1iZXIsXG4gICAgaW5EZWZpbmU6IHN0cmluZyxcbiAgICBvdXREZWZpbmVzOiBSZWNvcmQ8c3RyaW5nLCBib29sZWFuIHwgbnVtYmVyIHwgc3RyaW5nPlxuICApIHtcbiAgICBpZiAoaW5Db29yZCA9PT0gMCkgcmV0dXJuO1xuICAgIGlmIChpbkNvb3JkICE9PSAxKSB0aHJvdyBuZXcgRXJyb3IoYHVuc3VwcG9ydGVkIHRleENvb3JkOiAke2luQ29vcmR9YCk7XG4gICAgb3V0RGVmaW5lc1tpbkRlZmluZV0gPSAndl91djEnO1xuICAgIG91dERlZmluZXNbJ0hBU19TRUNPTkRfVVYnXSA9IHRydWU7XG4gIH1cblxuICBzdGF0aWMgZ2V0QWxsVGV4dHVyZUluZm9zKGluTWF0ZXJpYWw6IElNYXRlcmlhbCkge1xuICAgIGNvbnN0IHtcbiAgICAgIHBick1ldGFsbGljUm91Z2huZXNzLFxuICAgICAgbm9ybWFsVGV4dHVyZSxcbiAgICAgIG9jY2x1c2lvblRleHR1cmUsXG4gICAgICBlbWlzc2l2ZVRleHR1cmUsXG4gICAgfSA9IGluTWF0ZXJpYWw7XG5cbiAgICBjb25zdCBvdXQ6IElUZXh0dXJlSW5mb1tdID0gW107XG4gICAgaWYgKG5vcm1hbFRleHR1cmUpIG91dC5wdXNoKG5vcm1hbFRleHR1cmUpO1xuICAgIGlmIChvY2NsdXNpb25UZXh0dXJlKSBvdXQucHVzaChvY2NsdXNpb25UZXh0dXJlKTtcbiAgICBpZiAoZW1pc3NpdmVUZXh0dXJlKSBvdXQucHVzaChlbWlzc2l2ZVRleHR1cmUpO1xuXG4gICAgaWYgKHBick1ldGFsbGljUm91Z2huZXNzKSB7XG4gICAgICBjb25zdCB7IGJhc2VDb2xvclRleHR1cmUsIG1ldGFsbGljUm91Z2huZXNzVGV4dHVyZSB9ID1cbiAgICAgICAgcGJyTWV0YWxsaWNSb3VnaG5lc3M7XG4gICAgICBpZiAoYmFzZUNvbG9yVGV4dHVyZSkgb3V0LnB1c2goYmFzZUNvbG9yVGV4dHVyZSk7XG4gICAgICBpZiAobWV0YWxsaWNSb3VnaG5lc3NUZXh0dXJlKSBvdXQucHVzaChtZXRhbGxpY1JvdWdobmVzc1RleHR1cmUpO1xuICAgIH1cbiAgICByZXR1cm4gb3V0O1xuICB9XG5cbiAgc3RhdGljIGhhc0RlZmluZWROb3JtYWxNYXAoaW5NYXRlcmlhbDogTWF0ZXJpYWwpIHtcbiAgICByZXR1cm4gISEoaW5NYXRlcmlhbCBhcyBhbnkpLl9kZWZpbmVzPy5bMF0uVVNFX05PUk1BTF9NQVA7XG4gIH1cbn1cbiIsImltcG9ydCB7IElJbmRleGVkRWxlbWVudCwgSU1hdGVyaWFsIH0gZnJvbSAnbGliLWdsdGYnO1xuaW1wb3J0IHsgQ29sb3IsIEVmZmVjdEFzc2V0LCBNYXRlcmlhbCwgVGV4dHVyZTJELCBWZWMzIH0gZnJvbSAnY2MnO1xuaW1wb3J0IHsgSGVscGVyIH0gZnJvbSAnLi4vLi4vbWlzYy9oZWxwZXInO1xuaW1wb3J0IHsgX2xvZ2dlciB9IGZyb20gJy4uLy4uL21pc2MvX2xvZ2dlcic7XG5pbXBvcnQgeyBNYXRlcmlhbFV0aWxzIH0gZnJvbSAnLi4vLi4vbWlzYy9tYXRlcmlhbC11dGlscyc7XG5cbmltcG9ydCB7IEZhY3RvcnlQcm94eUNyZWF0b3IgfSBmcm9tICcuLi8uLi9jb3JlL2RhdGEtcGFyc2UvZGF0YS1jcmVhdG9yJztcbmltcG9ydCB7IHJlZ2lzdGVyQ3JlYXRvciB9IGZyb20gJy4uLy4uL2NvcmUvZGF0YS1wYXJzZS9wYXJzZXItbWFuYWdlcic7XG5pbXBvcnQgeyBJR0xURkFzc2V0IH0gZnJvbSAnLi4vLi4vY29yZS9nbHRmLWFzc2V0LWknO1xuaW1wb3J0IHsgSUdMVEZBc3NldE9wdGlvbnMgfSBmcm9tICcuLi8uLi9nbHRmLWFzc2V0LW9wdGlvbnMnO1xuaW1wb3J0IHsgR0xURkNvbnRleHRGQ0MgfSBmcm9tICcuLi8uLi9jb3JlL2dsdGYtY29udGV4dC1mY2MnO1xuXG5AcmVnaXN0ZXJDcmVhdG9yKCdtYXRlcmlhbHMnKVxuZXhwb3J0IGNsYXNzIFBCUk1hdGVyaWFsUGFyc2VyIGV4dGVuZHMgRmFjdG9yeVByb3h5Q3JlYXRvcjwnbWF0ZXJpYWxzJz4ge1xuICBhc3luYyBwYXJzZShcbiAgICBpbkVsZW1lbnQ6IElJbmRleGVkRWxlbWVudDxJTWF0ZXJpYWw+LFxuICAgIGluQXNzZXQ6IElHTFRGQXNzZXQsXG4gICAgXzogR0xURkNvbnRleHRGQ0MsXG4gICAgaW5PcHRzOiBJR0xURkFzc2V0T3B0aW9uc1xuICApIHtcbiAgICBjb25zdCB7XG4gICAgICBuYW1lLFxuICAgICAgcGJyTWV0YWxsaWNSb3VnaG5lc3M6IHtcbiAgICAgICAgYmFzZUNvbG9yRmFjdG9yID0gWzEsIDEsIDEsIDFdLFxuICAgICAgICBiYXNlQ29sb3JUZXh0dXJlLFxuICAgICAgICBtZXRhbGxpY0ZhY3RvciA9IDEsXG4gICAgICAgIHJvdWdobmVzc0ZhY3RvciA9IDEsXG4gICAgICAgIG1ldGFsbGljUm91Z2huZXNzVGV4dHVyZSxcbiAgICAgIH0gPSB7fSxcblxuICAgICAgbm9ybWFsVGV4dHVyZSxcbiAgICAgIG9jY2x1c2lvblRleHR1cmUsXG4gICAgICBlbWlzc2l2ZVRleHR1cmUsXG4gICAgICBlbWlzc2l2ZUZhY3RvciA9IFswLCAwLCAwXSxcbiAgICAgIGFscGhhTW9kZSA9ICdPUEFRVUUnLFxuICAgICAgYWxwaGFDdXRvZmYgPSAwLjUsXG4gICAgICBkb3VibGVTaWRlZCxcbiAgICB9ID0gaW5FbGVtZW50LnZhbHVlO1xuXG4gICAgLy8gX2xvZ2dlci5sb2coKT8ub3V0KGBydW4gcGJyOiAke25hbWV9YCk7XG5cbiAgICBjb25zdCBtYXRlcmlhbCA9IG5ldyBNYXRlcmlhbCgpO1xuICAgIGlmIChuYW1lKSBtYXRlcmlhbC5uYW1lID0gbmFtZTtcblxuICAgIGNvbnN0IHByb3BlcnRpZXM6IE1hcDxzdHJpbmcsIG51bWJlciB8IFZlYzMgfCBDb2xvciB8IFRleHR1cmUyRD4gPVxuICAgICAgbmV3IE1hcCgpO1xuICAgIGNvbnN0IGRlZmluZXM6IFJlY29yZDxzdHJpbmcsIGJvb2xlYW4gfCBudW1iZXIgfCBzdHJpbmc+ID0ge307XG5cbiAgICBjb25zdCB0ZXh0dXJlVGFza3MgPSBbXTtcblxuICAgIGlmIChtZXRhbGxpY1JvdWdobmVzc1RleHR1cmUpIHtcbiAgICAgIGNvbnN0IHsgaW5kZXgsIHRleENvb3JkID0gMCB9ID0gbWV0YWxsaWNSb3VnaG5lc3NUZXh0dXJlO1xuICAgICAgaWYgKHRleENvb3JkICE9PSAwKVxuICAgICAgICBfbG9nZ2VyXG4gICAgICAgICAgLndhcm4oJ3BhcnNlci5tYXQnKVxuICAgICAgICAgID8ub3V0KFxuICAgICAgICAgICAgYG1ldGFsbGljUm91Z2huZXNzVGV4dHVyZSBkb2Vzbid0IHN1cHBvcnQgbm9uLXplcm8gdGV4Q29vcmQ6ICR7dGV4Q29vcmR9YFxuICAgICAgICAgICk7XG5cbiAgICAgIHRleHR1cmVUYXNrcy5wdXNoKFxuICAgICAgICBpbkFzc2V0LmxvYWRBc3NldCgndGV4dHVyZXMnLCBpbmRleCkudGhlbigodGV4dHVyZSkgPT4ge1xuICAgICAgICAgIHByb3BlcnRpZXMuc2V0KCdwYnJNYXAnLCB0ZXh0dXJlKTtcbiAgICAgICAgICBkZWZpbmVzWydVU0VfUEJSX01BUCddID0gdHJ1ZTtcbiAgICAgICAgfSlcbiAgICAgICk7XG4gICAgfVxuXG4gICAgaWYgKGJhc2VDb2xvclRleHR1cmUpIHtcbiAgICAgIGNvbnN0IHsgaW5kZXgsIHRleENvb3JkID0gMCB9ID0gYmFzZUNvbG9yVGV4dHVyZTtcbiAgICAgIE1hdGVyaWFsVXRpbHMuc2V0dXBUZXhDb29yZCh0ZXhDb29yZCwgJ0FMQkVET19VVicsIGRlZmluZXMpO1xuXG4gICAgICB0ZXh0dXJlVGFza3MucHVzaChcbiAgICAgICAgaW5Bc3NldC5sb2FkQXNzZXQoJ3RleHR1cmVzJywgaW5kZXgpLnRoZW4oKHRleHR1cmUpID0+IHtcbiAgICAgICAgICBwcm9wZXJ0aWVzLnNldCgnbWFpblRleHR1cmUnLCB0ZXh0dXJlKTtcbiAgICAgICAgICBkZWZpbmVzWydVU0VfQUxCRURPX01BUCddID0gdHJ1ZTtcbiAgICAgICAgfSlcbiAgICAgICk7XG4gICAgfVxuXG4gICAgaWYgKG5vcm1hbFRleHR1cmUpIHtcbiAgICAgIGNvbnN0IHsgaW5kZXgsIHRleENvb3JkID0gMCwgc2NhbGUgPSAxIH0gPSBub3JtYWxUZXh0dXJlO1xuICAgICAgTWF0ZXJpYWxVdGlscy5zZXR1cFRleENvb3JkKHRleENvb3JkLCAnTk9STUFMX1VWJywgZGVmaW5lcyk7XG5cbiAgICAgIHRleHR1cmVUYXNrcy5wdXNoKFxuICAgICAgICBpbkFzc2V0LmxvYWRBc3NldCgndGV4dHVyZXMnLCBpbmRleCkudGhlbigodGV4dHVyZSkgPT4ge1xuICAgICAgICAgIHByb3BlcnRpZXMuc2V0KCdub3JtYWxNYXAnLCB0ZXh0dXJlKTtcbiAgICAgICAgICBwcm9wZXJ0aWVzLnNldCgnbm9ybWFsU3RyZW5ndGgnLCBzY2FsZSk7XG4gICAgICAgICAgZGVmaW5lc1snVVNFX05PUk1BTF9NQVAnXSA9IHRydWU7XG4gICAgICAgIH0pXG4gICAgICApO1xuICAgIH1cblxuICAgIGlmIChvY2NsdXNpb25UZXh0dXJlKSB7XG4gICAgICBjb25zdCB7IGluZGV4LCB0ZXhDb29yZCA9IDAsIHN0cmVuZ3RoID0gMSB9ID0gb2NjbHVzaW9uVGV4dHVyZTtcbiAgICAgIGlmICh0ZXhDb29yZCAhPT0gMClcbiAgICAgICAgX2xvZ2dlclxuICAgICAgICAgIC53YXJuKCdwYXJzZXIubWF0JylcbiAgICAgICAgICA/Lm91dChcbiAgICAgICAgICAgIGBvY2NsdXNpb25UZXh0dXJlIGRvZXNuJ3Qgc3VwcG9ydCBub24temVybyB0ZXhDb29yZDogJHt0ZXhDb29yZH1gXG4gICAgICAgICAgKTtcblxuICAgICAgdGV4dHVyZVRhc2tzLnB1c2goXG4gICAgICAgIGluQXNzZXQubG9hZEFzc2V0KCd0ZXh0dXJlcycsIGluZGV4KS50aGVuKCh0ZXh0dXJlKSA9PiB7XG4gICAgICAgICAgcHJvcGVydGllcy5zZXQoJ29jY2x1c2lvbk1hcCcsIHRleHR1cmUpO1xuICAgICAgICAgIHByb3BlcnRpZXMuc2V0KCdvY2NsdXNpb24nLCBzdHJlbmd0aCk7XG4gICAgICAgICAgZGVmaW5lc1snVVNFX09DQ0xVU0lPTl9NQVAnXSA9IHRydWU7XG4gICAgICAgIH0pXG4gICAgICApO1xuICAgIH1cblxuICAgIGlmIChlbWlzc2l2ZVRleHR1cmUpIHtcbiAgICAgIGNvbnN0IHsgaW5kZXgsIHRleENvb3JkID0gMCB9ID0gZW1pc3NpdmVUZXh0dXJlO1xuICAgICAgTWF0ZXJpYWxVdGlscy5zZXR1cFRleENvb3JkKHRleENvb3JkLCAnRU1JU1NJVkVfVVYnLCBkZWZpbmVzKTtcblxuICAgICAgdGV4dHVyZVRhc2tzLnB1c2goXG4gICAgICAgIGluQXNzZXQubG9hZEFzc2V0KCd0ZXh0dXJlcycsIGluZGV4KS50aGVuKCh0ZXh0dXJlKSA9PiB7XG4gICAgICAgICAgcHJvcGVydGllcy5zZXQoJ2VtaXNzaXZlTWFwJywgdGV4dHVyZSk7XG4gICAgICAgICAgZGVmaW5lc1snVVNFX0VNSVNTSVZFX01BUCddID0gdHJ1ZTtcbiAgICAgICAgfSlcbiAgICAgICk7XG4gICAgfVxuXG4gICAgYXdhaXQgUHJvbWlzZS5hbGwodGV4dHVyZVRhc2tzKTtcblxuICAgIHByb3BlcnRpZXMuc2V0KCdtYWluQ29sb3InLCBIZWxwZXIubjRUb0NvbG9yKGJhc2VDb2xvckZhY3RvcikpO1xuICAgIHByb3BlcnRpZXMuc2V0KCdtZXRhbGxpYycsIG1ldGFsbGljRmFjdG9yKTtcbiAgICBwcm9wZXJ0aWVzLnNldCgncm91Z2huZXNzJywgcm91Z2huZXNzRmFjdG9yKTtcblxuICAgIC8qKlxuICAgICAqIFtOT1RJQ0VdXG4gICAgICogY29jb3Mg6buY6K6kJ2J1aWx0aW4tc3RhbmRhcmQn6L+Z6YeM5pyJ6Zeu6aKYOiDlgYflpoLlkIzml7blrZjlnKggZW1pc3NpdmUg5ZKMIGVtaXNzaXZlVGV4dHVyZSxcbiAgICAgKiDmoLnmja4gZ2xURiDop4TojIMsIOS6jOiAheW6lOivpeaYr1wi55u45LmYXCLnmoTlhbPns7s7IOiAjCdidWlsdGluLXN0YW5kYXJkJ+W9k+WJjSgzLjguMynmmK9cIuS6jOmAieS4gFwi55qE5YWz57O7LlxuICAgICAqIOS7k+W6k+S4reaPkOS+m+eahCBcInBicjJcIiDph4zpnaLkv67mraPkuobmraTlpIQgKOaUueS4uuS6huebuOS5mClcbiAgICAgKi9cbiAgICBwcm9wZXJ0aWVzLnNldCgnZW1pc3NpdmUnLCBIZWxwZXIubjRUb0NvbG9yKGVtaXNzaXZlRmFjdG9yKSk7XG5cbiAgICBjb25zdCBibGVuZFRhcmdldCA9IEhlbHBlci5hbHBoYU1vZGVUb0JsZW5kVGFyZ2V0KGFscGhhTW9kZSk7XG5cbiAgICBjb25zdCB7IHJhc3Rlcml6ZXJTdGF0ZSwgZGVwdGhTdGVuY2lsU3RhdGUgfSA9XG4gICAgICBNYXRlcmlhbFV0aWxzLmdlblJhc3Rlcml6ZXJBbmREZXB0aFN0ZW5jaWxTdGF0ZShcbiAgICAgICAgYWxwaGFNb2RlLFxuICAgICAgICBhbHBoYUN1dG9mZixcbiAgICAgICAgISFkb3VibGVTaWRlZCxcbiAgICAgICAgcHJvcGVydGllcyxcbiAgICAgICAgZGVmaW5lc1xuICAgICAgKTtcblxuICAgIC8vIOWPliBwYnIgZWZmZWN0LCDkvJjlhYjnuqc6XG4gICAgLy8gb3B0aW9ucy5wYnJFZmZlY3QgPiBb5YWo5bGA6YWN572uXSA+ICdidWlsdGluLXN0YW5kYXJkJ1xuICAgIGNvbnN0IGN1c3RvbUVmZmVjdCA9IGluT3B0cy5wYnJFZmZlY3Q7XG4gICAgY29uc3QgZWZmZWN0QXNzZXQgPVxuICAgICAgdHlwZW9mIGN1c3RvbUVmZmVjdCA9PT0gJ3N0cmluZydcbiAgICAgICAgPyBFZmZlY3RBc3NldC5nZXQoY3VzdG9tRWZmZWN0KVxuICAgICAgICA6IGN1c3RvbUVmZmVjdCB8fCBFZmZlY3RBc3NldC5nZXQoJ2J1aWx0aW4tc3RhbmRhcmQnKTtcblxuICAgIGlmICghZWZmZWN0QXNzZXQpXG4gICAgICB0aHJvdyBuZXcgRXJyb3IoYHBiciBlZmZlY3QgKCdwYnIyJyBvciAnYnVpbHRpbi1zdGFuZGFyZCcpIG5vdCBmb3VuZC4uLmApO1xuXG4gICAgbWF0ZXJpYWwuaW5pdGlhbGl6ZSh7XG4gICAgICBlZmZlY3RBc3NldCxcbiAgICAgIHN0YXRlczoge1xuICAgICAgICBibGVuZFN0YXRlOiB7IHRhcmdldHM6IFtibGVuZFRhcmdldF0gfSxcbiAgICAgICAgcmFzdGVyaXplclN0YXRlLFxuICAgICAgICBkZXB0aFN0ZW5jaWxTdGF0ZSxcbiAgICAgIH0sXG4gICAgICBkZWZpbmVzLFxuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCBba2V5LCB2YWx1ZV0gb2YgcHJvcGVydGllcykge1xuICAgICAgbWF0ZXJpYWwuc2V0UHJvcGVydHkoa2V5LCB2YWx1ZSk7XG4gICAgfVxuICAgIHJldHVybiBtYXRlcmlhbDtcbiAgfVxufVxuIiwiaW1wb3J0IHtcbiAgRVNhbXBsZXJGaWx0ZXIsXG4gIEVTYW1wbGVyV3JhcCxcbiAgSUluZGV4ZWRFbGVtZW50LFxuICBJVGV4dHVyZSxcbn0gZnJvbSAnbGliLWdsdGYnO1xuaW1wb3J0IHsgVGV4dHVyZTJEIH0gZnJvbSAnY2MnO1xuXG5pbXBvcnQgeyBIZWxwZXIgfSBmcm9tICcuLi8uLi9taXNjL2hlbHBlcic7XG5pbXBvcnQgeyBGYWN0b3J5UHJveHlDcmVhdG9yIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL2RhdGEtY3JlYXRvcic7XG5pbXBvcnQgeyByZWdpc3RlckNyZWF0b3IgfSBmcm9tICcuLi8uLi9jb3JlL2RhdGEtcGFyc2UvcGFyc2VyLW1hbmFnZXInO1xuaW1wb3J0IHsgR0xURkNvbnRleHRGQ0MgfSBmcm9tICcuLi8uLi9jb3JlL2dsdGYtY29udGV4dC1mY2MnO1xuaW1wb3J0IHsgSUdMVEZBc3NldCB9IGZyb20gJy4uLy4uL2NvcmUvZ2x0Zi1hc3NldC1pJztcblxuQHJlZ2lzdGVyQ3JlYXRvcigndGV4dHVyZXMnKVxuZXhwb3J0IGNsYXNzIFRleHR1cmVQYXJzZXIgZXh0ZW5kcyBGYWN0b3J5UHJveHlDcmVhdG9yPCd0ZXh0dXJlcyc+IHtcbiAgYXN5bmMgcGFyc2UoXG4gICAgaW5FbGVtZW50OiBJSW5kZXhlZEVsZW1lbnQ8SVRleHR1cmU+LFxuICAgIGluQXNzZXQ6IElHTFRGQXNzZXQsXG4gICAgaW5DdHg6IEdMVEZDb250ZXh0RkNDXG4gICkge1xuICAgIGNvbnN0IHsgc2FtcGxlciwgbmFtZSB9ID0gaW5FbGVtZW50LnZhbHVlO1xuICAgIGNvbnN0IHNvdXJjZSA9IHRoaXMuX3BhcnNlVGV4dHVyZVNvdXJjZShpbkVsZW1lbnQudmFsdWUpO1xuXG4gICAgaWYgKHNvdXJjZSA9PT0gdW5kZWZpbmVkKVxuICAgICAgdGhyb3cgbmV3IEVycm9yKFxuICAgICAgICBgcGFyc2VUZXh0dXJlIGZhaWxlZDogdGV4dHVyZXNbJHtpbkVsZW1lbnQuaW5kZXh9XSBoYXMgbm8gc291cmNlYFxuICAgICAgKTtcblxuICAgIGNvbnN0IGltZ0Fzc2V0ID0gYXdhaXQgaW5Bc3NldC5sb2FkQXNzZXQoJ2ltYWdlcycsIHNvdXJjZSk7XG5cbiAgICBjb25zdCBvdXRUZXh0dXJlID0gbmV3IFRleHR1cmUyRCgpO1xuICAgIGlmIChuYW1lKSBvdXRUZXh0dXJlLm5hbWUgPSBuYW1lO1xuICAgIG91dFRleHR1cmUuaW1hZ2UgPSBpbWdBc3NldDtcblxuICAgIC8vIGFwcGx5IHNhbXBsZXJcbiAgICAvLyBUT0RPOiBmaWx0ZXJzIOi3nyBjb2NvcyDlr7nkuI3kuIpcbiAgICBjb25zdCB7XG4gICAgICBtYWdGaWx0ZXIgPSBFU2FtcGxlckZpbHRlci5MSU5FQVIsXG4gICAgICBtaW5GaWx0ZXIgPSBFU2FtcGxlckZpbHRlci5MSU5FQVIsXG4gICAgICB3cmFwUyA9IEVTYW1wbGVyV3JhcC5SRVBFQVQsXG4gICAgICB3cmFwVCA9IEVTYW1wbGVyV3JhcC5SRVBFQVQsXG4gICAgfSA9IChzYW1wbGVyICE9PSB1bmRlZmluZWQgJiYgaW5DdHguZ2V0KCdzYW1wbGVycycsIHNhbXBsZXIpKSB8fCB7fTtcblxuICAgIG91dFRleHR1cmUuc2V0V3JhcE1vZGUoXG4gICAgICBIZWxwZXIud3JhcFRvQ29jb3NXcmFwKHdyYXBTKSxcbiAgICAgIEhlbHBlci53cmFwVG9Db2Nvc1dyYXAod3JhcFQpXG4gICAgKTtcblxuICAgIG91dFRleHR1cmUuc2V0RmlsdGVycyhcbiAgICAgIEhlbHBlci5maWx0ZXJUb0NvY29zRmlsdGVyKG1pbkZpbHRlciksXG4gICAgICBIZWxwZXIuZmlsdGVyVG9Db2Nvc0ZpbHRlcihtYWdGaWx0ZXIpXG4gICAgKTtcblxuICAgIHJldHVybiBvdXRUZXh0dXJlO1xuICB9XG5cbiAgcHJvdGVjdGVkIF9wYXJzZVRleHR1cmVTb3VyY2UoaW5FbGVtZW50OiBJVGV4dHVyZSkge1xuICAgIHJldHVybiBpbkVsZW1lbnQuc291cmNlO1xuICB9XG59XG4iLCJpbXBvcnQgeyBhc3NldE1hbmFnZXIsIEltYWdlQXNzZXQgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBJSW1hZ2UsIElJbmRleGVkRWxlbWVudCB9IGZyb20gJ2xpYi1nbHRmJztcbmltcG9ydCB7IF9sb2dnZXIgfSBmcm9tICcuLi8uLi9taXNjL19sb2dnZXInO1xuaW1wb3J0IHsgRGF0YUNyZWF0b3IgfSBmcm9tICcuLi8uLi9jb3JlL2RhdGEtcGFyc2UvZGF0YS1jcmVhdG9yJztcbmltcG9ydCB7IEhlbHBlciB9IGZyb20gJy4uLy4uL21pc2MvaGVscGVyJztcbmltcG9ydCB7IHJlZ2lzdGVyQ3JlYXRvciB9IGZyb20gJy4uLy4uL2NvcmUvZGF0YS1wYXJzZS9wYXJzZXItbWFuYWdlcic7XG5pbXBvcnQgeyBJR0xURkFzc2V0IH0gZnJvbSAnLi4vLi4vY29yZS9nbHRmLWFzc2V0LWknO1xuaW1wb3J0IHsgR0xURkNvbnRleHRGQ0MgfSBmcm9tICcuLi8uLi9jb3JlL2dsdGYtY29udGV4dC1mY2MnO1xuXG5AcmVnaXN0ZXJDcmVhdG9yKCdpbWFnZXMnKVxuZXhwb3J0IGNsYXNzIEltYWdlUGFyc2VyIGV4dGVuZHMgRGF0YUNyZWF0b3I8J2ltYWdlcyc+IHtcbiAgcGFyc2UoXG4gICAgaW5FbGVtZW50OiBJSW5kZXhlZEVsZW1lbnQ8SUltYWdlPixcbiAgICBpbkFzc2V0OiBJR0xURkFzc2V0LFxuICAgIGluQ3R4OiBHTFRGQ29udGV4dEZDQ1xuICApIHtcbiAgICByZXR1cm4gbmV3IFByb21pc2U8SW1hZ2VBc3NldD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgICAgY29uc3Qge1xuICAgICAgICB2YWx1ZTogeyB1cmksIGJ1ZmZlclZpZXcsIG1pbWVUeXBlIH0sXG4gICAgICAgIGluZGV4LFxuICAgICAgfSA9IGluRWxlbWVudDtcblxuICAgICAgaWYgKHVyaSkge1xuICAgICAgICBpZiAoSGVscGVyLmlzQUJhc2U2NFVybCh1cmkpKSB7XG4gICAgICAgICAgdGhpcy5fYXNzZXRGcm9tU3JjKHVyaSwgaW5Bc3NldCwgaW5kZXgsIHJlc29sdmUsIHJlamVjdCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYXNzZXRNYW5hZ2VyLmxvYWRSZW1vdGU8SW1hZ2VBc3NldD4oXG4gICAgICAgICAgICBpbkN0eC5yZXNvbHZlU3ViVXJsKHVyaSksXG4gICAgICAgICAgICAoZXJyLCB2YWx1ZSkgPT4ge1xuICAgICAgICAgICAgICBpZiAoZXJyKSByZXR1cm4gcmVqZWN0KGVycik7XG4gICAgICAgICAgICAgIHJldHVybiByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGJ1ZmZlclZpZXcgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICBpbkFzc2V0LmxvYWRBc3NldCgnYnVmZmVyVmlld3MnLCBidWZmZXJWaWV3KS50aGVuKCh7IGRhdGEgfSkgPT4ge1xuICAgICAgICAgIGlmICghbWltZVR5cGUpXG4gICAgICAgICAgICByZXR1cm4gcmVqZWN0KFxuICAgICAgICAgICAgICBuZXcgRXJyb3IoXG4gICAgICAgICAgICAgICAgYGludmFsaWQgaW1hZ2VzWyR7aW5kZXh9XTogbWltZVR5cGUgbXVzdCBiZSBkZWZpbmVkIGZvciBidWZmZXJWaWV3IGltYWdlYFxuICAgICAgICAgICAgICApXG4gICAgICAgICAgICApO1xuXG4gICAgICAgICAgLy8gSW1hZ2VBc3NldC5cbiAgICAgICAgICBjb25zdCBibG9iID0gbmV3IEJsb2IoW2RhdGFdLCB7IHR5cGU6IG1pbWVUeXBlIH0pO1xuXG4gICAgICAgICAgdGhpcy5fYXNzZXRGcm9tU3JjKFxuICAgICAgICAgICAgVVJMLmNyZWF0ZU9iamVjdFVSTChibG9iKSxcbiAgICAgICAgICAgIGluQXNzZXQsXG4gICAgICAgICAgICBpbmRleCxcbiAgICAgICAgICAgIHJlc29sdmUsXG4gICAgICAgICAgICByZWplY3RcbiAgICAgICAgICApO1xuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiByZWplY3QoXG4gICAgICAgICAgbmV3IEVycm9yKGBpbnZhbGlkIGltYWdlc1ske2luZGV4fV06IG5vIHVyaSBvciBidWZmZXJWaWV3YClcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgX2Fzc2V0RnJvbVNyYyhcbiAgICBpblNyYzogc3RyaW5nLFxuICAgIGluQXNzZXQ6IElHTFRGQXNzZXQsXG4gICAgaW5JbmRleDogbnVtYmVyLFxuICAgIGluUmVzb2x2ZTogKGltZzogSW1hZ2VBc3NldCkgPT4gdm9pZCxcbiAgICBpblJlamVjdDogKHJlYXNvbjogRXJyb3IpID0+IHZvaWRcbiAgKSB7XG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG5cbiAgICBpbWcub25lcnJvciA9IGZ1bmN0aW9uIChlcnIpIHtcbiAgICAgIGltZy5vbmxvYWQgPSBudWxsO1xuICAgICAgaW1nLm9uZXJyb3IgPSBudWxsO1xuICAgICAgaWYgKHR5cGVvZiBlcnIgPT09ICdzdHJpbmcnKSByZXR1cm4gaW5SZWplY3QobmV3IEVycm9yKGVycikpO1xuICAgICAgX2xvZ2dlci5lcnJvcigpPy5vdXQoJ2dvdCBlcnIgZXZ0OiAnLCBlcnIpO1xuICAgICAgcmV0dXJuIGluUmVqZWN0KFxuICAgICAgICBuZXcgRXJyb3IoYGdvdCBlcnIgZXZ0IG9uIGNyZWF0aW5nIEltYWdlOiB0eXBlICR7ZXJyLnR5cGV9YClcbiAgICAgICk7XG4gICAgfTtcblxuICAgIGltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICBpbWcub25sb2FkID0gbnVsbDtcbiAgICAgIGltZy5vbmVycm9yID0gbnVsbDtcbiAgICAgIGFzc2V0TWFuYWdlci5mYWN0b3J5LmNyZWF0ZShcbiAgICAgICAgaW5Bc3NldC5tYWtlQXNzZXRJZCh0aGlzLnRhcmdldEZpZWxkLCBpbkluZGV4KSxcbiAgICAgICAgaW1nLFxuICAgICAgICAnLmltYWdlJyxcbiAgICAgICAge30sXG4gICAgICAgIChlcnIsIHZhbHVlKSA9PiB7XG4gICAgICAgICAgaWYgKGVycikgcmV0dXJuIGluUmVqZWN0KGVycik7XG4gICAgICAgICAgcmV0dXJuIGluUmVzb2x2ZSh2YWx1ZSBhcyBJbWFnZUFzc2V0KTtcbiAgICAgICAgfVxuICAgICAgKTtcbiAgICB9O1xuXG4gICAgaW1nLmNyb3NzT3JpZ2luID0gJ2Fub255bW91cyc7XG4gICAgaW1nLnNyYyA9IGluU3JjO1xuICB9XG59XG4iLCJpbXBvcnQgeyBBc3NldCB9IGZyb20gJ2NjJztcblxuZXhwb3J0IGNsYXNzIEJ1ZmZlclZpZXdBc3NldCBleHRlbmRzIEFzc2V0IHtcbiAgLyoqXG4gICAqIFRoZSBwYXJzZWQgYC5idWZmZXJgIGRhdGEuICggd2l0aCBgLmJ5dGVPZmZzZXRgIGFuZCBgLmJ5dGVMZW5ndGhgIGNvbnNpZGVyZWQpXG4gICAqL1xuICBwdWJsaWMgcmVhZG9ubHkgZGF0YTogVWludDhBcnJheTtcblxuICBjb25zdHJ1Y3RvcihkYXRhOiBVaW50OEFycmF5LCBuYW1lPzogc3RyaW5nKSB7XG4gICAgc3VwZXIobmFtZSk7XG4gICAgdGhpcy5kYXRhID0gZGF0YTtcbiAgfVxuXG4gIC8qKiBidWZmZXJWaWV3LmJ5dGVTdHJpZGU/ICovXG4gIGJ5dGVTdHJpZGU/OiBudW1iZXI7XG5cbiAgLyoqIGJ1ZmZlclZpZXcudGFyZ2V0PyAqL1xuICB0YXJnZXQ/OiBudW1iZXI7XG59XG4iLCJpbXBvcnQgeyBJQnVmZmVyVmlldywgSUluZGV4ZWRFbGVtZW50IH0gZnJvbSAnbGliLWdsdGYnO1xuaW1wb3J0IHsgQnVmZmVyVmlld0Fzc2V0IH0gZnJvbSAnLi4vLi4vaW50ZXJtZWRpYXRlcy9idWZmZXItdmlldy1hc3NldCc7XG5pbXBvcnQgeyBGYWN0b3J5UHJveHlDcmVhdG9yIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL2RhdGEtY3JlYXRvcic7XG5pbXBvcnQgeyByZWdpc3RlckNyZWF0b3IgfSBmcm9tICcuLi8uLi9jb3JlL2RhdGEtcGFyc2UvcGFyc2VyLW1hbmFnZXInO1xuaW1wb3J0IHsgSUdMVEZBc3NldCB9IGZyb20gJy4uLy4uL2NvcmUvZ2x0Zi1hc3NldC1pJztcblxuQHJlZ2lzdGVyQ3JlYXRvcignYnVmZmVyVmlld3MnKVxuZXhwb3J0IGNsYXNzIEJ1ZmZlclZpZXdQYXJzZXIgZXh0ZW5kcyBGYWN0b3J5UHJveHlDcmVhdG9yPCdidWZmZXJWaWV3cyc+IHtcbiAgYXN5bmMgcGFyc2UoaW5FbGVtZW50OiBJSW5kZXhlZEVsZW1lbnQ8SUJ1ZmZlclZpZXc+LCBpbkFzc2V0OiBJR0xURkFzc2V0KSB7XG4gICAgY29uc3Qge1xuICAgICAgYnVmZmVyLFxuICAgICAgYnl0ZUxlbmd0aCxcbiAgICAgIGJ5dGVPZmZzZXQgPSAwLFxuICAgICAgYnl0ZVN0cmlkZSxcbiAgICAgIHRhcmdldCxcbiAgICB9ID0gaW5FbGVtZW50LnZhbHVlO1xuICAgIGNvbnN0IGJ1ZmZlckFzc2V0ID0gYXdhaXQgaW5Bc3NldC5sb2FkQXNzZXQoJ2J1ZmZlcnMnLCBidWZmZXIpO1xuICAgIGNvbnN0IG91dCA9IG5ldyBCdWZmZXJWaWV3QXNzZXQoXG4gICAgICBuZXcgVWludDhBcnJheShidWZmZXJBc3NldC5idWZmZXIoKSwgYnl0ZU9mZnNldCwgYnl0ZUxlbmd0aClcbiAgICApO1xuICAgIG91dC5ieXRlU3RyaWRlID0gYnl0ZVN0cmlkZTtcbiAgICBvdXQudGFyZ2V0ID0gdGFyZ2V0O1xuICAgIHJldHVybiBvdXQ7XG4gIH1cbn1cbiIsImltcG9ydCB7IEFzc2V0IH0gZnJvbSAnY2MnO1xuaW1wb3J0IHsgSW1tdXRhYmxlLCBJVHlwZWRBcnJheSB9IGZyb20gJ2xpYi1nbHRmJztcblxuZXhwb3J0IGNsYXNzIEFjY2Vzc29yQXNzZXQgZXh0ZW5kcyBBc3NldCB7XG4gIHB1YmxpYyByZWFkb25seSBkYXRhOiBJVHlwZWRBcnJheTtcblxuICBjb25zdHJ1Y3RvcihkYXRhOiBJVHlwZWRBcnJheSwgbmFtZT86IHN0cmluZykge1xuICAgIHN1cGVyKG5hbWUpO1xuICAgIHRoaXMuZGF0YSA9IGRhdGE7XG4gIH1cbiAgbm9ybWFsaXplZD86IGJvb2xlYW47XG4gIG1pbj86IEltbXV0YWJsZTxudW1iZXJbXT47XG4gIG1heD86IEltbXV0YWJsZTxudW1iZXJbXT47XG59XG4iLCJpbXBvcnQge1xuICBFQWNjZXNzb3JDb21wb25lbnRUeXBlLFxuICBHTFRGLFxuICBJQWNjZXNzb3IsXG4gIElBY2Nlc3NvclNwYXJzZSxcbiAgSUluZGV4ZWRFbGVtZW50LFxuICBJVHlwZWRBcnJheSxcbn0gZnJvbSAnbGliLWdsdGYnO1xuaW1wb3J0IHsgQWNjZXNzb3JBc3NldCB9IGZyb20gJy4uLy4uL2ludGVybWVkaWF0ZXMvYWNjZXNzb3ItYXNzZXQnO1xuaW1wb3J0IHsgX2xvZ2dlciB9IGZyb20gJy4uLy4uL21pc2MvX2xvZ2dlcic7XG5pbXBvcnQgeyBGYWN0b3J5UHJveHlDcmVhdG9yIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL2RhdGEtY3JlYXRvcic7XG5pbXBvcnQgeyByZWdpc3RlckNyZWF0b3IgfSBmcm9tICcuLi8uLi9jb3JlL2RhdGEtcGFyc2UvcGFyc2VyLW1hbmFnZXInO1xuaW1wb3J0IHsgSUdMVEZBc3NldCB9IGZyb20gJy4uLy4uL2NvcmUvZ2x0Zi1hc3NldC1pJztcblxuQHJlZ2lzdGVyQ3JlYXRvcignYWNjZXNzb3JzJylcbmV4cG9ydCBjbGFzcyBBY2Nlc3NvclBhcnNlciBleHRlbmRzIEZhY3RvcnlQcm94eUNyZWF0b3I8J2FjY2Vzc29ycyc+IHtcbiAgYXN5bmMgcGFyc2UoaW5FbGVtZW50OiBJSW5kZXhlZEVsZW1lbnQ8SUFjY2Vzc29yPiwgaW5Bc3NldDogSUdMVEZBc3NldCkge1xuICAgIGNvbnN0IHtcbiAgICAgIGJ1ZmZlclZpZXc6IGJ1ZmZlclZpZXdJbmRleCxcbiAgICAgIGJ5dGVPZmZzZXQ6IGFCeXRlT2Zmc2V0ID0gMCxcbiAgICAgIGNvbXBvbmVudFR5cGUsXG4gICAgICB0eXBlOiBhVHlwZSxcbiAgICAgIGNvdW50OiBhQ291bnQsXG4gICAgICBub3JtYWxpemVkLFxuICAgICAgbWluLFxuICAgICAgbWF4LFxuICAgICAgc3BhcnNlLFxuICAgIH0gPSBpbkVsZW1lbnQudmFsdWU7XG5cbiAgICBpZiAobm9ybWFsaXplZCkge1xuICAgICAgX2xvZ2dlclxuICAgICAgICAud2FybigncGFyc2VyLmFjY2Vzc29yJylcbiAgICAgICAgPy5vdXQoJ1RPRE86IOWPkeeOsCBub3JtYWxpemVkIOaVsOaNrjog5b6F6aqM6K+BLCDlvZPliY3mnKrlgZrku7vkvZXlpITnkIYuJyk7XG4gICAgfVxuICAgIGNvbnN0IGRhdGFUeXBlID0gR0xURi5nZXRDb21wb25lbnRUeXBlZEFycmF5KGNvbXBvbmVudFR5cGUpO1xuICAgIGNvbnN0IG5Db21wb25lbnRzID0gR0xURi5nZXROdW1Db21wb25lbnRzKGFUeXBlKTtcbiAgICBjb25zdCBlbGVtZW50U2l6ZSA9IGRhdGFUeXBlLkJZVEVTX1BFUl9FTEVNRU5UICogbkNvbXBvbmVudHM7XG4gICAgbGV0IG91dERhdGE7XG4gICAgaWYgKGJ1ZmZlclZpZXdJbmRleCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBjb25zdCBidWZmZXJWaWV3RGF0YSA9IGF3YWl0IGluQXNzZXQubG9hZEFzc2V0KFxuICAgICAgICAnYnVmZmVyVmlld3MnLFxuICAgICAgICBidWZmZXJWaWV3SW5kZXhcbiAgICAgICk7XG4gICAgICBjb25zdCB7IGJ5dGVTdHJpZGUsIGRhdGE6IGJEYXRhIH0gPSBidWZmZXJWaWV3RGF0YTtcbiAgICAgIGlmICghYkRhdGEpXG4gICAgICAgIHRocm93IG5ldyBFcnJvcihcbiAgICAgICAgICBgaW1wb3NzaWJsZTogYnVmZmVyVmlld1ske2J1ZmZlclZpZXdJbmRleH1dIG5vIGRhdGEuLi5gXG4gICAgICAgICk7XG4gICAgICBpZiAoYnl0ZVN0cmlkZSAhPT0gdW5kZWZpbmVkICYmIGJ5dGVTdHJpZGUgIT09IGVsZW1lbnRTaXplKSB7XG4gICAgICAgIC8vIEl0IG1lYW5zIHRoZSBhY2Nlc3NvciB2YWx1ZXMgYXJlIG5vdCB0aWdodGx5LXBhY2tlZCEgRnJvbSB0aGUgRE9DOlxuICAgICAgICAvLyAxLiAuLi50aGUgbG9jYXRpb25zIG9mIHRoZSBzdWJzZXF1ZW50IGRhdGEgZWxlbWVudHMgYXJlIGNvbnRyb2xsZWQgYnkgdGhlIGJ1ZmZlclZpZXcuYnl0ZVN0cmlkZSBwcm9wZXJ0eS5cbiAgICAgICAgLy8gKCBodHRwczovL3JlZ2lzdHJ5Lmtocm9ub3Mub3JnL2dsVEYvc3BlY3MvMi4wL2dsVEYtMi4wLmh0bWwjYWNjZXNzb3JzLW92ZXJ2aWV3IClcbiAgICAgICAgLy8gMi4gV2hlbiBhY2Nlc3NvciB2YWx1ZXMgYXJlIG5vdCB0aWdodGx5LXBhY2tlZCAoaS5lLiwgYnVmZmVyVmlldy5ieXRlU3RyaWRlIGlzIGdyZWF0ZXIgdGhhbiBlbGVtZW504oCZcyBieXRlIGxlbmd0aCksXG4gICAgICAgIC8vIGl0ZXJhdGlvbiBvdmVyIHRoZSBjcmVhdGVkIGRhdGEgdmlldyB3b3VsZCBuZWVkIHRvIHRha2UgaW50ZXJsZWF2ZWQgdmFsdWVzIGludG8gYWNjb3VudCAoaS5lLiwgc2tpcCB0aGVtKS5cbiAgICAgICAgLy8gKCBodHRwczovL3JlZ2lzdHJ5Lmtocm9ub3Mub3JnL2dsVEYvc3BlY3MvMi4wL2dsVEYtMi4wLmh0bWwjZGF0YS1hbGlnbm1lbnQgKVxuICAgICAgICAvLyBkZWJ1ZyB0ZXN0OiBzaG91bGQgbmV2ZXIgaGFwcGVuZWQuXG4gICAgICAgIGlmIChieXRlU3RyaWRlIDwgZWxlbWVudFNpemUpXG4gICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdiYWQgZGF0YTogYnl0ZVN0cmlkZSA8IGVsZW1lbnRTaXplIScpO1xuICAgICAgICBjb25zdCB1aW50OEFycmF5ID0gbmV3IFVpbnQ4QXJyYXkoYUNvdW50ICogZWxlbWVudFNpemUpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGFDb3VudDsgaSsrKSB7XG4gICAgICAgICAgZm9yIChsZXQgaiA9IDA7IGogPCBlbGVtZW50U2l6ZTsgaisrKSB7XG4gICAgICAgICAgICB1aW50OEFycmF5W2kgKiBlbGVtZW50U2l6ZSArIGpdID1cbiAgICAgICAgICAgICAgYkRhdGFbaSAqIGJ5dGVTdHJpZGUgKyBhQnl0ZU9mZnNldCArIGpdO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBvdXREYXRhID0gbmV3IGRhdGFUeXBlKHVpbnQ4QXJyYXkuYnVmZmVyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IG9mZnNldCA9IGJEYXRhLmJ5dGVPZmZzZXQgKyBhQnl0ZU9mZnNldDtcbiAgICAgICAgY29uc3QgY291bnQgPSBhQ291bnQgKiBuQ29tcG9uZW50czsgLy8gYURhdGFFbGVtZW50U2l6ZSA9IDRcbiAgICAgICAgb3V0RGF0YSA9IG5ldyBkYXRhVHlwZShiRGF0YS5idWZmZXIsIG9mZnNldCwgY291bnQpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBhY2Nlc3NvciB3aXRoIG5vIGJ1ZmZlclZpZXcsIGZyb20gdGhlIERPQzpcbiAgICAgIC8vIC4uLiBXaGVuIChidWZmZXJWaWV3KSB1bmRlZmluZWQsIHRoZSBhY2Nlc3NvciBNVVNUIGJlIGluaXRpYWxpemVkIHdpdGggemVyb3M7XG4gICAgICAvLyBzcGFyc2UgcHJvcGVydHkgb3IgZXh0ZW5zaW9ucyBNQVkgb3ZlcnJpZGUgemVyb3Mgd2l0aCBhY3R1YWwgdmFsdWVzLlxuICAgICAgX2xvZ2dlclxuICAgICAgICAud2FybigncGFyc2VyLmFjY2Vzc29yJylcbiAgICAgICAgPy5vdXQoYHBhcnNlIGFjY2Vzc29ycyBjYXNlIDM6IGVtcHR5IGJ1ZmZlcmApO1xuICAgICAgb3V0RGF0YSA9IG5ldyBkYXRhVHlwZShhQ291bnQgKiBuQ29tcG9uZW50cyk7XG4gICAgfVxuXG4gICAgaWYgKHNwYXJzZSlcbiAgICAgIG91dERhdGEgPSBhd2FpdCB0aGlzLl9wYXJzZVNwYXJzZShcbiAgICAgICAgc3BhcnNlLFxuICAgICAgICBvdXREYXRhLFxuICAgICAgICBjb21wb25lbnRUeXBlLFxuICAgICAgICBpbkFzc2V0XG4gICAgICApO1xuXG4gICAgY29uc3Qgb3V0ID0gbmV3IEFjY2Vzc29yQXNzZXQob3V0RGF0YSk7XG4gICAgb3V0Lm5vcm1hbGl6ZWQgPSBub3JtYWxpemVkO1xuICAgIG91dC5taW4gPSBtaW47XG4gICAgb3V0Lm1heCA9IG1heDtcbiAgICByZXR1cm4gb3V0O1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBfcGFyc2VTcGFyc2UoXG4gICAgaW5TcGFyc2U6IElBY2Nlc3NvclNwYXJzZSxcbiAgICBpbkRhdGE6IElUeXBlZEFycmF5LFxuICAgIGluQmFzZUNvbXBvbmVudFR5cGU6IEVBY2Nlc3NvckNvbXBvbmVudFR5cGUsXG4gICAgaW5Bc3NldDogSUdMVEZBc3NldFxuICApIHtcbiAgICBjb25zdCB7XG4gICAgICBjb3VudCxcbiAgICAgIGluZGljZXM6IHtcbiAgICAgICAgYnVmZmVyVmlldzogaUJ1ZmZlclZpZXdJbmRleCxcbiAgICAgICAgY29tcG9uZW50VHlwZTogaUNvbXBvbmVudFR5cGUsXG4gICAgICAgIGJ5dGVPZmZzZXQ6IGlCeXRlT2Zmc2V0ID0gMCxcbiAgICAgIH0sXG4gICAgICB2YWx1ZXM6IHsgYnVmZmVyVmlldzogdkJ1ZmZlclZpZXdJbmRleCwgYnl0ZU9mZnNldDogdkJ5dGVPZmZzZXQgPSAwIH0sXG4gICAgfSA9IGluU3BhcnNlO1xuXG4gICAgY29uc3QgW3sgZGF0YTogaURhdGEgfSwgeyBkYXRhOiB2RGF0YSB9XSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGluQXNzZXQubG9hZEFzc2V0KCdidWZmZXJWaWV3cycsIGlCdWZmZXJWaWV3SW5kZXgpLFxuICAgICAgaW5Bc3NldC5sb2FkQXNzZXQoJ2J1ZmZlclZpZXdzJywgdkJ1ZmZlclZpZXdJbmRleCksXG4gICAgXSk7XG5cbiAgICBjb25zdCBpbmRpY2VzQXJyYXlUeXBlID0gR0xURi5nZXRDb21wb25lbnRUeXBlZEFycmF5KGlDb21wb25lbnRUeXBlKTtcbiAgICBjb25zdCByZXBsYWNlSW5kaWNlcyA9IG5ldyBpbmRpY2VzQXJyYXlUeXBlKFxuICAgICAgaURhdGEuYnVmZmVyLFxuICAgICAgaURhdGEuYnl0ZU9mZnNldCArIGlCeXRlT2Zmc2V0LFxuICAgICAgaURhdGEuYnl0ZUxlbmd0aCAvIGluZGljZXNBcnJheVR5cGUuQllURVNfUEVSX0VMRU1FTlRcbiAgICApO1xuXG4gICAgY29uc3QgdmFsdWVBcnJheVR5cGUgPSBHTFRGLmdldENvbXBvbmVudFR5cGVkQXJyYXkoaW5CYXNlQ29tcG9uZW50VHlwZSk7XG4gICAgY29uc3QgcmVwbGFjZVZhbHVlcyA9IG5ldyB2YWx1ZUFycmF5VHlwZShcbiAgICAgIHZEYXRhLmJ1ZmZlcixcbiAgICAgIHZEYXRhLmJ5dGVPZmZzZXQgKyB2Qnl0ZU9mZnNldCxcbiAgICAgIHZEYXRhLmJ5dGVMZW5ndGggLyB2YWx1ZUFycmF5VHlwZS5CWVRFU19QRVJfRUxFTUVOVFxuICAgICk7XG5cbiAgICBjb25zdCBuQ29tcG9uZW50cyA9IHJlcGxhY2VWYWx1ZXMubGVuZ3RoIC8gcmVwbGFjZUluZGljZXMubGVuZ3RoO1xuXG4gICAgY29uc3Qgb3V0ID0gaW5EYXRhLnNsaWNlKCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHJlcGxhY2VJbmRleCA9IHJlcGxhY2VJbmRpY2VzW2ldO1xuICAgICAgZm9yIChsZXQgaiA9IDA7IGogPCBuQ29tcG9uZW50czsgaisrKSB7XG4gICAgICAgIG91dFtyZXBsYWNlSW5kZXggKiBuQ29tcG9uZW50cyArIGpdID1cbiAgICAgICAgICByZXBsYWNlVmFsdWVzW2kgKiBuQ29tcG9uZW50cyArIGpdO1xuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBvdXQ7XG4gIH1cbn1cbiIsImltcG9ydCB7IGFzc2V0TWFuYWdlciwgQnVmZmVyQXNzZXQgfSBmcm9tICdjYyc7XG5cbmltcG9ydCB7IElCdWZmZXIsIElJbmRleGVkRWxlbWVudCB9IGZyb20gJ2xpYi1nbHRmJztcbmltcG9ydCB7IF9sb2dnZXIgfSBmcm9tICcuLi8uLi9taXNjL19sb2dnZXInO1xuXG5pbXBvcnQgeyBIZWxwZXIgfSBmcm9tICcuLi8uLi9taXNjL2hlbHBlcic7XG5pbXBvcnQgeyBEYXRhQ3JlYXRvciB9IGZyb20gJy4uLy4uL2NvcmUvZGF0YS1wYXJzZS9kYXRhLWNyZWF0b3InO1xuaW1wb3J0IHsgcmVnaXN0ZXJDcmVhdG9yIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL3BhcnNlci1tYW5hZ2VyJztcbmltcG9ydCB7IElHTFRGQXNzZXQgfSBmcm9tICcuLi8uLi9jb3JlL2dsdGYtYXNzZXQtaSc7XG5pbXBvcnQgeyBHTFRGQ29udGV4dEZDQyB9IGZyb20gJy4uLy4uL2NvcmUvZ2x0Zi1jb250ZXh0LWZjYyc7XG5cbkByZWdpc3RlckNyZWF0b3IoJ2J1ZmZlcnMnKVxuZXhwb3J0IGNsYXNzIEJ1ZmZlclBhcnNlciBleHRlbmRzIERhdGFDcmVhdG9yPCdidWZmZXJzJz4ge1xuICBwYXJzZShcbiAgICBpbkVsZW1lbnQ6IElJbmRleGVkRWxlbWVudDxJQnVmZmVyPixcbiAgICBpbkFzc2V0OiBJR0xURkFzc2V0LFxuICAgIGluQ3R4OiBHTFRGQ29udGV4dEZDQ1xuICApIHtcbiAgICByZXR1cm4gbmV3IFByb21pc2U8QnVmZmVyQXNzZXQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICAgIGNvbnN0IHtcbiAgICAgICAgdmFsdWU6IHsgdXJpIH0sXG4gICAgICAgIGluZGV4LFxuICAgICAgfSA9IGluRWxlbWVudDtcblxuICAgICAgaWYgKHVyaSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIGNvbnN0IGNhY2hlZEJ1ZmZlciA9IGluQ3R4LmdldENhY2hlKCdidWZmZXJzJywgaW5kZXgpO1xuICAgICAgICBpZiAoIWNhY2hlZEJ1ZmZlcilcbiAgICAgICAgICByZXR1cm4gcmVqZWN0KG5ldyBFcnJvcihgaW52YWxpZCBidWZmZXJzWyR7aW5kZXh9XTogbm8gdXJpLi4uYCkpO1xuXG4gICAgICAgIHJldHVybiBjYWNoZWRCdWZmZXIudGhlbigoYWIpID0+XG4gICAgICAgICAgdGhpcy5fYXNzZXRGcm9tQUIoYWIsIGluZGV4LCBpbkFzc2V0LCByZXNvbHZlLCByZWplY3QpXG4gICAgICAgICk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGRhdGFVcmxWYWx1ZSA9IEhlbHBlci5kYXRhVXJsVmFsdWUodXJpKTtcbiAgICAgIGlmIChkYXRhVXJsVmFsdWUpIHtcbiAgICAgICAgdmFyIGJpbmFyeVN0cmluZyA9IGF0b2IoZGF0YVVybFZhbHVlKTtcbiAgICAgICAgdmFyIGJ5dGVzID0gbmV3IFVpbnQ4QXJyYXkoYmluYXJ5U3RyaW5nLmxlbmd0aCk7XG4gICAgICAgIGZvciAodmFyIGkgPSAwOyBpIDwgYmluYXJ5U3RyaW5nLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgYnl0ZXNbaV0gPSBiaW5hcnlTdHJpbmcuY2hhckNvZGVBdChpKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gdGhpcy5fYXNzZXRGcm9tQUIoYnl0ZXMuYnVmZmVyLCBpbmRleCwgaW5Bc3NldCwgcmVzb2x2ZSwgcmVqZWN0KTtcbiAgICAgIH0gZWxzZVxuICAgICAgICByZXR1cm4gYXNzZXRNYW5hZ2VyLmxvYWRSZW1vdGU8QnVmZmVyQXNzZXQ+KFxuICAgICAgICAgIGluQ3R4LnJlc29sdmVTdWJVcmwodXJpKSxcbiAgICAgICAgICB7IGV4dDogJy5iaW4nIH0sXG4gICAgICAgICAgKGVyciwgZGF0YSk6IHZvaWQgPT4ge1xuICAgICAgICAgICAgaWYgKGVycikgcmV0dXJuIHJlamVjdChlcnIpO1xuICAgICAgICAgICAgcmV0dXJuIHJlc29sdmUoZGF0YSk7XG4gICAgICAgICAgfVxuICAgICAgICApO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBfYXNzZXRGcm9tQUIoXG4gICAgaW5BQjogQXJyYXlCdWZmZXIsXG4gICAgaW5JbmRleDogbnVtYmVyLFxuICAgIGluQXNzZXQ6IElHTFRGQXNzZXQsXG4gICAgaW5SZXNvbHZlOiAocmVzdWx0OiBCdWZmZXJBc3NldCkgPT4gdm9pZCxcbiAgICBpblJlamVjdDogKHJlYXNvbjogRXJyb3IpID0+IHZvaWRcbiAgKSB7XG4gICAgY29uc3QgeyB0YXJnZXRGaWVsZCB9ID0gdGhpcztcbiAgICBhc3NldE1hbmFnZXIuZmFjdG9yeS5jcmVhdGUoXG4gICAgICBpbkFzc2V0Lm1ha2VBc3NldElkKHRhcmdldEZpZWxkLCBpbkluZGV4KSxcbiAgICAgIGluQUIsXG4gICAgICAnLmJpbicsXG4gICAgICB7fSxcbiAgICAgIChlcnIsIGRhdGEpID0+IHtcbiAgICAgICAgaWYgKGVycikgcmV0dXJuIGluUmVqZWN0KGVycik7XG4gICAgICAgIHJldHVybiBpblJlc29sdmUoZGF0YSBhcyBCdWZmZXJBc3NldCk7XG4gICAgICB9XG4gICAgKTtcbiAgfVxufVxuIiwiaW1wb3J0IHsgSUluZGV4ZWRFbGVtZW50LCBJTWF0ZXJpYWwgfSBmcm9tICdsaWItZ2x0Zic7XG5pbXBvcnQgeyBDb2xvciwgTWF0ZXJpYWwsIFRleHR1cmUyRCwgVmVjMyB9IGZyb20gJ2NjJztcblxuaW1wb3J0IHsgSGVscGVyIH0gZnJvbSAnLi4vLi4vbWlzYy9oZWxwZXInO1xuaW1wb3J0IHsgX2xvZ2dlciB9IGZyb20gJy4uLy4uL21pc2MvX2xvZ2dlcic7XG5pbXBvcnQgeyBNYXRlcmlhbFV0aWxzIH0gZnJvbSAnLi4vLi4vbWlzYy9tYXRlcmlhbC11dGlscyc7XG5pbXBvcnQgeyBGYWN0b3J5UHJveHlDcmVhdG9yIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL2RhdGEtY3JlYXRvcic7XG5pbXBvcnQgeyByZWdpc3RlckNyZWF0b3IgfSBmcm9tICcuLi8uLi9jb3JlL2RhdGEtcGFyc2UvcGFyc2VyLW1hbmFnZXInO1xuaW1wb3J0IHsgSUdMVEZBc3NldCB9IGZyb20gJy4uLy4uL2NvcmUvZ2x0Zi1hc3NldC1pJztcblxuQHJlZ2lzdGVyQ3JlYXRvcignbWF0ZXJpYWxzJywgJ0tIUl9tYXRlcmlhbHNfdW5saXQnKVxuZXhwb3J0IGNsYXNzIEtIUk1hdGVyaWFsc1VubGl0IGV4dGVuZHMgRmFjdG9yeVByb3h5Q3JlYXRvcjwnbWF0ZXJpYWxzJz4ge1xuICBhc3luYyBwYXJzZShcbiAgICBpbkVsZW1lbnQ6IElJbmRleGVkRWxlbWVudDxJTWF0ZXJpYWw+LFxuICAgIGluQXNzZXQ6IElHTFRGQXNzZXRcbiAgKTogUHJvbWlzZTxNYXRlcmlhbD4ge1xuICAgIGNvbnN0IHtcbiAgICAgIG5hbWUsXG4gICAgICBwYnJNZXRhbGxpY1JvdWdobmVzczoge1xuICAgICAgICBiYXNlQ29sb3JGYWN0b3IgPSBbMSwgMSwgMSwgMV0sXG4gICAgICAgIGJhc2VDb2xvclRleHR1cmUsXG4gICAgICB9ID0ge30sXG4gICAgICBhbHBoYU1vZGUgPSAnT1BBUVVFJyxcbiAgICAgIGFscGhhQ3V0b2ZmID0gMC41LFxuICAgICAgZG91YmxlU2lkZWQsXG4gICAgfSA9IGluRWxlbWVudC52YWx1ZTtcblxuICAgIGNvbnN0IHByb3BlcnRpZXM6IE1hcDxzdHJpbmcsIG51bWJlciB8IFZlYzMgfCBDb2xvciB8IFRleHR1cmUyRD4gPVxuICAgICAgbmV3IE1hcCgpO1xuICAgIGNvbnN0IGRlZmluZXM6IFJlY29yZDxzdHJpbmcsIGJvb2xlYW4gfCBudW1iZXI+ID0ge307XG5cbiAgICBwcm9wZXJ0aWVzLnNldCgnbWFpbkNvbG9yJywgSGVscGVyLm40VG9Db2xvcihiYXNlQ29sb3JGYWN0b3IpKTtcblxuICAgIGlmIChiYXNlQ29sb3JUZXh0dXJlKSB7XG4gICAgICBjb25zdCB7IGluZGV4LCB0ZXhDb29yZCA9IDAgfSA9IGJhc2VDb2xvclRleHR1cmU7XG4gICAgICBpZiAodGV4Q29vcmQgIT09IDApXG4gICAgICAgIF9sb2dnZXJcbiAgICAgICAgICAud2FybignS0hSX21hdGVyaWFsc191bmxpdCcpXG4gICAgICAgICAgPy5vdXQoXG4gICAgICAgICAgICBgdW5saXQgbWF0ZXJpYWwgZG9lc24ndCBzdXBwb3J0IG5vbi16ZXJvIHRleENvb3JkOiAke3RleENvb3JkfWBcbiAgICAgICAgICApO1xuXG4gICAgICBhd2FpdCBpbkFzc2V0LmxvYWRBc3NldCgndGV4dHVyZXMnLCBpbmRleCkudGhlbigodGV4dHVyZSkgPT4ge1xuICAgICAgICBwcm9wZXJ0aWVzLnNldCgnbWFpblRleHR1cmUnLCB0ZXh0dXJlKTtcbiAgICAgICAgZGVmaW5lc1snVVNFX1RFWFRVUkUnXSA9IHRydWU7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBibGVuZFRhcmdldCA9IEhlbHBlci5hbHBoYU1vZGVUb0JsZW5kVGFyZ2V0KGFscGhhTW9kZSk7XG5cbiAgICBjb25zdCB7IHJhc3Rlcml6ZXJTdGF0ZSwgZGVwdGhTdGVuY2lsU3RhdGUgfSA9XG4gICAgICBNYXRlcmlhbFV0aWxzLmdlblJhc3Rlcml6ZXJBbmREZXB0aFN0ZW5jaWxTdGF0ZShcbiAgICAgICAgYWxwaGFNb2RlLFxuICAgICAgICBhbHBoYUN1dG9mZixcbiAgICAgICAgISFkb3VibGVTaWRlZCxcbiAgICAgICAgcHJvcGVydGllcyxcbiAgICAgICAgZGVmaW5lc1xuICAgICAgKTtcblxuICAgIGNvbnN0IG1hdGVyaWFsID0gbmV3IE1hdGVyaWFsKCk7XG4gICAgaWYgKG5hbWUpIG1hdGVyaWFsLm5hbWUgPSBuYW1lO1xuXG4gICAgbWF0ZXJpYWwuaW5pdGlhbGl6ZSh7XG4gICAgICBlZmZlY3ROYW1lOiAnYnVpbHRpbi11bmxpdCcsXG4gICAgICBzdGF0ZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGJsZW5kU3RhdGU6IHsgdGFyZ2V0czogW2JsZW5kVGFyZ2V0XSB9LFxuICAgICAgICAgIHJhc3Rlcml6ZXJTdGF0ZSxcbiAgICAgICAgICBkZXB0aFN0ZW5jaWxTdGF0ZSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICBkZWZpbmVzOiBbZGVmaW5lc10sXG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IFtrZXksIHZhbHVlXSBvZiBwcm9wZXJ0aWVzKSB7XG4gICAgICBtYXRlcmlhbC5zZXRQcm9wZXJ0eShrZXksIHZhbHVlKTtcbiAgICB9XG5cbiAgICByZXR1cm4gbWF0ZXJpYWw7XG4gIH1cbn1cbiIsImltcG9ydCB7IHJlZ2lzdGVyQ3JlYXRvciB9IGZyb20gJy4uLy4uL2NvcmUvZGF0YS1wYXJzZS9wYXJzZXItbWFuYWdlcic7XG5pbXBvcnQgeyBUZXh0dXJlUGFyc2VyIH0gZnJvbSAnLi4vcGFyc2Vycy9wYXJzZXIudGV4dHVyZSc7XG5cbmltcG9ydCB7IElUZXh0dXJlIH0gZnJvbSAnbGliLWdsdGYnO1xuXG5AcmVnaXN0ZXJDcmVhdG9yKCd0ZXh0dXJlcycsICdFWFRfdGV4dHVyZV93ZWJwJylcbmV4cG9ydCBjbGFzcyBFWFRUZXh0dXJlV2VicCBleHRlbmRzIFRleHR1cmVQYXJzZXIge1xuICBwcm90ZWN0ZWQgX3BhcnNlVGV4dHVyZVNvdXJjZShpbkVsZW1lbnQ6IElUZXh0dXJlKSB7XG4gICAgY29uc3QgeyBleHRlbnNpb25zIH0gPSBpbkVsZW1lbnQ7XG4gICAgY29uc3Qgd2ViUFNvdXJjZSA9IGV4dGVuc2lvbnM/LkVYVF90ZXh0dXJlX3dlYnA/LnNvdXJjZTtcbiAgICBpZiAod2ViUFNvdXJjZSAhPT0gdW5kZWZpbmVkKSByZXR1cm4gd2ViUFNvdXJjZTtcbiAgICByZXR1cm4gc3VwZXIuX3BhcnNlVGV4dHVyZVNvdXJjZShpbkVsZW1lbnQpO1xuICB9XG59XG4iLCJpbXBvcnQgeyBJSW5kZXhlZEVsZW1lbnQsIElNYXRlcmlhbCB9IGZyb20gJ2xpYi1nbHRmJztcbmltcG9ydCB7IE1hdGVyaWFsLCBWZWM0IH0gZnJvbSAnY2MnO1xuaW1wb3J0IHsgX2xvZ2dlciB9IGZyb20gJy4uLy4uL21pc2MvX2xvZ2dlcic7XG5pbXBvcnQge1xuICBFUG9zdEV4dGVuc2lvblN0cmF0ZWd5LFxuICBQb3N0RXh0ZW5zaW9uLFxufSBmcm9tICcuLi8uLi9jb3JlL2RhdGEtcGFyc2UvcG9zdC1leHRlbnNpb24nO1xuaW1wb3J0IHsgcmVnaXN0ZXJQb3N0RXh0ZW5zaW9uIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL3BhcnNlci1tYW5hZ2VyJztcblxudHlwZSBJS0hSVGV4dHVyZVRyYW5zZm9ybSA9IHtcbiAgLyoqXG4gICAqIFRoZSBvZmZzZXQgb2YgdGhlIFVWIGNvb3JkaW5hdGUgb3JpZ2luIGFzIGEgZmFjdG9yIG9mIHRoZSB0ZXh0dXJlIGRpbWVuc2lvbnMuXG4gICAqIERlZmF1bHQ6IFswLjAsIDAuMF1cbiAgICovXG4gIG9mZnNldD86IFtudW1iZXIsIG51bWJlcl07XG5cbiAgLyoqXG4gICAqIFJvdGF0ZSB0aGUgVVZzIGJ5IHRoaXMgbWFueSByYWRpYW5zIGNvdW50ZXItY2xvY2t3aXNlIGFyb3VuZCB0aGUgb3JpZ2luLlxuICAgKiBUaGlzIGlzIGVxdWl2YWxlbnQgdG8gYSBzaW1pbGFyIHJvdGF0aW9uIG9mIHRoZSBpbWFnZSBjbG9ja3dpc2UuXG4gICAqIERlZmF1bHQ6IDBcbiAgICovXG4gIHJvdGF0aW9uPzogbnVtYmVyO1xuXG4gIC8qKlxuICAgKiBUaGUgc2NhbGUgZmFjdG9yIGFwcGxpZWQgdG8gdGhlIGNvbXBvbmVudHMgb2YgdGhlIFVWIGNvb3JkaW5hdGVzLlxuICAgKiBEZWZhdWx0OiBbMS4wLCAxLjBdXG4gICAqL1xuICBzY2FsZT86IFtudW1iZXIsIG51bWJlcl07XG5cbiAgLyoqXG4gICAqIE92ZXJyaWRlcyB0aGUgdGV4dHVyZUluZm8gdGV4Q29vcmQgdmFsdWUgaWYgc3VwcGxpZWQsIGFuZCBpZiB0aGlzIGV4dGVuc2lvbiBpcyBzdXBwb3J0ZWQuXG4gICAqL1xuICB0ZXhDb29yZD86IG51bWJlcjtcbn07XG5cbmNvbnN0IF9kZWZhdWx0U2NhbGU6IFtudW1iZXIsIG51bWJlcl0gPSBbMSwgMV07XG5jb25zdCBfZGVmYXVsdE9mZnNldDogW251bWJlciwgbnVtYmVyXSA9IFswLCAwXTtcblxuLyoqXG4gKiBOT1RJQ0U6XG4gKiDnlLHkuo7lvZPliY0gJ2J1aWx0aW4tc3RhbmRhcmQnIOe8uuWwkeW/heimgeeahCB1bmlmb3Jtcywg5pqC5bCGIEtIUl90ZXh0dXJlX3RyYW5zZm9ybSDmmKDlsITliLBcbiAqIG1hdGVyaWFsLnRpbGluZ09mZnNldCwg5bm25LiUOlxuICogMS4g5b+955Wl5LqGIGAudGV4Q29vcmRgIOWSjCAgYC5yb3RhdGlvbmAuXG4gKiAyLiDlvZPmnInlpJrlvKDotLTlm77ml7YsIOWwhuaMieWmguS4i+S8mOWFiOe6pywg5Lul5YW25Lit5LiA5byg55qE5pWw5o2u5Li65YeGLlxuICogICAgMS4gcGJyTWV0YWxsaWNSb3VnaG5lc3M/LmJhc2VDb2xvclRleHR1cmUsXG4gKiAgICAyLiBlbWlzc2l2ZVRleHR1cmUsXG4gKiAgICAzLiBub3JtYWxUZXh0dXJlLFxuICogICAgNC4gcGJyTWV0YWxsaWNSb3VnaG5lc3M/Lm1ldGFsbGljUm91Z2huZXNzVGV4dHVyZSxcbiAqICAgIDUuIG9jY2x1c2lvblRleHR1cmUsXG4gKi9cbkByZWdpc3RlclBvc3RFeHRlbnNpb24oXG4gICdtYXRlcmlhbHMnLFxuICAnS0hSX3RleHR1cmVfdHJhbnNmb3JtJyxcbiAgRVBvc3RFeHRlbnNpb25TdHJhdGVneS5NYXRjaFNvdXJjZVR5cGVcbilcbmV4cG9ydCBjbGFzcyBLSFJUZXh0dXJlVHJhbnNmb3JtIGV4dGVuZHMgUG9zdEV4dGVuc2lvbjwnbWF0ZXJpYWxzJz4ge1xuICBwYXJzZShpbkVsZW1lbnQ6IElJbmRleGVkRWxlbWVudDxJTWF0ZXJpYWw+LCBvdXQ6IE1hdGVyaWFsKTogdm9pZCB7XG4gICAgY29uc3QgdGV4VHJhbnNmb3JtID0gdGhpcy5fZmluZFRleHR1cmVUcmFuc2Zvcm0oaW5FbGVtZW50LnZhbHVlKTtcbiAgICBpZiAoIXRleFRyYW5zZm9ybSkgcmV0dXJuO1xuICAgIGNvbnN0IHtcbiAgICAgIG9mZnNldCA9IF9kZWZhdWx0T2Zmc2V0LFxuICAgICAgcm90YXRpb24sXG4gICAgICBzY2FsZSA9IF9kZWZhdWx0U2NhbGUsXG4gICAgICB0ZXhDb29yZCxcbiAgICB9ID0gdGV4VHJhbnNmb3JtO1xuXG4gICAgaWYgKHJvdGF0aW9uICE9PSB1bmRlZmluZWQpXG4gICAgICB0aGlzLl9sb2dVbnN1cHBvcnRlZFByb3BlcnR5KCdyb3RhdGlvbicsIGluRWxlbWVudC5pbmRleCk7XG4gICAgaWYgKHRleENvb3JkICE9PSB1bmRlZmluZWQpXG4gICAgICB0aGlzLl9sb2dVbnN1cHBvcnRlZFByb3BlcnR5KCd0ZXhDb29yZCcsIGluRWxlbWVudC5pbmRleCk7XG5cbiAgICBjb25zdCB0aWxpbmdPZmZzZXQgPSBuZXcgVmVjNChzY2FsZVswXSwgc2NhbGVbMV0sIG9mZnNldFswXSwgb2Zmc2V0WzFdKTtcbiAgICBvdXQuc2V0UHJvcGVydHkoJ3RpbGluZ09mZnNldCcsIHRpbGluZ09mZnNldCk7XG4gIH1cblxuICBwcml2YXRlIF9maW5kVGV4dHVyZVRyYW5zZm9ybShpbkVsZW1lbnQ6IElNYXRlcmlhbCkge1xuICAgIGNvbnN0IHRleEluZm9zID0gW1xuICAgICAgaW5FbGVtZW50LnBick1ldGFsbGljUm91Z2huZXNzPy5iYXNlQ29sb3JUZXh0dXJlLFxuICAgICAgaW5FbGVtZW50LmVtaXNzaXZlVGV4dHVyZSxcbiAgICAgIGluRWxlbWVudC5ub3JtYWxUZXh0dXJlLFxuICAgICAgaW5FbGVtZW50LnBick1ldGFsbGljUm91Z2huZXNzPy5tZXRhbGxpY1JvdWdobmVzc1RleHR1cmUsXG4gICAgICBpbkVsZW1lbnQub2NjbHVzaW9uVGV4dHVyZSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgaW5mbyBvZiB0ZXhJbmZvcykge1xuICAgICAgaWYgKGluZm8gPT09IHVuZGVmaW5lZCkgY29udGludWU7XG4gICAgICByZXR1cm4gKGluZm8uZXh0ZW5zaW9ucz8uS0hSX3RleHR1cmVfdHJhbnNmb3JtIHx8XG4gICAgICAgIHt9KSBhcyBJS0hSVGV4dHVyZVRyYW5zZm9ybTtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIF9sb2dVbnN1cHBvcnRlZFByb3BlcnR5KGluUHJvcE5hbWU6IHN0cmluZywgaW5JbmRleDogbnVtYmVyKSB7XG4gICAgcmV0dXJuIF9sb2dnZXJcbiAgICAgIC53YXJuKCdLSFJfdGV4dHVyZV90cmFuc2Zvcm0nKVxuICAgICAgPy5vdXQoXG4gICAgICAgIGBpZ25vcmVkIHByb3BlcnR5IFwiJHtpblByb3BOYW1lfVwiIGluIFwiJHt0aGlzLnRhcmdldEZpZWxkfVske2luSW5kZXh9XVwiIGFzIG5vdCBzdXBwb3J0ZWQgZm9yIG5vd2BcbiAgICAgICk7XG4gIH1cbn1cbiIsImltcG9ydCB7IElJbmRleGVkRWxlbWVudCwgSU1hdGVyaWFsIH0gZnJvbSAnbGliLWdsdGYnO1xuaW1wb3J0IHsgTWF0ZXJpYWwsIFZlYzMgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBQb3N0RXh0ZW5zaW9uIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL3Bvc3QtZXh0ZW5zaW9uJztcbmltcG9ydCB7IHJlZ2lzdGVyUG9zdEV4dGVuc2lvbiB9IGZyb20gJy4uLy4uL2NvcmUvZGF0YS1wYXJzZS9wYXJzZXItbWFuYWdlcic7XG5cbi8vIHR5cGUgSUtIUl9tYXRlcmlhbHNfZW1pc3NpdmVfc3RyZW5ndGggPSB7XG4vLyAgIC8qKlxuLy8gICAgKiBUaGUgc3RyZW5ndGggYWRqdXN0bWVudCB0byBiZSBtdWx0aXBsaWVkIHdpdGggdGhlIG1hdGVyaWFsJ3MgZW1pc3NpdmUgdmFsdWUuXG4vLyAgICAqIERlZmF1bHQ6IDEuMFxuLy8gICAgKi9cbi8vICAgZW1pc3NpdmVTdHJlbmd0aD86IG51bWJlcjtcbi8vIH07XG5cbkByZWdpc3RlclBvc3RFeHRlbnNpb24oJ21hdGVyaWFscycsICdLSFJfbWF0ZXJpYWxzX2VtaXNzaXZlX3N0cmVuZ3RoJylcbmV4cG9ydCBjbGFzcyBLSFJNYXRlcmlhbHNFbWlzc2l2ZVN0cmVuZ3RoIGV4dGVuZHMgUG9zdEV4dGVuc2lvbjwnbWF0ZXJpYWxzJz4ge1xuICBwYXJzZShlbGVtZW50OiBJSW5kZXhlZEVsZW1lbnQ8SU1hdGVyaWFsPiwgb3V0OiBNYXRlcmlhbCk6IHZvaWQge1xuICAgIGNvbnN0IHsgZXh0ZW5zaW9ucyB9ID0gZWxlbWVudC52YWx1ZTtcbiAgICBjb25zdCBzdHJlbmd0aCA9XG4gICAgICBleHRlbnNpb25zPy5LSFJfbWF0ZXJpYWxzX2VtaXNzaXZlX3N0cmVuZ3RoPy5lbWlzc2l2ZVN0cmVuZ3RoO1xuICAgIGlmIChzdHJlbmd0aCA9PT0gdW5kZWZpbmVkKSByZXR1cm47XG4gICAgb3V0LnNldFByb3BlcnR5KCdlbWlzc2l2ZVNjYWxlJywgbmV3IFZlYzMoc3RyZW5ndGgsIHN0cmVuZ3RoLCBzdHJlbmd0aCkpO1xuICB9XG59XG4iLCJpbXBvcnQgeyBJSW5kZXhlZEVsZW1lbnQsIElOb2RlIH0gZnJvbSAnbGliLWdsdGYnO1xuaW1wb3J0IHtcbiAgRGlyZWN0aW9uYWxMaWdodCxcbiAgTGlnaHQsXG4gIE5vZGUsXG4gIFBvaW50TGlnaHQsXG4gIHJlbmRlcmVyLFxuICBTcG90TGlnaHQsXG59IGZyb20gJ2NjJztcbmltcG9ydCB7IFBvc3RFeHRlbnNpb24gfSBmcm9tICcuLi8uLi9jb3JlL2RhdGEtcGFyc2UvcG9zdC1leHRlbnNpb24nO1xuaW1wb3J0IHsgcmVnaXN0ZXJQb3N0RXh0ZW5zaW9uIH0gZnJvbSAnLi4vLi4vY29yZS9kYXRhLXBhcnNlL3BhcnNlci1tYW5hZ2VyJztcbmltcG9ydCB7IEhlbHBlciB9IGZyb20gJy4uLy4uL21pc2MvaGVscGVyJztcbmltcG9ydCB7IF9sb2dnZXIgfSBmcm9tICcuLi8uLi9taXNjL19sb2dnZXInO1xuaW1wb3J0IHsgR0xURkNvbnRleHRGQ0MgfSBmcm9tICcuLi8uLi9jb3JlL2dsdGYtY29udGV4dC1mY2MnO1xuXG50eXBlIElLSFJMaWdodHNQdW5jdHVhbCA9IHtcbiAgbGlnaHRzPzogSUtIUkxpZ2h0c1B1bmN0dWFsTGlnaHRbXTtcbn07XG5cbnR5cGUgSUtIUkxpZ2h0c1B1bmN0dWFsTGlnaHQgPSB7XG4gIC8qKiBOYW1lIG9mIHRoZSBsaWdodC4gKi9cbiAgbmFtZT86IHN0cmluZztcblxuICAvKiogUkdCIHZhbHVlIGZvciBsaWdodCdzIGNvbG9yIGluIGxpbmVhciBzcGFjZS4gRGVmYXVsdDogWzEuMCwgMS4wLCAxLjBdICovXG4gIGNvbG9yPzogW251bWJlciwgbnVtYmVyLCBudW1iZXJdO1xuXG4gIC8qKlxuICAgKiBCcmlnaHRuZXNzIG9mIGxpZ2h0IGluLiBUaGUgdW5pdHMgdGhhdCB0aGlzIGlzIGRlZmluZWQgaW4gZGVwZW5kIG9uIHRoZSB0eXBlIG9mIGxpZ2h0LlxuICAgKiBwb2ludCBhbmQgc3BvdCBsaWdodHMgdXNlIGx1bWlub3VzIGludGVuc2l0eSBpbiBjYW5kZWxhIChsbS9zcikgd2hpbGUgZGlyZWN0aW9uYWwgbGlnaHRzXG4gICAqIHVzZSBpbGx1bWluYW5jZSBpbiBsdXggKGxtL20yKS5cbiAgICogRGVmYXVsdDogMS4wXG4gICAqL1xuICBpbnRlbnNpdHk/OiBudW1iZXI7XG5cbiAgLyoqIERlY2xhcmVzIHRoZSB0eXBlIG9mIHRoZSBsaWdodC4gUkVRVUlSRUQuICBgJ2RpcmVjdGlvbmFsJyB8ICdwb2ludCcgfCAnc3BvdCdgICovXG4gIHR5cGU6IHN0cmluZztcblxuICAvKipcbiAgICogSGludCBkZWZpbmluZyBhIGRpc3RhbmNlIGN1dG9mZiBhdCB3aGljaCB0aGUgbGlnaHQncyBpbnRlbnNpdHkgbWF5IGJlIGNvbnNpZGVyZWQgdG8gaGF2ZVxuICAgKiByZWFjaGVkIHplcm8uIFN1cHBvcnRlZCBvbmx5IGZvciBwb2ludCBhbmQgc3BvdCBsaWdodHMuIE11c3QgYmUgPiAwLiBXaGVuIHVuZGVmaW5lZCxcbiAgICogcmFuZ2UgaXMgYXNzdW1lZCB0byBiZSBpbmZpbml0ZS5cbiAgICovXG4gIHJhbmdlPzogbnVtYmVyO1xuXG4gIC8qKlxuICAgKiBXaGVuIGEgbGlnaHQncyB0eXBlIGlzIHNwb3QsIHRoZSBzcG90IHByb3BlcnR5IG9uIHRoZSBsaWdodCBpcyBSRVFVSVJFRC5cbiAgICovXG4gIHNwb3Q/OiB7XG4gICAgLyoqXG4gICAgICogQW5nbGUsIGluIHJhZGlhbnMsIGZyb20gY2VudHJlIG9mIHNwb3RsaWdodCB3aGVyZSBmYWxsb2ZmIGJlZ2lucy5cbiAgICAgKiBNdXN0IGJlIGdyZWF0ZXIgdGhhbiBvciBlcXVhbCB0byAwIGFuZCBsZXNzIHRoYW4gb3V0ZXJDb25lQW5nbGUuXG4gICAgICogRGVmYXVsdDogMFxuICAgICAqL1xuICAgIGlubmVyQ29uZUFuZ2xlPzogbnVtYmVyO1xuXG4gICAgLyoqXG4gICAgICogQW5nbGUsIGluIHJhZGlhbnMsIGZyb20gY2VudHJlIG9mIHNwb3RsaWdodCB3aGVyZSBmYWxsb2ZmIGVuZHMuXG4gICAgICogTXVzdCBiZSBncmVhdGVyIHRoYW4gaW5uZXJDb25lQW5nbGUgYW5kIGxlc3MgdGhhbiBvciBlcXVhbCB0byBQSSAvIDIuMC5cbiAgICAgKiBEZWZhdWx0OiBQSSAvIDQuMFxuICAgICAqL1xuICAgIG91dGVyQ29uZUFuZ2xlPzogbnVtYmVyO1xuICB9O1xufTtcblxuQHJlZ2lzdGVyUG9zdEV4dGVuc2lvbignbm9kZXMnLCAnS0hSX2xpZ2h0c19wdW5jdHVhbCcpXG5leHBvcnQgY2xhc3MgS0hSTGlnaHRzUHVuY3R1YWwgZXh0ZW5kcyBQb3N0RXh0ZW5zaW9uPCdub2Rlcyc+IHtcbiAgcGFyc2UoXG4gICAgaW5FbGVtZW50OiBJSW5kZXhlZEVsZW1lbnQ8SU5vZGU+LFxuICAgIG91dDogTm9kZSxcbiAgICBpbkN0eDogR0xURkNvbnRleHRGQ0NcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBleHRlbnNpb25zIH0gPSBpbkVsZW1lbnQudmFsdWU7XG4gICAgY29uc3QgbGlnaHRJbmRleCA9IGV4dGVuc2lvbnM/LktIUl9saWdodHNfcHVuY3R1YWw/LmxpZ2h0O1xuICAgIGlmIChsaWdodEluZGV4ID09PSB1bmRlZmluZWQpIHJldHVybjtcbiAgICBjb25zdCBsaWdodCA9IHRoaXMuX2dldExpZ2h0KGluQ3R4LCBsaWdodEluZGV4KTtcbiAgICBpZiAoIWxpZ2h0KSByZXR1cm47XG5cbiAgICBjb25zdCB7XG4gICAgICB0eXBlLFxuICAgICAgbmFtZSxcbiAgICAgIGNvbG9yID0gWzEsIDEsIDFdLFxuICAgICAgaW50ZW5zaXR5ID0gMSxcbiAgICAgIHJhbmdlID0gTnVtYmVyLlBPU0lUSVZFX0lORklOSVRZLFxuICAgICAgc3BvdCxcbiAgICB9ID0gbGlnaHQ7XG4gICAgbGV0IGxpZ2h0Q29tOiBMaWdodCB8IHVuZGVmaW5lZCA9IHVuZGVmaW5lZDtcblxuICAgIHN3aXRjaCAodHlwZSkge1xuICAgICAgY2FzZSAnZGlyZWN0aW9uYWwnOlxuICAgICAgICB7XG4gICAgICAgICAgY29uc3QgZExpZ2h0ID0gb3V0LmFkZENvbXBvbmVudChEaXJlY3Rpb25hbExpZ2h0KTtcbiAgICAgICAgICBjb25zdCBtdWwgPSBIZWxwZXIuaXNIRFIoKSA/IHJlbmRlcmVyLnNjZW5lLkFtYmllbnQuU1VOX0lMTFVNIDogMTtcbiAgICAgICAgICBkTGlnaHQuaWxsdW1pbmFuY2UgPSBpbnRlbnNpdHkgKiBtdWw7IC8vID8/P1xuICAgICAgICAgIC8vIGRMaWdodC5pbGx1bWluYW5jZSA9IGludGVuc2l0eSAqIE1hdGguUEk7XG4gICAgICAgICAgbGlnaHRDb20gPSBkTGlnaHQ7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG5cbiAgICAgIGNhc2UgJ3BvaW50JzpcbiAgICAgICAge1xuICAgICAgICAgIC8vIGZvciBwb2ludCBhbmQgc3BvdCwgdGhlIGludGVuc2l0eSBpcyBpbiBjYW5kZWxhLi4uXG4gICAgICAgICAgY29uc3QgcExpZ2h0ID0gb3V0LmFkZENvbXBvbmVudChQb2ludExpZ2h0KTtcbiAgICAgICAgICBwTGlnaHQudGVybSA9IExpZ2h0LlBob3RvbWV0cmljVGVybS5MVU1JTkFOQ0U7XG4gICAgICAgICAgcExpZ2h0Lmx1bWluYW5jZSA9IGludGVuc2l0eTtcbiAgICAgICAgICBwTGlnaHQucmFuZ2UgPSByYW5nZTtcbiAgICAgICAgICBsaWdodENvbSA9IHBMaWdodDtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcblxuICAgICAgY2FzZSAnc3BvdCc6XG4gICAgICAgIGNvbnN0IHsgaW5uZXJDb25lQW5nbGUgPSAwLCBvdXRlckNvbmVBbmdsZSA9IE1hdGguUEkgLyA0LjAgfSA9XG4gICAgICAgICAgc3BvdCB8fCB7fTtcbiAgICAgICAgY29uc3Qgc0xpZ2h0ID0gb3V0LmFkZENvbXBvbmVudChTcG90TGlnaHQpO1xuICAgICAgICBzTGlnaHQudGVybSA9IExpZ2h0LlBob3RvbWV0cmljVGVybS5MVU1JTkFOQ0U7XG4gICAgICAgIHNMaWdodC5sdW1pbmFuY2UgPSBpbnRlbnNpdHk7XG4gICAgICAgIHNMaWdodC5zcG90QW5nbGUgPSAob3V0ZXJDb25lQW5nbGUgLyBNYXRoLlBJKSAqIDE4MCAqIDI7XG4gICAgICAgIHNMaWdodC5yYW5nZSA9IHJhbmdlO1xuICAgICAgICBsaWdodENvbSA9IHNMaWdodDtcbiAgICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgaWYgKCFsaWdodENvbSkge1xuICAgICAgX2xvZ2dlci5lcnJvcigpPy5vdXQoYGlnbm9yZWQgaW52YWxpZCBsaWdodCB0eXBlIFwiJHt0eXBlfVwiYCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChuYW1lKSBsaWdodENvbS5uYW1lO1xuICAgIGxpZ2h0Q29tLmNvbG9yID0gSGVscGVyLm40VG9Db2xvcihjb2xvcik7XG4gIH1cblxuICBwcml2YXRlIF9nZXRMaWdodChpbkN0eDogR0xURkNvbnRleHRGQ0MsIGluSW5kZXg6IG51bWJlcikge1xuICAgIGNvbnN0IGRhdGEgPSBpbkN0eC5kb2MuZXh0ZW5zaW9ucz8uS0hSX2xpZ2h0c19wdW5jdHVhbD8ubGlnaHRzPy5baW5JbmRleF07XG4gICAgaWYgKCFkYXRhKSByZXR1cm4gdW5kZWZpbmVkO1xuICAgIHJldHVybiBkYXRhIGFzIElLSFJMaWdodHNQdW5jdHVhbExpZ2h0O1xuICB9XG59XG4iLCJpbXBvcnQgeyBfbG9nZ2VyIH0gZnJvbSAnLi9taXNjL19sb2dnZXInO1xuXG4vKiogaW50ZXJuYWwgZXJyb3IgY29kZSAqL1xuZW51bSBFRXJyQ29kZSB7XG4gIC8qKiB0YXJnZXQgZWxlbWVudCBub3QgZm91bmQgaW4gZ2x0ZiAqL1xuICBUYXJnZXROb3RGb3VuZCA9IDEsXG5cbiAgLyoqIGNhbGxpbmcgYXBpIG9uIGEgZGVzdHJveWVkIGFzc2V0ICovXG4gIENhbGxpbmdEZXN0cm95ZWQgPSAyLFxuXG4gIC8qKiBhbnkgaW50ZXJuYWwgcHJvbWlzZSByZXNvbHZpbmcgb24gdGhlIG93bmVyIGFzc2V0IGRlc3Ryb3llZCAqL1xuICBPd25lck91dGRhdGVkID0gMyxcbn1cblxuZXhwb3J0IGNsYXNzIFN5c0VyciB7XG4gIHN0YXRpYyBzeXNFcnJUb051bGw8VD4oaW5Qcm9taXNlOiBQcm9taXNlPFQ+KSB7XG4gICAgcmV0dXJuIGluUHJvbWlzZS5jYXRjaCgoZXJyKSA9PiB7XG4gICAgICBjb25zdCBzeXNFcnIgPSB0aGlzLl90b1N5c0VycihlcnIpO1xuICAgICAgaWYgKCFzeXNFcnIpIHRocm93IGVycjtcbiAgICAgIF9sb2dnZXIud2FybigpPy5vdXQoYGNvZGU6ICR7c3lzRXJyLl9jb2RlfSwgJHtzeXNFcnIubWVzc2FnZX1gKTtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGF0aWMgX3RvU3lzRXJyKGluRXJyOiBSZWFkb25seTxFcnJvcj4pIHtcbiAgICBpZiAoaW5FcnIgJiYgKGluRXJyIGFzIGFueSkuX2NvZGUpXG4gICAgICByZXR1cm4gaW5FcnIgYXMgRXJyb3IgJiB7IF9jb2RlOiBFRXJyQ29kZSB9O1xuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgc3RhdGljIHRhcmdldE5vdEZvdW5kKGluTXNnPzogc3RyaW5nKSB7XG4gICAgcmV0dXJuIHRoaXMuX21ha2VTeXNFcnIoRUVyckNvZGUuVGFyZ2V0Tm90Rm91bmQsIGluTXNnKTtcbiAgfVxuXG4gIHN0YXRpYyBjYWxsaW5nRGVzdHJveShpbk1zZz86IHN0cmluZykge1xuICAgIHJldHVybiB0aGlzLl9tYWtlU3lzRXJyKEVFcnJDb2RlLkNhbGxpbmdEZXN0cm95ZWQsIGluTXNnKTtcbiAgfVxuXG4gIHN0YXRpYyBvd25lck91dGRhdGVkKGluTXNnPzogc3RyaW5nKSB7XG4gICAgcmV0dXJuIHRoaXMuX21ha2VTeXNFcnIoRUVyckNvZGUuT3duZXJPdXRkYXRlZCwgaW5Nc2cpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGF0aWMgX21ha2VTeXNFcnIoaW5Db2RlOiBFRXJyQ29kZSwgaW5Nc2c/OiBzdHJpbmcpIHtcbiAgICBjb25zdCBlcnIgPSBuZXcgRXJyb3IoaW5Nc2cpO1xuICAgIGNvbnN0IGVyckFueSA9IGVyciBhcyBhbnk7XG4gICAgZXJyQW55Ll9jb2RlID0gaW5Db2RlO1xuICAgIHJldHVybiBlcnI7XG4gIH1cbn1cbiIsImltcG9ydCB7IEFzc2V0LCBhc3NldE1hbmFnZXIgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBfbG9nZ2VyIH0gZnJvbSAnLi9fbG9nZ2VyJztcblxuZXhwb3J0IGNsYXNzIERlZmVycmVkUmVsZWFzZSB7XG4gIHByaXZhdGUgc3RhdGljIF9wZW5kaW5nQ2hlY2tzOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQoKTtcblxuICBwcml2YXRlIHN0YXRpYyBfc2NoZWR1bGVkOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG5cbiAgLyoqIOaxh+aKpei1hOa6kOWbnuaUtiAo5pys5bin5pyA5ZCO5qOA5p+l5YW26K6h5pWwLCDoi6UgYDw9IDBgIOWImSBgdHJ5UmVsZWFzZSgsIGZhbHNlKTtgICovXG4gIHN0YXRpYyBhZGQoaW5Bc3NldE9yVVVJRDogQXNzZXQgfCBzdHJpbmcgfCBTZXQ8c3RyaW5nPiB8IEFycmF5PHN0cmluZz4pIHtcbiAgICBjb25zdCB7IF9wZW5kaW5nQ2hlY2tzIH0gPSB0aGlzO1xuICAgIGlmIChpbkFzc2V0T3JVVUlEIGluc3RhbmNlb2YgQXNzZXQpIHtcbiAgICAgIF9wZW5kaW5nQ2hlY2tzLmFkZChpbkFzc2V0T3JVVUlELnV1aWQpO1xuICAgIH0gZWxzZSBpZiAodHlwZW9mIGluQXNzZXRPclVVSUQgPT09ICdzdHJpbmcnKVxuICAgICAgX3BlbmRpbmdDaGVja3MuYWRkKGluQXNzZXRPclVVSUQpO1xuICAgIGVsc2Uge1xuICAgICAgZm9yIChjb25zdCBpZCBvZiBpbkFzc2V0T3JVVUlEKSB7XG4gICAgICAgIF9wZW5kaW5nQ2hlY2tzLmFkZChpZCk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICh0aGlzLl9zY2hlZHVsZWQgIT09IG51bGwpIHJldHVybjtcbiAgICB0aGlzLl9zY2hlZHVsZWQgPSBQcm9taXNlLnJlc29sdmUoKS50aGVuKCgpID0+IHtcbiAgICAgIHRoaXMuX3NjaGVkdWxlZCA9IG51bGw7XG4gICAgICB0aGlzLl9mbHVzaFBlbmRpbmcoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhdGljIF9mbHVzaFBlbmRpbmcoKSB7XG4gICAgY29uc3QgeyBfcGVuZGluZ0NoZWNrcyB9ID0gdGhpcztcbiAgICBjb25zdCBjb3B5ID0gQXJyYXkuZnJvbShfcGVuZGluZ0NoZWNrcyk7XG4gICAgX3BlbmRpbmdDaGVja3MuY2xlYXIoKTtcbiAgICBjb25zdCB7IGFzc2V0cyB9ID0gYXNzZXRNYW5hZ2VyO1xuICAgIGxldCBuVHJ5UmVsZWFzZWQgPSAwO1xuICAgIGZvciAoY29uc3QgaWQgb2YgY29weSkge1xuICAgICAgY29uc3QgYXNzZXQgPSBhc3NldHMuZ2V0KGlkKTtcbiAgICAgIGlmICghYXNzZXQgfHwgYXNzZXQucmVmQ291bnQgPiAwKSBjb250aW51ZTtcbiAgICAgIC8vIOi/memHjOetieWQjOS6jiBhc3NldE1hbmFnZXIuX3JlbGVhc2VNYW5hZ2VyLnRyeVJlbGVhc2UodGhpcyk7XG4gICAgICAvLyAoIOWboOS4uui/meS4ql9yZWxlYXNlTWFuYWdlciDmi7/kuI3liLAgLSAtISApXG4gICAgICBhc3NldC5kZWNSZWYodHJ1ZSk7XG4gICAgICBuVHJ5UmVsZWFzZWQrKztcbiAgICB9XG4gICAgLy8gX2xvZ2dlci5sb2coJ2RlZi1yZWxlYXNlJyk/Lm91dChgcGVuZGluZyBmbHVzaGVkICgke25UcnlSZWxlYXNlZH0pYCk7XG4gIH1cbn1cbiIsImltcG9ydCB7IEFzc2V0LCBhc3NldE1hbmFnZXIgfSBmcm9tICdjYyc7XG5pbXBvcnQgeyBEZWZlcnJlZFJlbGVhc2UgfSBmcm9tICcuLi9taXNjL2RlZmVycmVkLXJlbGVhc2UnO1xuaW1wb3J0IHsgX2xvZ2dlciB9IGZyb20gJy4uL21pc2MvX2xvZ2dlcic7XG5pbXBvcnQgeyBHTFRGQ29udGV4dEZDQyB9IGZyb20gJy4vZ2x0Zi1jb250ZXh0LWZjYyc7XG5cbmV4cG9ydCBjbGFzcyBHTFRGQXNzZXRCYXNlIGV4dGVuZHMgQXNzZXQge1xuICAvKipcbiAgICogVGhlIGludGVybmFsIGdsdGYgY29udGV4dFxuICAgKi9cbiAgcHVibGljIHJlYWRvbmx5IGN0eDogR0xURkNvbnRleHRGQ0M7XG5cbiAgcHJpdmF0ZSBfcmVmZWRTdWJBc3NldFVVSURzOiBTZXQ8c3RyaW5nPiB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGluQ3R4OiBHTFRGQ29udGV4dEZDQykge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5jdHggPSBpbkN0eDtcbiAgICB0aGlzLl9yZWZlZFN1YkFzc2V0VVVJRHMgPSBuZXcgU2V0KCk7XG4gIH1cblxuICBwdWJsaWMgZGVzdHJveSgpIHtcbiAgICAvLyBfbG9nZ2VyLmVycm9yKCdnbHRmLWFzc2V0Jyk/Lm91dChgRE8gREVTVFJPWTogJHt0aGlzLnV1aWR9YCk7XG4gICAgY29uc3QgeyBfcmVmZWRTdWJBc3NldFVVSURzIH0gPSB0aGlzO1xuICAgIGlmIChfcmVmZWRTdWJBc3NldFVVSURzKSB7XG4gICAgICBjb25zdCB7IGFzc2V0cyB9ID0gYXNzZXRNYW5hZ2VyO1xuICAgICAgZm9yIChjb25zdCBpZCBvZiBfcmVmZWRTdWJBc3NldFVVSURzKSB7XG4gICAgICAgIC8vIOWPquWBmi0xLCDkuI3plIDmr4EsIOeEtuWQjuS4oue7mSBEZWZlcnJlZFJlbGVhc2Ug5aSE55CGLlxuICAgICAgICBhc3NldHMuZ2V0KGlkKT8uZGVjUmVmKGZhbHNlKTtcbiAgICAgICAgRGVmZXJyZWRSZWxlYXNlLmFkZChpZCk7XG4gICAgICB9XG4gICAgICB0aGlzLl9yZWZlZFN1YkFzc2V0VVVJRHMgPSBudWxsO1xuICAgIH1cbiAgICByZXR1cm4gc3VwZXIuZGVzdHJveSgpO1xuICB9XG5cbiAgcHJvdGVjdGVkIF9yZWZBc3NldDxUIGV4dGVuZHMgQXNzZXQ+KGluQXNzZXQ6IFQpOiBUIHtcbiAgICBjb25zdCB7IF9yZWZlZFN1YkFzc2V0VVVJRHMgfSA9IHRoaXM7XG4gICAgaWYgKCFfcmVmZWRTdWJBc3NldFVVSURzKSBEZWZlcnJlZFJlbGVhc2UuYWRkKGluQXNzZXQpO1xuICAgIGVsc2Uge1xuICAgICAgY29uc3QgeyB1dWlkOiBzdWJVdWlkIH0gPSBpbkFzc2V0O1xuICAgICAgaWYgKCFfcmVmZWRTdWJBc3NldFVVSURzLmhhcyhzdWJVdWlkKSkge1xuICAgICAgICBfcmVmZWRTdWJBc3NldFVVSURzLmFkZChzdWJVdWlkKTtcbiAgICAgICAgaW5Bc3NldC5hZGRSZWYoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGluQXNzZXQ7XG4gIH1cbn1cbiIsImltcG9ydCB7IEVmZmVjdEFzc2V0IH0gZnJvbSAnY2MnO1xuXG5leHBvcnQgdHlwZSBJR0xURkFzc2V0T3B0aW9ucyA9IHtcbiAgLy8gaW50ZXJuYWxcbiAgLyoqXG4gICAqIOaYr+WQpuino+aekG5vZGXkuIrnmoTnm7jmnLouIOm7mOiupOWFs+mXrS5cbiAgICog5rOoOiDlvZPliY0gY29jb3Mg57yW6L6R5Zmo5pa55qGI5bm25pyq6Kej5p6Q55u45py6LCDmraPnoa7mgKfkuI3lpb3pqozor4E7IOaVheaaguaXtum7mOiupOWFs+mXrS5cbiAgICovXG4gIGluY2x1ZGVDYW1lcmFzPzogYm9vbGVhbjtcblxuICAvKipcbiAgICog5p2Q6LSo6Kej5p6Q5L2/55So55qEIGBFZmZlY3RBc3NldGAsIOm7mOiupOWcqOWFqOWxgGBFZmZlY3RBc3NldGDlr7nosaHkuIvmib4gJ2J1aWx0aW4tc3RhbmRhcmQnIChgRWZmZWN0QXNzZXQuZ2V0KCdidWlsdGluLXN0YW5kYXJkJylgKVxuICAgKi9cbiAgcGJyRWZmZWN0PzogRWZmZWN0QXNzZXQgfCBzdHJpbmc7XG5cbiAgLyoqXG4gICAqIG1lc2gg6Kej5p6Q5pe2OlxuICAgKiAqIFdoZW4gYHRydWVgOiDlv73nlaXljp/lp4sgYnVmZmVyIChiaW4pIOaOkuWIl+inhOWImSwg5by65Yi25ou36LSd5ou85o6l5oiQIFwiaW50ZXJsZWF2ZWRcIiDnmoQsIOWGjeS8oOe7meW8leaTjiAo5L2O5pWIKVxuICAgKiAqIFdoZW4gYGZhbHNlYCAoIERlZmF1bHQgKTog6Ieq5Yqo5qOA5p+lOiDlpoLmnpzljp/lp4sgYnVmZmVyIOa7oei2syBcImludGVybGVhdmVkXCIg5o6S5YiXLCDnm7TmjqXkuKLnu5nlvJXmk44gKOS4jeWBmuaLt+i0nSlcbiAgICovXG4gIGZvcmNlQ29weUF0dHJpYnV0ZUJ1ZmZlcnM/OiBib29sZWFuO1xuXG4gIC8qKlxuICAgKiDlvZPliY3pu5jorqQgdHJ1ZTog5by65Yi2IG5vcm1hbGl6ZSDljp/lp4sgYnVmZmVyIOS4rSBqb2ludCB3ZWlnaHRzIOaVsOaNri5cbiAgICogKCDlsL3nrqHlj6/og73mgKfovoPlsI8sIOS9hueahOehruWtmOWcqFwi5p2D6YeN5ZKM5aSn5LqOMVwi55qEIGdsdGYg5paH5Lu2LCDov5nnp43mlofku7YgY29jb3Mg5riy5p+T5pyJ6ZSZOyDkvYblpoLmnpzkvaDnoa7kv53kvaDnmoTmlofku7bkuI3kvJrmmK/ov5nnp43mg4XlhrUsIOWPr+iuvue9riBgZmFsc2VgIOS7peaPkOmrmOaAp+iDvSlcbiAgICovXG4gIGZvcmNlTm9ybWFsaXplV2VpZ2h0cz86IGJvb2xlYW47XG5cbiAgLyoqXG4gICAqIOaaguaXtuiupOS4uueUqOS4jeS4ijogbWVzaCDop6PmnpDnlJ/miJAgam9pbnRNYXAuXG4gICAqL1xuICBwYXJzZUpvaW50TWFwcz86IGJvb2xlYW47XG59O1xuXG4vKiog5YWo5bGA6buY6K6k6YWN572uICovXG5leHBvcnQgY29uc3QgR2xvYmFsT3B0aW9uczogSUdMVEZBc3NldE9wdGlvbnMgPSB7XG4gIGZvcmNlTm9ybWFsaXplV2VpZ2h0czogdHJ1ZSxcbn07XG4iLCJpbXBvcnQgeyBJR0xURlBhcnNlZCwgSUdMVEZSZXNvdXJjZUtleXMgfSBmcm9tICcuLi9kZWZpbmVzJztcbmltcG9ydCB7IFN5c0VyciB9IGZyb20gJy4uL3N5cy1lcnInO1xuaW1wb3J0IHsgR0xURkFzc2V0QmFzZSB9IGZyb20gJy4vZ2x0Zi1hc3NldC1iYXNlJztcbmltcG9ydCB7IF9sb2dnZXIgfSBmcm9tICcuLi9taXNjL19sb2dnZXInO1xuaW1wb3J0IHsgR2xvYmFsT3B0aW9ucywgSUdMVEZBc3NldE9wdGlvbnMgfSBmcm9tICcuLi9nbHRmLWFzc2V0LW9wdGlvbnMnO1xuXG5pbXBvcnQgeyBQYXJzZXJNYW5hZ2VyIH0gZnJvbSAnLi9kYXRhLXBhcnNlL3BhcnNlci1tYW5hZ2VyJztcbmltcG9ydCB7IElHTFRGQXNzZXQgfSBmcm9tICcuL2dsdGYtYXNzZXQtaSc7XG5pbXBvcnQgeyBHTFRGQ29udGV4dEZDQyB9IGZyb20gJy4vZ2x0Zi1jb250ZXh0LWZjYyc7XG5cbi8qKlxuICogYEdMVEZBc3NldHNDb3JlYCDlrp7njrDlr7kgZ2xURiBcIui1hOa6kOautVwiIOeahOino+aekOS4jue8k+WtmC4gXFxcbiAqIChcIui1hOa6kOautVwi5Y2zOiAubWVzaGVzLCAuc2tpbnMsIC5hbmltYXRpb25zLCAubWF0ZXJpYWxzLCAudGV4dHVyZXMsIC5pbWFnZXMg562JLCDkvYbkuI3ljIXmi6wgLm5vZGVzLiAgKVxuICpcbiAqIOS6p+eJqeWvueW6lOihqCAoIOS7heS4u+imgSApOlxuICogZ2x0ZiDlhYPntKAgICAgICAgICAgICAgICAgfCAgICB8IOino+aekOS6p+eJqVxuICogOi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gfCAtICB8IDotLS0tLS0tLS0tLS0tLS0tXG4gKiBpdGVtIGluIGdsdGYubWVzaGVzICAgICB8ID0+IHwgYGNjLk1lc2hgXG4gKiBpdGVtIGluIGdsdGYuc2tpbnMgICAgICB8ID0+IHxgY2MuU2tlbGV0b25gXG4gKiBpdGVtIGluIGdsdGYubWF0ZXJpYWxzICB8ID0+IHxgY2MuTWF0ZXJpYWxgXG4gKiBpdGVtIGluIGdsdGYudGV4dHVyZXMgICB8ID0+IHxgY2MuVGV4dHVyZTJEYFxuICogaXRlbSBpbiBnbHRmLmltYWdlcyAgICAgfCA9PiB8YGNjLkltYWdlQXNzZXRgXG4gKiBpdGVtIGluIGdsdGYuYW5pbWF0aW9ucyB8ID0+IHxgY2MuQW5pbWF0aW9uQ2xpcGBcbiAqL1xuZXhwb3J0IGNsYXNzIEdMVEZBc3NldENvcmUgZXh0ZW5kcyBHTFRGQXNzZXRCYXNlIGltcGxlbWVudHMgSUdMVEZBc3NldCB7XG4gIC8qKiBvcHRpb25zICovXG4gIHB1YmxpYyByZWFkb25seSBvcHRzOiBJR0xURkFzc2V0T3B0aW9ucztcblxuICBwcml2YXRlIF9hYm9ydDogKChyZWFzb24/OiBhbnkpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBfbGlmZXRpbWVQcm9taXNlPzogUHJvbWlzZTx2b2lkPjtcblxuICAvKiogY2FjaGUgcGFyc2VkIGRhdGEgICovXG4gIHByaXZhdGUgX2NhY2hlZERhdGE6XG4gICAgfCB7XG4gICAgICAgIFtLIGluIElHTFRGUmVzb3VyY2VLZXlzXT86IE1hcDxudW1iZXIsIFByb21pc2U8SUdMVEZQYXJzZWRbS10+PjtcbiAgICAgIH1cbiAgICB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGluQ3R4OiBHTFRGQ29udGV4dEZDQywgaW5PcHRzPzogSUdMVEZBc3NldE9wdGlvbnMpIHtcbiAgICBzdXBlcihpbkN0eCk7XG4gICAgdGhpcy5vcHRzID0geyAuLi5HbG9iYWxPcHRpb25zLCAuLi5pbk9wdHMgfTtcbiAgICB0aGlzLl9jYWNoZWREYXRhID0ge307XG4gIH1cblxuICAvKipcbiAgICogQG92ZXJyaWRlIEdMVEZBc3NldEJhc2VcbiAgICovXG4gIHB1YmxpYyBkZXN0cm95KCkge1xuICAgIHRoaXMuX2Fib3J0Py4oU3lzRXJyLm93bmVyT3V0ZGF0ZWQoYGFib3J0IG9uIGRlc3Ryb3k6ICR7dGhpcy51dWlkfWApKTtcbiAgICB0aGlzLl9hYm9ydCA9IG51bGw7XG4gICAgdGhpcy5fY2FjaGVkRGF0YSA9IG51bGw7XG4gICAgcmV0dXJuIHN1cGVyLmRlc3Ryb3koKTtcbiAgfVxuXG4gIC8qKlxuICAgKiAgZGVzdHJveSDlkI7osIPnlKjlronlhag6IOivpSBhcGkg5Y+q5L6d6LWWIHV1aWQsIOS4lOWPkeeOsCAoMy44LjMpIHV1aWQg5bm25LiN5Lya6KKrIF9kZXN0cnVjdCDmuIXnkIYuXG4gICAqIEBvdmVycmlkZSBJR0xURkFzc2V0XG4gICAqL1xuICBtYWtlQXNzZXRJZChpbktleTogc3RyaW5nLCBpbkluZGV4OiBudW1iZXIpIHtcbiAgICByZXR1cm4gYCR7dGhpcy51dWlkfSMke2luS2V5fVske2luSW5kZXh9XWA7XG4gIH1cblxuICAvKipcbiAgICog6YCa55So6LWE5rqQ6Kej5p6QIEFQSSBgbG9hZEFzc2V0YC5cbiAgICpcbiAgICog5LiK5bGC5omA5pyJIFwibG9hZFhYWCguLi4pXCIg6YO95piv5a+55a6D55qE5bCB6KOFLiAqKuS9huivt+azqOaEjyoqOiDlkozlhbbku5YgXCJsb2FkWFhYKC4uLilcIiDkuLvopoHljLrliKvlnKjkuo7lr7lcIuS4ieenjeeJueWumuW8guW4uFwi55qE5aSE55CG5pa55byP5LiN5ZCMICjop4HkuIvooagpOlxuICAgKlxuICAgKiB8IEVycm9yIENhc2VzICAgICAgICAgICAgIHwgIOS4iuWxglwibG9hZFhYWCguLi4pXCIgfCBgbG9hZEFzc2V0KC4uLilgIHxcbiAgICogfCA6LS0tLS0tLS0tLS0tLS0gICAgICAgICB8IDotLS0tLS0tLS0tLS0tLS0tLSB8IDotLS0tLS0tLS0tLS0tLS0gfFxuICAgKiB8IDEuIFwiZ2x0ZuWGheaJvuS4jeWIsOebruagh+i1hOa6kFwiOiB8IHJldHVybiBgbnVsbGAgICAgICB8IHRocm93IGVycm9yIHxcbiAgICogfCAyLiBcImRlc3Ryb3kg5ZCO6K6/6ZeuXCI6ICAgICB8IHJldHVybiBgbnVsbGAgICAgICB8IHRocm93IGVycm9yIHxcbiAgICogfCAzLiBcIuWGhemDqOWPlua2iFwiICo6ICAgICAgICAgIHwgcmV0dXJuIGBudWxsYCAgICAgIHwgdGhyb3cgZXJyb3IgfFxuICAgKiB8IOWFtuS7luW8guW4uDogICAgICAgICAgICAgICAgIHwgdGhyb3cgZXJyb3IgICAgICAgIHwgdGhyb3cgZXJyb3IgfFxuICAgKlxuICAgKiAoKiDms6g6IFwi5YaF6YOo5Y+W5raIXCIg5oyHIGRlc3Ryb3kg5LmL5ZCOLCDlhoXpg6hcIuWPlua2iOacquWujOaIkOeahOino+aekOS7u+WKoVwiIClcbiAgICpcbiAgICog5LiA6Iis5oOF5Ya15bu66K6u5L2/55So5LiK5bGCIFwibG9hZFhYWCguLi4pXCIsIOacrCBBUEkg55So5LqO6ZKI5a+55aaC5LiLIGNhc2VzOlxuICAgKiAxLiDkvaDpnIDopoFcIuaYvuW8j1wi5aSE55CGXCLkuInnp43nibnlrprlvILluLhcIueahOaDheWGtTtcbiAgICogMi4g6Kej5p6Q5Zmo5omp5bGVOiBwYXJzZXIg5YaF5Yqg6L29XCLlhbPogZTlrZDotYTmupBcIuaXti5cbiAgICpcbiAgICog5L6LOlxuICAgKiBgYGBcbiAgICogY29uc3QgbWVzaCA9IGF3YWl0IGdsdGZBc3NldC5sb2FkQXNzZXQoJ21lc2hlcycsIDEpO1xuICAgKiBjb25zdCBjbGlwID0gYXdhaXQgZ2x0ZkFzc2V0LmxvYWRBc3NldCgnYW5pbWF0aW9ucycsICdteUNsaXBOYW1lJyk7XG4gICAqIGNvbnN0IHRleHR1cmUgPSBhd2FpdCBnbHRmQXNzZXQubG9hZEFzc2V0KCd0ZXh0dXJlcycsIDApO1xuICAgKiAvLyAuLi5cbiAgICogYGBgXG4gICAqXG4gICAqIEBvdmVycmlkZSBJR0xURkFzc2V0XG4gICAqL1xuICBsb2FkQXNzZXQ8SyBleHRlbmRzIElHTFRGUmVzb3VyY2VLZXlzPihcbiAgICBpbktleTogSyxcbiAgICAvKiogZWxlbWVudCBuYW1lIG9mIGluZGV4ICovXG4gICAgaW5OYW1lT3JJbmRleDogc3RyaW5nIHwgUmVnRXhwIHwgbnVtYmVyXG4gICk6IFByb21pc2U8SUdMVEZQYXJzZWRbS10+IHtcbiAgICBjb25zdCB7IF9jYWNoZWREYXRhLCBjdHgsIG9wdHMgfSA9IHRoaXM7XG5cbiAgICAvLyDplIDmr4HlkI7orr/pl64sIOebtOaOpeaKpemUmVxuICAgIGlmICghX2NhY2hlZERhdGEpXG4gICAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QoXG4gICAgICAgIFN5c0Vyci5jYWxsaW5nRGVzdHJveShgY2FsbGluZyBkZXN0cm95ZWQgXCJsb2FkQXNzZXRcImApXG4gICAgICApO1xuXG4gICAgbGV0IGNhY2hlQ2hlY2tlZCA9IGZhbHNlO1xuXG4gICAgLy8g5Yqg5b+rIGNhY2hlIOi/lOWbnumAn+W6piwg5aaC5p6c6L6T5YWl5pivIGluZGV4IOS4lOWRveS4rSBjYWNoZSwg55u05o6l6L+U5ZueLiDml6DpnIDmjokgZ2V0SW5kZXhlZEVsZW1lbnQuXG4gICAgaWYgKHR5cGVvZiBpbk5hbWVPckluZGV4ID09PSAnbnVtYmVyJykge1xuICAgICAgY2FjaGVDaGVja2VkID0gdHJ1ZTtcbiAgICAgIGNvbnN0IGNhY2hlID0gX2NhY2hlZERhdGFbaW5LZXldPy5nZXQoaW5OYW1lT3JJbmRleCk7XG4gICAgICBpZiAoY2FjaGUpIHJldHVybiBjYWNoZTtcbiAgICB9XG5cbiAgICBjb25zdCBpbkVsZW1lbnQgPSBjdHguZ2V0SW5kZXhlZEVsZW1lbnQoaW5LZXksIGluTmFtZU9ySW5kZXgpO1xuICAgIGlmICghaW5FbGVtZW50KVxuICAgICAgcmV0dXJuIFByb21pc2UucmVqZWN0KFxuICAgICAgICBTeXNFcnIudGFyZ2V0Tm90Rm91bmQoYCR7aW5LZXl9WyR7aW5OYW1lT3JJbmRleH1dIG5vdCBmb3VuZGApXG4gICAgICApO1xuXG4gICAgY29uc3QgeyBpbmRleCB9ID0gaW5FbGVtZW50O1xuICAgIGlmICghY2FjaGVDaGVja2VkKSB7XG4gICAgICBjb25zdCBjYWNoZSA9IF9jYWNoZWREYXRhW2luS2V5XT8uZ2V0KGluZGV4KTtcbiAgICAgIGlmIChjYWNoZSkgcmV0dXJuIGNhY2hlO1xuICAgIH1cblxuICAgIC8vIHByZXBhcmUgbGlmZXRpbWVQcm9taXNlIGFuZCBfYWJvcnQ7XG4gICAgaWYgKCF0aGlzLl9saWZldGltZVByb21pc2UpIHtcbiAgICAgIHRoaXMuX2xpZmV0aW1lUHJvbWlzZSA9IG5ldyBQcm9taXNlKFxuICAgICAgICAoXywgcmVqZWN0KSA9PiAodGhpcy5fYWJvcnQgPSByZWplY3QpXG4gICAgICApO1xuICAgIH1cbiAgICBjb25zdCBsaWZldGltZVByb21pc2UgPSB0aGlzLl9saWZldGltZVByb21pc2U7XG5cbiAgICBjb25zdCBwYXJzZXJNYW5hZ2VyID0gUGFyc2VyTWFuYWdlci5nZXQoKTtcbiAgICBjb25zdCBjcmVhdGUgPSBwYXJzZXJNYW5hZ2VyXG4gICAgICAucnVuQ3JlYXRvcihpbktleSwgaW5FbGVtZW50LCB0aGlzLCBjdHgsIG9wdHMpXG4gICAgICAudGhlbigocmVzdWx0KSA9PiB0aGlzLl9yZWZBc3NldChyZXN1bHQpKTtcblxuICAgIGNvbnN0IG5ld0NhY2hlID0gUHJvbWlzZS5yYWNlKFtcbiAgICAgIGxpZmV0aW1lUHJvbWlzZS50aGVuKCgpID0+IGNyZWF0ZSAvKiBuZXZlciBoYXBwZW4gKi8pLFxuICAgICAgY3JlYXRlLFxuICAgIF0pXG4gICAgICAudGhlbigocmVzdWx0KSA9PiB7XG4gICAgICAgIC8vIHBvc3QgcHJvY2Vzcy4gVE9ETzog5b2T5YmN5LuF5pSv5oyB5ZCM5q2l6YC76L6RXG4gICAgICAgIHBhcnNlck1hbmFnZXIucnVuUG9zdEV4dGVuc2lvbihpbktleSwgaW5FbGVtZW50LCByZXN1bHQsIGN0eCk7XG4gICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgICB9KVxuICAgICAgLmNhdGNoKChlcnIpID0+IHtcbiAgICAgICAgX2NhY2hlZERhdGFbaW5LZXldPy5kZWxldGUoaW5kZXgpO1xuICAgICAgICB0aHJvdyBlcnI7XG4gICAgICB9KTtcblxuICAgIGlmICghX2NhY2hlZERhdGFbaW5LZXldKSBfY2FjaGVkRGF0YVtpbktleV0gPSBuZXcgTWFwKCk7XG4gICAgX2NhY2hlZERhdGFbaW5LZXldLnNldChpbmRleCwgbmV3Q2FjaGUpO1xuICAgIHJldHVybiBuZXdDYWNoZTtcbiAgfVxufVxuIiwiaW1wb3J0IHsgR0xURkNvbnRleHRDb3JlIH0gZnJvbSAnbGliLWdsdGYnO1xuaW1wb3J0IHsgUGFyc2VyTWFuYWdlciB9IGZyb20gJy4vZGF0YS1wYXJzZS9wYXJzZXItbWFuYWdlcic7XG5pbXBvcnQgeyBfbG9nZ2VyIH0gZnJvbSAnLi4vbWlzYy9fbG9nZ2VyJztcblxuZXhwb3J0IGVudW0gRUV4dGVuc2lvbkZsYWcge1xuICAvKiogVGhlIHRhcmdldCBleHRlbnNpb24gaXMgbWFya2VkIGFzIFwidXNlZFwiIGJ1dCBOT1QgXCJyZXF1aXJlZFwiIGluIHRoZSBnbHRmIGRvYy4gKi9cbiAgVXNlZCA9IDEsXG4gIC8qKiBUaGUgdGFyZ2V0IGV4dGVuc2lvbiBpcyBtYXJrZWQgYXMgXCJyZXF1aXJlZFwiIGluIHRoZSBnbHRmIGRvYy4gKi9cbiAgUmVxdWlyZWQgPSAyLFxufVxuLyoqXG4gKiBHTFRGQ29udGV4dCAoZm9yIGNjKS4g6KGo56S6IGdsdGYg5Y6f5aeL5paH5qGjLlxuICovXG5leHBvcnQgY2xhc3MgR0xURkNvbnRleHRGQ0MgZXh0ZW5kcyBHTFRGQ29udGV4dENvcmUge1xuICBwcml2YXRlIF9leHRlbnNpb25GbGFncz86IE1hcDxzdHJpbmcsIEVFeHRlbnNpb25GbGFnPjtcblxuICAvKipcbiAgICog6I635Y+WIGdsdGYg5paH5qGj5Lit5qCH6K6w5LqG5ZOq5LqbIGV4dGVuc2lvbnMsIOS7peWPiuWug+S7rOaYr+WQpiBSZXF1aXJlZC5cbiAgICovXG4gIGdldCBleHRlbnNpb25GbGFncygpOiBSZWFkb25seTxNYXA8c3RyaW5nLCBFRXh0ZW5zaW9uRmxhZz4+IHtcbiAgICBpZiAoIXRoaXMuX2V4dGVuc2lvbkZsYWdzKSB7XG4gICAgICAvLyBpbml0IG5ld1xuICAgICAgY29uc3QgbmV3TWFwID0gbmV3IE1hcCgpO1xuICAgICAgY29uc3QgeyBleHRlbnNpb25zVXNlZCwgZXh0ZW5zaW9uc1JlcXVpcmVkIH0gPSB0aGlzLmRvYztcblxuICAgICAgZXh0ZW5zaW9uc1JlcXVpcmVkPy5mb3JFYWNoKChleHQpID0+IHtcbiAgICAgICAgbmV3TWFwLnNldChleHQsIEVFeHRlbnNpb25GbGFnLlJlcXVpcmVkKTtcbiAgICAgICAgaWYgKCFQYXJzZXJNYW5hZ2VyLmdldCgpLmhhc1JlZ2lzdGVyZWRFeHRlbnNpb24oZXh0KSlcbiAgICAgICAgICBfbG9nZ2VyLmVycm9yKCk/Lm91dChgdW5zdXBwb3J0ZWQgUkVRVUlSRUQgZXh0ZW5zaW9uOiAke2V4dH1gKTtcbiAgICAgIH0pO1xuXG4gICAgICBleHRlbnNpb25zVXNlZD8uZm9yRWFjaCgoZXh0KSA9PiB7XG4gICAgICAgIGlmIChuZXdNYXAuaGFzKGV4dCkpIHJldHVybjtcbiAgICAgICAgbmV3TWFwLnNldChleHQsIEVFeHRlbnNpb25GbGFnLlVzZWQpO1xuICAgICAgICBpZiAoIVBhcnNlck1hbmFnZXIuZ2V0KCkuaGFzUmVnaXN0ZXJlZEV4dGVuc2lvbihleHQpKVxuICAgICAgICAgIF9sb2dnZXIud2FybigpPy5vdXQoYHVuc3VwcG9ydGVkIGV4dGVuc2lvbjogJHtleHR9YCk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5fZXh0ZW5zaW9uRmxhZ3MgPSBuZXdNYXA7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLl9leHRlbnNpb25GbGFncztcbiAgfVxuXG4gIC8qKlxuICAgKiDmo4Dmn6XmlofmoaPmmK/lkKbmoIforrDkuobmn5DkuKogZXh0ZW5zaW9uXG4gICAqL1xuICBoYXNFeHRlbnNpb25GbGFnKGluRXh0OiBzdHJpbmcpIHtcbiAgICByZXR1cm4gISF0aGlzLmV4dGVuc2lvbkZsYWdzLmdldChpbkV4dCk7XG4gIH1cblxuICAvKipcbiAgICog6Kej5p6Q5a2Q6LWE5rqQIHVybC5cbiAgICogVE9ETzog5piv5ZCm5a2Y5ZyoIHRoaXMudXJsIOS4jeWtmOWcqOeahOaDheWGtT9cbiAgICovXG4gIHJlc29sdmVTdWJVcmwoaW5Vcmw6IHN0cmluZykge1xuICAgIGlmICghdGhpcy51cmwpIHRocm93IG5ldyBFcnJvcignVVJMIG5vdCBzZXQhISEnKTsgLy8gaW50ZXJuYWwgY2hlY2tcbiAgICByZXR1cm4gbmV3IFVSTChpblVybCwgdGhpcy51cmwpLnRvU3RyaW5nKCk7XG4gIH1cbn1cbiIsImltcG9ydCB7XG4gIENhbWVyYSxcbiAgaXNWYWxpZCxcbiAgTWF0NCxcbiAgTWVzaFJlbmRlcmVyLFxuICBOb2RlLFxuICByZW5kZXJlcixcbiAgU2tpbm5lZE1lc2hSZW5kZXJlcixcbn0gZnJvbSAnY2MnO1xuXG5pbXBvcnQgeyBTeXNFcnIgfSBmcm9tICcuLi9zeXMtZXJyJztcbmltcG9ydCB7IEdMVEZBc3NldENvcmUgfSBmcm9tICcuL2dsdGYtYXNzZXQtY29yZSc7XG5pbXBvcnQgeyBfbG9nZ2VyIH0gZnJvbSAnLi4vbWlzYy9fbG9nZ2VyJztcbmltcG9ydCB7IE1hdGVyaWFsVXRpbHMgfSBmcm9tICcuLi9taXNjL21hdGVyaWFsLXV0aWxzJztcbmltcG9ydCB7IEF0dHJpYnV0ZVV0aWxzIH0gZnJvbSAnLi4vbWlzYy9hdHRyaWJ1dGUtdXRpbHMnO1xuaW1wb3J0IHsgSU1lc2hNYXRlcmlhbCB9IGZyb20gJy4uL2RlZmluZXMnO1xuaW1wb3J0IHsgUGFyc2VyTWFuYWdlciB9IGZyb20gJy4vZGF0YS1wYXJzZS9wYXJzZXItbWFuYWdlcic7XG5pbXBvcnQgeyBHTFRGQ29udGV4dEZDQyB9IGZyb20gJy4vZ2x0Zi1jb250ZXh0LWZjYyc7XG5cbi8qKlxuICogYEdMVEZBc3NldEludGVybmFsYCDlrp7njrAgc2NlbmUsIG5vZGUg6Kej5p6QXG4gKi9cbmV4cG9ydCBjbGFzcyBHTFRGQXNzZXRJbnRlcm5hbCBleHRlbmRzIEdMVEZBc3NldENvcmUge1xuICBwcm90ZWN0ZWQgX3ByZWxvYWRBbGwoKSB7XG4gICAgaWYgKCFpc1ZhbGlkKHRoaXMsIHRydWUpKVxuICAgICAgcmV0dXJuIFByb21pc2UucmVqZWN0KFxuICAgICAgICBTeXNFcnIuY2FsbGluZ0Rlc3Ryb3koYGNhbGxpbmcgZGVzdHJveWVkIHByZWxvYWRBbGxgKVxuICAgICAgKTtcblxuICAgIGNvbnN0IHsgY3R4IH0gPSB0aGlzO1xuICAgIGNvbnN0IGFsbFRhc2tzOiBQcm9taXNlPGFueT5bXSA9IFtdO1xuICAgIGN0eC5kb2MuYnVmZmVycz8uZm9yRWFjaCgoXywgaSkgPT5cbiAgICAgIGFsbFRhc2tzLnB1c2godGhpcy5sb2FkQXNzZXQoJ2J1ZmZlcnMnLCBpKSlcbiAgICApO1xuICAgIGN0eC5kb2MuaW1hZ2VzPy5mb3JFYWNoKChfLCBpKSA9PlxuICAgICAgYWxsVGFza3MucHVzaCh0aGlzLmxvYWRBc3NldCgnaW1hZ2VzJywgaSkpXG4gICAgKTtcbiAgICByZXR1cm4gUHJvbWlzZS5hbGwoYWxsVGFza3MpO1xuICB9XG5cbiAgcHJvdGVjdGVkIGFzeW5jIF9pbnN0YW50aWF0ZVNjZW5lKFxuICAgIGluUm9vdDogTm9kZSxcbiAgICBpbkF1dG9BZGQ6IGJvb2xlYW4sXG4gICAgaW5TY2VuZUluZGV4PzogbnVtYmVyXG4gICkge1xuICAgIGlmICghaXNWYWxpZCh0aGlzLCB0cnVlKSlcbiAgICAgIHRocm93IFN5c0Vyci5jYWxsaW5nRGVzdHJveShgY2FsbGluZyBkZXN0cm95ZWQgaW5zdGFudGlhdGVTY2VuZWApO1xuXG4gICAgY29uc3QgeyBjdHggfSA9IHRoaXM7XG4gICAgaWYgKGluU2NlbmVJbmRleCA9PT0gdW5kZWZpbmVkKSBpblNjZW5lSW5kZXggPSBjdHguZG9jLnNjZW5lIHx8IDA7XG4gICAgY29uc3Qgcm9vdE5vZGVzID0gY3R4LmdldCgnc2NlbmVzJywgaW5TY2VuZUluZGV4KT8ubm9kZXM7XG4gICAgaWYgKCFyb290Tm9kZXM/Lmxlbmd0aCkge1xuICAgICAgX2xvZ2dlclxuICAgICAgICAud2FybignZ2x0Zi1hc3NldCcpXG4gICAgICAgID8ub3V0KCdpbnN0YW50aWF0ZSBub3RoaW5nOiB0YXJnZXQgZ2x0ZiBoYXMgbm8gcm9vdCBub2Rlcy4nKTtcbiAgICAgIHJldHVybiBbXTtcbiAgICB9XG5cbiAgICByZXR1cm4gUHJvbWlzZS5hbGwoXG4gICAgICByb290Tm9kZXMubWFwKChub2RlSW5kZXgpID0+IHRoaXMuX2luc3RhbnRpYXRlTm9kZShub2RlSW5kZXgsIGluUm9vdCkpXG4gICAgKS50aGVuKChvdXROb2RlcykgPT4ge1xuICAgICAgLy8gaW5Sb290IOWPr+iDveWSjOiHquW3seaXoOWFsywg5Zug5q2k6L+Z6YeM5qOA5p+lOiBpblJvb3Qg6KKr6YeK5pS+55qE6K+d5LiN5re75YqgLlxuICAgICAgaWYgKGlzVmFsaWQoaW5Sb290LCB0cnVlKSkge1xuICAgICAgICBpZiAoaW5BdXRvQWRkKSBvdXROb2Rlcy5mb3JFYWNoKChub2RlKSA9PiBpblJvb3QuYWRkQ2hpbGQobm9kZSkpO1xuICAgICAgICByZXR1cm4gb3V0Tm9kZXM7XG4gICAgICB9XG4gICAgICBvdXROb2Rlcy5mb3JFYWNoKChub2RlKSA9PiBub2RlLmRlc3Ryb3koKSk7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9KTtcbiAgfVxuXG4gIC8qKlxuICAgKiAoIDIwMjQtMTItMjYg5paw5aKeICkg5om56YeP6Kej5p6QKOWQjeensCnljLnphY3liLDnmoTmiYDmnIkgbm9kZXNcbiAgICogQHBhcmFtIGluTm9kZU5hbWVcbiAgICogQHBhcmFtIGluU2tpbm5pbmdSb290XG4gICAqIEByZXR1cm5zXG4gICAqL1xuICBwcm90ZWN0ZWQgYXN5bmMgX2luc3RhbnRpYXRlTm9kZXMoXG4gICAgaW5Ob2RlTmFtZTogc3RyaW5nIHwgUmVnRXhwLFxuICAgIGluU2tpbm5pbmdSb290PzogTm9kZVxuICApIHtcbiAgICBpZiAoIWlzVmFsaWQodGhpcywgdHJ1ZSkpXG4gICAgICB0aHJvdyBTeXNFcnIuY2FsbGluZ0Rlc3Ryb3koYGNhbGxpbmcgZGVzdHJveWVkIGluc3RhbnRpYXRlTm9kZXNgKTtcblxuICAgIGNvbnN0IHsgY3R4IH0gPSB0aGlzO1xuICAgIGNvbnN0IG5vZGVJbmRpY2VzID0gY3R4LmdldEluZGljZXMoJ25vZGVzJywgaW5Ob2RlTmFtZSk7XG5cbiAgICByZXR1cm4gUHJvbWlzZS5hbGwoXG4gICAgICBub2RlSW5kaWNlcy5tYXAoKG5vZGVJbmRleCkgPT5cbiAgICAgICAgdGhpcy5faW5zdGFudGlhdGVOb2RlKG5vZGVJbmRleCwgaW5Ta2lubmluZ1Jvb3QpXG4gICAgICApXG4gICAgKTtcbiAgfVxuXG4gIHByb3RlY3RlZCBhc3luYyBfaW5zdGFudGlhdGVOb2RlKFxuICAgIGluTm9kZU5hbWVPckluZGV4OiBzdHJpbmcgfCBSZWdFeHAgfCBudW1iZXIsXG4gICAgaW5Ta2lubmluZ1Jvb3Q/OiBOb2RlXG4gICkge1xuICAgIGlmICghaXNWYWxpZCh0aGlzLCB0cnVlKSlcbiAgICAgIHRocm93IFN5c0Vyci5jYWxsaW5nRGVzdHJveShgY2FsbGluZyBkZXN0cm95ZWQgaW5zdGFudGlhdGVOb2RlYCk7XG5cbiAgICBjb25zdCB7IG9wdHMsIGN0eCB9ID0gdGhpcztcbiAgICBjb25zdCBpbkVsZW1lbnQgPSBjdHguZ2V0SW5kZXhlZEVsZW1lbnQoJ25vZGVzJywgaW5Ob2RlTmFtZU9ySW5kZXgpO1xuICAgIGlmICghaW5FbGVtZW50KVxuICAgICAgdGhyb3cgU3lzRXJyLnRhcmdldE5vdEZvdW5kKGBub2Rlc1ske2luTm9kZU5hbWVPckluZGV4fV0gbm90IGZvdW5kIGApO1xuXG4gICAgY29uc3Qge1xuICAgICAgY2FtZXJhLFxuICAgICAgY2hpbGRyZW4sXG4gICAgICBza2luLFxuICAgICAgbWF0cml4LFxuICAgICAgbWVzaCxcbiAgICAgIHJvdGF0aW9uID0gWzAsIDAsIDAsIDFdLFxuICAgICAgc2NhbGUgPSBbMSwgMSwgMV0sXG4gICAgICB0cmFuc2xhdGlvbiA9IFswLCAwLCAwXSxcbiAgICAgIHdlaWdodHMsXG4gICAgICBuYW1lLFxuICAgIH0gPSBpbkVsZW1lbnQudmFsdWU7XG5cbiAgICBjb25zdCBbb3V0TWVzaE1hdGVyaWFsU2tpbiwgb3V0Q2hpbGRyZW5dID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbWVzaCA9PT0gdW5kZWZpbmVkXG4gICAgICAgID8gbnVsbFxuICAgICAgICA6IFByb21pc2UuYWxsKFtcbiAgICAgICAgICAgIC8vIG1lc2hcbiAgICAgICAgICAgIHRoaXMubG9hZEFzc2V0KCdtZXNoZXMnLCBtZXNoKSxcbiAgICAgICAgICAgIC8vIG1lc2hNYXRlcmlhbFxuICAgICAgICAgICAgdGhpcy5fbG9hZE1lc2hNYXRlcmlhbHMobWVzaCksXG4gICAgICAgICAgICAvLyBza2luXG4gICAgICAgICAgICBza2luID09PSB1bmRlZmluZWQgPyBudWxsIDogdGhpcy5sb2FkQXNzZXQoJ3NraW5zJywgc2tpbiksXG4gICAgICAgICAgXSksXG5cbiAgICAgIC8vIHBhcnNlIGFsbCBjaGlsZHJlblxuICAgICAgY2hpbGRyZW4gPT09IHVuZGVmaW5lZFxuICAgICAgICA/IG51bGxcbiAgICAgICAgOiBQcm9taXNlLmFsbChcbiAgICAgICAgICAgIGNoaWxkcmVuLm1hcCgoY2hpbGRJbmRleCkgPT5cbiAgICAgICAgICAgICAgdGhpcy5faW5zdGFudGlhdGVOb2RlKGNoaWxkSW5kZXgsIGluU2tpbm5pbmdSb290KVxuICAgICAgICAgICAgKVxuICAgICAgICAgICksXG4gICAgXSk7XG5cbiAgICBsZXQgbm9kZU5hbWUgPSBuYW1lO1xuICAgIGlmICghbm9kZU5hbWUgJiYgdHlwZW9mIGluTm9kZU5hbWVPckluZGV4ID09PSAnbnVtYmVyJykge1xuICAgICAgbm9kZU5hbWUgPSBHTFRGQ29udGV4dEZDQy5kZWZhdWx0Tm9kZU5hbWUoaW5Ob2RlTmFtZU9ySW5kZXgpO1xuICAgIH1cblxuICAgIGNvbnN0IG91dE5vZGUgPSBuZXcgTm9kZShub2RlTmFtZSk7XG5cbiAgICAvLyBjYW1lcmFcbiAgICBpZiAoY2FtZXJhICE9PSB1bmRlZmluZWQgJiYgb3B0cz8uaW5jbHVkZUNhbWVyYXMpXG4gICAgICB0aGlzLl9sb2FkQ2FtZXJhKGNhbWVyYSwgb3V0Tm9kZSk7XG5cbiAgICAvLyBtYXRyaXgsIHJvdGF0aW9uLCB0cmFuc2xhdGlvbiwgc2NhbGVcbiAgICBpZiAobWF0cml4KSB7XG4gICAgICBjb25zdCBtYXQ0ID0gTWF0NC5mcm9tQXJyYXkobmV3IE1hdDQoKSwgbWF0cml4KTtcbiAgICAgIG91dE5vZGUubWF0cml4ID0gbWF0NDtcbiAgICB9IGVsc2Uge1xuICAgICAgb3V0Tm9kZS5wb3NpdGlvbi5zZXQodHJhbnNsYXRpb25bMF0sIHRyYW5zbGF0aW9uWzFdLCB0cmFuc2xhdGlvblsyXSk7XG4gICAgICBvdXROb2RlLnNjYWxlLnNldChzY2FsZVswXSwgc2NhbGVbMV0sIHNjYWxlWzJdKTtcbiAgICAgIG91dE5vZGUucm90YXRpb24uc2V0KHJvdGF0aW9uWzBdLCByb3RhdGlvblsxXSwgcm90YXRpb25bMl0sIHJvdGF0aW9uWzNdKTtcbiAgICB9XG5cbiAgICBvdXRDaGlsZHJlbj8uZm9yRWFjaCgoY2hpbGQpID0+IG91dE5vZGUuYWRkQ2hpbGQoY2hpbGQpKTtcblxuICAgIGlmIChvdXRNZXNoTWF0ZXJpYWxTa2luPy5sZW5ndGgpIHtcbiAgICAgIGNvbnN0IFtvdXRNZXNoLCBvdXRNZXNoTWF0ZXJpYWxzLCBvdXRTa2VsZXRvbl0gPSBvdXRNZXNoTWF0ZXJpYWxTa2luO1xuICAgICAgbGV0IHJlbmRlcmVyOiBNZXNoUmVuZGVyZXI7XG4gICAgICBpZiAob3V0U2tlbGV0b24pIHtcbiAgICAgICAgY29uc3Qgc1JlbmRlcmVyID0gb3V0Tm9kZS5hZGRDb21wb25lbnQoU2tpbm5lZE1lc2hSZW5kZXJlcik7XG4gICAgICAgIHNSZW5kZXJlci5za2VsZXRvbiA9IG91dFNrZWxldG9uO1xuICAgICAgICBpZiAoaW5Ta2lubmluZ1Jvb3QpIHNSZW5kZXJlci5za2lubmluZ1Jvb3QgPSBpblNraW5uaW5nUm9vdDtcbiAgICAgICAgcmVuZGVyZXIgPSBzUmVuZGVyZXI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZW5kZXJlciA9IG91dE5vZGUuYWRkQ29tcG9uZW50KE1lc2hSZW5kZXJlcik7IC8vIHN0YXRpYyBtZXNoXG4gICAgICB9XG4gICAgICByZW5kZXJlci5tZXNoID0gb3V0TWVzaDtcbiAgICAgIG91dE1lc2hNYXRlcmlhbHMuZm9yRWFjaCgoeyBtYXRlcmlhbCwgbWFjcm9zIH0sIGkpID0+IHtcbiAgICAgICAgcmVuZGVyZXIuc2V0U2hhcmVkTWF0ZXJpYWwobWF0ZXJpYWwsIGkpO1xuICAgICAgICBpZiAoIW1hY3JvcykgcmV0dXJuO1xuICAgICAgICAvLyBfbG9nZ2VyLmxvZygpPy5vdXQoYHJlY29tcGlsZSBzaGFkZXJzOiBgLCBtYWNyb3MpO1xuICAgICAgICByZW5kZXJlci5nZXRNYXRlcmlhbEluc3RhbmNlKGkpPy5yZWNvbXBpbGVTaGFkZXJzKG1hY3Jvcyk7XG4gICAgICB9KTtcblxuICAgICAgaWYgKHdlaWdodHMpIHtcbiAgICAgICAgY29uc3Qgd2VpZ2h0c0NvcHkgPSBbLi4ud2VpZ2h0c107XG4gICAgICAgIGNvbnN0IG51bVN1Yk1lc2hlcyA9IG91dE1lc2guc3RydWN0Lm1vcnBoPy5zdWJNZXNoTW9ycGhzLmxlbmd0aCB8fCAwO1xuICAgICAgICBmb3IgKGxldCBpID0gMCwgbCA9IG51bVN1Yk1lc2hlczsgaSAhPT0gbDsgKytpKSB7XG4gICAgICAgICAgcmVuZGVyZXIuc2V0V2VpZ2h0cyh3ZWlnaHRzQ29weSwgaSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gUGFyc2VyTWFuYWdlci5nZXQoKS5ydW5Qb3N0RXh0ZW5zaW9uKFxuICAgICAgJ25vZGVzJyxcbiAgICAgIGluRWxlbWVudCxcbiAgICAgIG91dE5vZGUsXG4gICAgICBjdHhcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBfbG9hZENhbWVyYShpbkluZGV4OiBudW1iZXIsIGluVGFyZ2V0Tm9kZTogTm9kZSkge1xuICAgIGNvbnN0IGdsdGZDYW1lcmEgPSB0aGlzLmN0eC5nZXQoJ2NhbWVyYXMnLCBpbkluZGV4KTtcbiAgICBpZiAoIWdsdGZDYW1lcmEpXG4gICAgICB0aHJvdyBTeXNFcnIudGFyZ2V0Tm90Rm91bmQoYGNhbWVyYXNbJHtnbHRmQ2FtZXJhfV0gbm90IGZvdW5kIGApO1xuXG4gICAgY29uc3QgeyBvcnRob2dyYXBoaWMsIHBlcnNwZWN0aXZlLCB0eXBlLCBuYW1lIH0gPSBnbHRmQ2FtZXJhO1xuXG4gICAgY29uc3QgY2FtQ29tID0gaW5UYXJnZXROb2RlLmFkZENvbXBvbmVudChDYW1lcmEpO1xuICAgIGlmIChuYW1lKSBjYW1Db20ubmFtZSA9IG5hbWU7XG5cbiAgICBjYW1Db20uY2xlYXJGbGFncyA9IENhbWVyYS5DbGVhckZsYWcuU0tZQk9YO1xuXG4gICAgc3dpdGNoICh0eXBlKSB7XG4gICAgICBjYXNlICdwZXJzcGVjdGl2ZSc6XG4gICAgICAgIHtcbiAgICAgICAgICBpZiAoIXBlcnNwZWN0aXZlKVxuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBiYWQgY2FtZXJhc1ske2luSW5kZXh9XTogXCIuJHt0eXBlfVwiIG5vdCBmb3VuZGApO1xuICAgICAgICAgIC8vIFRPRE86IGFzcGVjdFJhdGlvID9cbiAgICAgICAgICBjb25zdCB7IGFzcGVjdFJhdGlvLCB5Zm92LCB6ZmFyLCB6bmVhciB9ID0gcGVyc3BlY3RpdmU7XG4gICAgICAgICAgY2FtQ29tLnByb2plY3Rpb24gPSBDYW1lcmEuUHJvamVjdGlvblR5cGUuUEVSU1BFQ1RJVkU7XG4gICAgICAgICAgY2FtQ29tLmZvdiA9IE1hdGgucm91bmQoKHlmb3YgKiAxODApIC8gTWF0aC5QSSk7XG4gICAgICAgICAgY2FtQ29tLm5lYXIgPSB6bmVhcjtcbiAgICAgICAgICBpZiAoemZhciAhPT0gdW5kZWZpbmVkKSBjYW1Db20uZmFyID0gemZhcjtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICBjYXNlICdvcnRob2dyYXBoaWMnOlxuICAgICAgICB7XG4gICAgICAgICAgaWYgKCFvcnRob2dyYXBoaWMpXG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYGJhZCBjYW1lcmFzWyR7aW5JbmRleH1dOiBcIi4ke3R5cGV9XCIgbm90IGZvdW5kLmApO1xuICAgICAgICAgIC8vIFRPRE86IHhtYWcsIHltYWcgP1xuICAgICAgICAgIGNvbnN0IHsgeG1hZywgeW1hZywgemZhciwgem5lYXIgfSA9IG9ydGhvZ3JhcGhpYztcbiAgICAgICAgICBjYW1Db20ucHJvamVjdGlvbiA9IENhbWVyYS5Qcm9qZWN0aW9uVHlwZS5PUlRITztcbiAgICAgICAgICBjYW1Db20ubmVhciA9IHpuZWFyO1xuICAgICAgICAgIGNhbUNvbS5mYXIgPSB6ZmFyO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcblxuICAgICAgZGVmYXVsdDpcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBiYWQgY2FtZXJhc1ske2luSW5kZXh9XTogaW52YWxpZCAgdHlwZSBcIiR7dHlwZX1cImApO1xuICAgIH1cbiAgfVxuXG4gIHByb3RlY3RlZCBfbG9hZE1lc2hNYXRlcmlhbHMoXG4gICAgaW5NZXNoTmFtZU9ySW5kZXg6IHN0cmluZyB8IFJlZ0V4cCB8IG51bWJlclxuICApOiBQcm9taXNlPElNZXNoTWF0ZXJpYWxbXT4ge1xuICAgIGlmICghaXNWYWxpZCh0aGlzLCB0cnVlKSlcbiAgICAgIHJldHVybiBQcm9taXNlLnJlamVjdChcbiAgICAgICAgU3lzRXJyLmNhbGxpbmdEZXN0cm95KGBjYWxsaW5nIGRlc3Ryb3llZCBsb2FkTWVzaE1hdGVyaWFsc2ApXG4gICAgICApO1xuXG4gICAgY29uc3QgeyBjdHggfSA9IHRoaXM7XG4gICAgY29uc3QgaW5FbGVtZW50ID0gY3R4LmdldEluZGV4ZWRFbGVtZW50KCdtZXNoZXMnLCBpbk1lc2hOYW1lT3JJbmRleCk7XG4gICAgaWYgKCFpbkVsZW1lbnQpIHJldHVybiBQcm9taXNlLnJlc29sdmUoW10pO1xuXG4gICAgY29uc3QgeyB2YWx1ZTogZ2x0Zk1lc2ggfSA9IGluRWxlbWVudDtcblxuICAgIHJldHVybiBQcm9taXNlLmFsbChcbiAgICAgIGdsdGZNZXNoLnByaW1pdGl2ZXMubWFwKGFzeW5jICh7IG1hdGVyaWFsLCBhdHRyaWJ1dGVzIH0sIGkpID0+IHtcbiAgICAgICAgY29uc3Qgc3JjTWF0ID1cbiAgICAgICAgICBtYXRlcmlhbCAhPT0gdW5kZWZpbmVkXG4gICAgICAgICAgICA/IGF3YWl0IHRoaXMubG9hZEFzc2V0KCdtYXRlcmlhbHMnLCBtYXRlcmlhbClcbiAgICAgICAgICAgIDogTWF0ZXJpYWxVdGlscy5nZXREZWZhdWx0TWF0ZXJpYWwoKTtcblxuICAgICAgICAvLyBoYXMgdmVydGV4IGNvbG9yID9cbiAgICAgICAgY29uc3QgVVNFX1ZFUlRFWF9DT0xPUiA9IEF0dHJpYnV0ZVV0aWxzLmhhc1ZlcnRleENvbG9yKGF0dHJpYnV0ZXMpO1xuXG4gICAgICAgIC8vIOaYr+WQpuW8gOWQryBkZXJpdmUgbm9ybWFsOlxuICAgICAgICAvLyBjb2NvcyDlvZPliY3mnInov5nkuKrpl67popg6IG1lc2ggYXR0cmlidXRlcyBcIuaciSBub3JtYWwg5pegIHRhbmdlbnRcIiDnmoTmg4XlhrUsIG5vcm1hbE1hcCDph4fmoLfkvJrmnInpl67popguXG4gICAgICAgIC8vIHBicjIg5Yip55SoIFVTRV9BVVRPX0RFUklWRV9UQU5HRU5UIOWuj+S/ruWkjeivpemXrumimC5cbiAgICAgICAgY29uc3QgVVNFX0FVVE9fREVSSVZFX1RBTkdFTlQgPVxuICAgICAgICAgIE1hdGVyaWFsVXRpbHMuaGFzRGVmaW5lZE5vcm1hbE1hcChzcmNNYXQpICYmXG4gICAgICAgICAgQXR0cmlidXRlVXRpbHMuaGFzTm9ybWFsKGF0dHJpYnV0ZXMpICYmXG4gICAgICAgICAgIUF0dHJpYnV0ZVV0aWxzLmhhc1RhbmdlbnQoYXR0cmlidXRlcyk7XG5cbiAgICAgICAgbGV0IG1hY3JvczogcmVuZGVyZXIuTWFjcm9SZWNvcmQgfCB1bmRlZmluZWQgPSB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChVU0VfVkVSVEVYX0NPTE9SIHx8IFVTRV9BVVRPX0RFUklWRV9UQU5HRU5UKSB7XG4gICAgICAgICAgbWFjcm9zID0ge307XG4gICAgICAgICAgVVNFX1ZFUlRFWF9DT0xPUiAmJiAobWFjcm9zLlVTRV9WRVJURVhfQ09MT1IgPSB0cnVlKTtcbiAgICAgICAgICBVU0VfQVVUT19ERVJJVkVfVEFOR0VOVCAmJiAobWFjcm9zLlVTRV9BVVRPX0RFUklWRV9UQU5HRU5UID0gdHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHsgbWF0ZXJpYWw6IHNyY01hdCwgbWFjcm9zIH07XG4gICAgICB9KVxuICAgICk7XG4gIH1cbn1cbiIsImltcG9ydCB7IGFzc2V0TWFuYWdlciwgaXNWYWxpZCwgTm9kZSB9IGZyb20gJ2NjJztcbmltcG9ydCB7IFN5c0VyciB9IGZyb20gJy4vc3lzLWVycic7XG5cbmltcG9ydCB7IEdMVEZBc3NldEludGVybmFsIH0gZnJvbSAnLi9jb3JlL2dsdGYtYXNzZXQtaW50ZXJuYWwnO1xuaW1wb3J0IHsgX2xvZ2dlciB9IGZyb20gJy4vbWlzYy9fbG9nZ2VyJztcbmltcG9ydCB7IEdsb2JhbE9wdGlvbnMsIElHTFRGQXNzZXRPcHRpb25zIH0gZnJvbSAnLi9nbHRmLWFzc2V0LW9wdGlvbnMnO1xuaW1wb3J0IHsgR0xURkFzc2V0Q3JlYXRvclR5cGUgfSBmcm9tICcuL2RlZmluZXMnO1xuaW1wb3J0IHsgR0xURkNvbnRleHRGQ0MgfSBmcm9tICcuL2NvcmUvZ2x0Zi1jb250ZXh0LWZjYyc7XG5cbi8qKlxuICogZ2xURiBhc3NldCBpbnN0YW5jZSwgZXh0ZW5kcyBmcm9tIGBjYy5Bc3NldGAuXG4gKi9cbmV4cG9ydCBjbGFzcyBHTFRGQXNzZXQgZXh0ZW5kcyBHTFRGQXNzZXRJbnRlcm5hbCB7XG4gIC8qKlxuICAgKiAgQWxpYXMgZm9yIGBsb2FkYC5cbiAgICovXG4gIHN0YXRpYyBjcmVhdGUoaW5Vcmw6IHN0cmluZywgaW5PcHRzPzogSUdMVEZBc3NldE9wdGlvbnMpIHtcbiAgICByZXR1cm4gbmV3IFByb21pc2U8R0xURkFzc2V0PigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICBhc3NldE1hbmFnZXIubG9hZFJlbW90ZTxHTFRGQXNzZXQ+KFxuICAgICAgICBpblVybCxcbiAgICAgICAgeyBleHQ6IEdMVEZBc3NldENyZWF0b3JUeXBlLCBvcHRzOiBpbk9wdHMgfSxcbiAgICAgICAgKGVyciwgYXNzZXQpID0+IHtcbiAgICAgICAgICBpZiAoZXJyKSByZXR1cm4gcmVqZWN0KGVycik7XG4gICAgICAgICAgaWYgKCFpc1ZhbGlkKGFzc2V0LCB0cnVlKSkgdGhyb3cgbmV3IEVycm9yKCdCQUQhIFRoaXMgaGFwcGVucyA6LSgnKTtcbiAgICAgICAgICByZXR1cm4gcmVzb2x2ZShhc3NldCk7XG4gICAgICAgIH1cbiAgICAgICk7XG4gICAgfSk7XG4gIH1cblxuICAvKipcbiAgICogTG9hZCBhIHJlbW90ZSBnbHRmL2dsYiB1cmwsIGFuZCByZXR1cm4gYSBgR0xURkFzc2V0YCBpbnN0YW5jZS5cbiAgICpcbiAgICogTk9URVM6XG4gICAqICogRm9yICdzZXBhcmF0ZWQnIGdsdGYgZmlsZSwgb25seSBpbmRleCBmaWxlIChqc29uKSBpcyBsb2FkZWQgYXQgdGhpcyBtb21lbnQuXG4gICAqICogQXMgYEdMVEZBc3NldGAgZXh0ZW5kcyBgY2MuQXNzZXRgLCBtdWx0aXBsZSBjcmVhdGlvbnMgd2l0aCBzYW1lIHVybCBtYXkgc2hhcmUgdGhlIFNBTUUgaW5zdGFuY2UuICggVW5sZXNzIHlvdSBjbGVhcmVkIHRoZSB1bmRlcmx5aW5nIGNhY2hlICggYGFzc2V0TWFuYWdlci5hc3NldHNgICkgKVxuICAgKlxuICAgKiBAcGFyYW0gaW5VcmwgVGhlIHVybCBvZiB0aGUgcmVtb3RlIGdsdGYvZ2xiIGZpbGVcbiAgICogQHBhcmFtIGluT3B0cyAoIE9wdGlvbmFsICkgaW5zdGFuY2Ugb3B0aW9uc1xuICAgKiBAcmV0dXJuc1xuICAgKi9cbiAgc3RhdGljIGxvYWQoaW5Vcmw6IHN0cmluZywgaW5PcHRzPzogSUdMVEZBc3NldE9wdGlvbnMpIHtcbiAgICByZXR1cm4gdGhpcy5jcmVhdGUoaW5VcmwsIGluT3B0cyk7XG4gIH1cblxuICAvKipcbiAgICogT3ZlcndyaXRlIHRoZSBnbG9iYWwgb3B0aW9ucyAoIE9OTFkgYXBwbGllZCBmb3IgZnV0dXJlIGNyZWF0ZSBgR0xURkFzc2V0YCBpbnN0YW5jZXMgKVxuICAgKiBAcGFyYW0gaW5LZXlcbiAgICogQHBhcmFtIGluVmFsdWVcbiAgICovXG4gIHN0YXRpYyBjb25maWc8SyBleHRlbmRzIGtleW9mIElHTFRGQXNzZXRPcHRpb25zPihcbiAgICBpbktleTogSyxcbiAgICBpblZhbHVlOiBJR0xURkFzc2V0T3B0aW9uc1tLXVxuICApIHtcbiAgICBHbG9iYWxPcHRpb25zW2luS2V5XSA9IGluVmFsdWU7XG4gIH1cblxuICBhZGRSZWYoKSB7XG4gICAgc3VwZXIuYWRkUmVmKCk7XG4gICAgLy8gX2xvZ2dlci5lcnJvcigpPy5vdXQoYCsgcmVmOiAke3RoaXMucmVmQ291bnR9OiAke3RoaXMudXVpZH1gKTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIGRlY1JlZihhdXRvUmVsZWFzZT86IGJvb2xlYW4pIHtcbiAgICBzdXBlci5kZWNSZWYoYXV0b1JlbGVhc2UpO1xuICAgIC8vIF9sb2dnZXIuZXJyb3IoKT8ub3V0KGAtIHJlZjogJHt0aGlzLnJlZkNvdW50fTogJHt0aGlzLnV1aWR9YCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICAvKipcbiAgICogKCBCZWZvcmUgcGFyc2luZyApIFByZWxvYWQgYWxsIHN1YiBhc3NldHMgKCAuYmlucywgLmltYWdlcyAuLi4pXG4gICAqIEByZXR1cm5zXG4gICAqL1xuICBwcmVsb2FkQWxsKCkge1xuICAgIHJldHVybiBTeXNFcnIuc3lzRXJyVG9OdWxsKHRoaXMuX3ByZWxvYWRBbGwoKSk7XG4gIH1cblxuICAvKipcbiAgICogIEluc3RhbnRpYXRlIHRoZSB3aG9sZSBnbHRmLnNjZW5lLCByZXR1cm4gYWxsIHBhcnNlZCBub2Rlcy5cbiAgICogQHBhcmFtIGluUm9vdCBUaGUgc2tlbGV0b24gcm9vdC4gKEFsc28gYmVlbiB0cmVhdGVkIGFzIHRoZSBcImNvbnRhaW5lclwiIG5vZGUgaWYgYGluQXV0b0FkZGAgaXMgYHRydWVgIChkZWZhdWx0KSApXG4gICAqIEBwYXJhbSBpbkF1dG9BZGQgV2hldGhlciB0byBhZGQgYWxsIG91dHB1dCBub2RlcyBpbnRvIGBpblJvb3RgLiBEZWZhdWx0IGB0cnVlYC5cbiAgICogQHBhcmFtIGluU2NlbmVJbmRleCBJbmRleCBvZiBnbHRmLnNjZW5lcyB0byBwYXJzZS4gKCBkZWZhdWx0IHJlYWRpbmcgZ2x0Zi5zY2VuZSBvciAwIClcbiAgICogQHJldHVybnNcbiAgICovXG4gIGluc3RhbnRpYXRlU2NlbmUoXG4gICAgaW5Sb290OiBOb2RlLFxuICAgIGluQXV0b0FkZDogYm9vbGVhbiA9IHRydWUsXG4gICAgaW5TY2VuZUluZGV4PzogbnVtYmVyXG4gICkge1xuICAgIHJldHVybiBTeXNFcnIuc3lzRXJyVG9OdWxsKFxuICAgICAgdGhpcy5faW5zdGFudGlhdGVTY2VuZShpblJvb3QsIGluQXV0b0FkZCwgaW5TY2VuZUluZGV4KVxuICAgICk7XG4gIH1cblxuICAvKipcbiAgICogSW5zdGFudGlhdGUgYWxsIG5vZGVzIHdpdGggbmFtZSBtYXRjaC5cbiAgICogQHBhcmFtIGluTm9kZU5hbWVcbiAgICogQHBhcmFtIGluU2tpbm5pbmdSb290XG4gICAqIEByZXR1cm5zXG4gICAqL1xuICBpbnN0YW50aWF0ZU5vZGVzKGluTm9kZU5hbWU6IHN0cmluZyB8IFJlZ0V4cCwgaW5Ta2lubmluZ1Jvb3Q/OiBOb2RlKSB7XG4gICAgcmV0dXJuIFN5c0Vyci5zeXNFcnJUb051bGwoXG4gICAgICB0aGlzLl9pbnN0YW50aWF0ZU5vZGVzKGluTm9kZU5hbWUsIGluU2tpbm5pbmdSb290KVxuICAgICk7XG4gIH1cblxuICAvKipcbiAgICogSW5zdGFudGlhdGUgYSBzaW5nbGUgbm9kZSAod2l0aCBgbWVzaD9gLCBgc2tlbGV0b24/YCwgYG1hdGVyaWFscz9gIC4uLiBhdHRhY2hlZCApLlxuICAgKiBAcGFyYW0gaW5OYW1lT3JJbmRleCBUaGUgaW5kZXggb3IgbmFtZSAoIG9yIFJlZ2V4ICkgdXNlZCB0byBzZWFyY2ggdGhlIHRhcmdldCBub2RlLiBPbmx5IGhhbmRsZSB0aGUgMXN0IG1hdGNoIGlmIG11bHRpcGxlIG1hdGNoZXMgZm91bmQuICggVXNlIGBpbnN0YW50aWF0ZU5vZGVzKC4uLilgIHRvIGdldCB0aGVtIGFsbC4gKVxuICAgKiBAcGFyYW0gaW5Ta2lubmluZ1Jvb3QgVGhlIGBza2lubmluZ1Jvb3RgIGZvciB0aGUgYGNjLlNraW5uZWRNZXNoUmVuZGVyZXJgIGlmIHRoZSB0YXJnZXQgbm9kZSBoYXMgbWVzaCBhbmQgc2tpbi5cbiAgICogQHJldHVybnNcbiAgICovXG4gIGluc3RhbnRpYXRlTm9kZShcbiAgICBpbk5hbWVPckluZGV4OiBzdHJpbmcgfCBSZWdFeHAgfCBudW1iZXIsXG4gICAgaW5Ta2lubmluZ1Jvb3Q/OiBOb2RlXG4gICkge1xuICAgIHJldHVybiBTeXNFcnIuc3lzRXJyVG9OdWxsKFxuICAgICAgdGhpcy5faW5zdGFudGlhdGVOb2RlKGluTmFtZU9ySW5kZXgsIGluU2tpbm5pbmdSb290KVxuICAgICk7XG4gIH1cblxuICAvKipcbiAgICogTG9hZCBhIHNpbmdsZSBtZXNoICggZnJvbSBnbHRmLm1lc2hlcyApXG4gICAqIEBwYXJhbSBpbk5hbWVPckluZGV4IGluZGV4IG9yIG5hbWUgKCBvciBSZWdleCApIG9mIHRoZSB0YXJnZXQgbWVzaC4gT25seSBoYW5kbGUgdGhlIDFzdCBtYXRjaCBpZiBtdWx0aXBsZSBtYXRjaGVzIGZvdW5kLlxuICAgKiBAcmV0dXJuc1xuICAgKi9cbiAgbG9hZE1lc2goaW5OYW1lT3JJbmRleDogc3RyaW5nIHwgUmVnRXhwIHwgbnVtYmVyKSB7XG4gICAgcmV0dXJuIFN5c0Vyci5zeXNFcnJUb051bGwodGhpcy5sb2FkQXNzZXQoJ21lc2hlcycsIGluTmFtZU9ySW5kZXgpKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBMb2FkIG1hdGVyaWFsKHMpIG9uIGEgdGFyZ2V0IG1lc2guXG4gICAqIEBwYXJhbSBpbk1lc2hOYW1lT3JJbmRleCBpbmRleCBvciBuYW1lICggb3IgUmVnZXggKSBvZiB0aGUgdGFyZ2V0IG1lc2guIE9ubHkgaGFuZGxlIHRoZSAxc3QgbWF0Y2ggaWYgbXVsdGlwbGUgbWVzaGVzIGZvdW5kLlxuICAgKiBAcmV0dXJuc1xuICAgKi9cbiAgbG9hZE1lc2hNYXRlcmlhbHMoaW5NZXNoTmFtZU9ySW5kZXg6IHN0cmluZyB8IFJlZ0V4cCB8IG51bWJlcikge1xuICAgIHJldHVybiBTeXNFcnIuc3lzRXJyVG9OdWxsKHRoaXMuX2xvYWRNZXNoTWF0ZXJpYWxzKGluTWVzaE5hbWVPckluZGV4KSk7XG4gIH1cblxuICAvKipcbiAgICogTG9hZCBhIHNpbmdsZSBza2VsZXRvbiAoIGZyb20gZ2x0Zi5za2lucyApXG4gICAqIEBwYXJhbSBpbk5hbWVPckluZGV4IGluZGV4IG9yIG5hbWUgKCBvciBSZWdleCApIG9mIHRoZSB0YXJnZXQgc2tpbi4gT25seSBoYW5kbGUgdGhlIDFzdCBtYXRjaCBpZiBtdWx0aXBsZSBtYXRjaGVzIGZvdW5kLlxuICAgKiBAcmV0dXJuc1xuICAgKi9cbiAgbG9hZFNraW4oaW5OYW1lT3JJbmRleDogc3RyaW5nIHwgUmVnRXhwIHwgbnVtYmVyKSB7XG4gICAgcmV0dXJuIFN5c0Vyci5zeXNFcnJUb051bGwodGhpcy5sb2FkQXNzZXQoJ3NraW5zJywgaW5OYW1lT3JJbmRleCkpO1xuICB9XG5cbiAgLyoqXG4gICAqIExvYWQgYSBzaW5nbGUgYW5pbWF0aW9uQ2xpcCAoZnJvbSBnbHRmLmFuaW1hdGlvbnMgKVxuICAgKiBAcGFyYW0gaW5OYW1lT3JJbmRleCBpbmRleCBvciBuYW1lICggb3IgUmVnZXggKSBvZiB0aGUgdGFyZ2V0IGFuaW1hdGlvbi4gT25seSBoYW5kbGUgdGhlIDFzdCBtYXRjaCBpZiBtdWx0aXBsZSBtYXRjaGVzIGZvdW5kLlxuICAgKiBAcmV0dXJuc1xuICAgKi9cbiAgbG9hZEFuaW1hdGlvbihpbk5hbWVPckluZGV4OiBzdHJpbmcgfCBSZWdFeHAgfCBudW1iZXIpIHtcbiAgICByZXR1cm4gU3lzRXJyLnN5c0VyclRvTnVsbCh0aGlzLmxvYWRBc3NldCgnYW5pbWF0aW9ucycsIGluTmFtZU9ySW5kZXgpKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBMb2FkIGEgc2luZ2xlIG1hdGVyaWFsICggZnJvbSBnbHRmLm1hdGVyaWFscyApXG4gICAqIEBwYXJhbSBpbk5hbWVPckluZGV4IGluZGV4IG9yIG5hbWUgKCBvciBSZWdleCApIG9mIHRoZSB0YXJnZXQgbWF0ZXJpYWwuIE9ubHkgaGFuZGxlIHRoZSAxc3QgbWF0Y2ggaWYgbXVsdGlwbGUgbWF0Y2hlcyBmb3VuZC5cbiAgICogQHJldHVybnNcbiAgICovXG4gIGxvYWRNYXRlcmlhbChpbk5hbWVPckluZGV4OiBzdHJpbmcgfCBSZWdFeHAgfCBudW1iZXIpIHtcbiAgICByZXR1cm4gU3lzRXJyLnN5c0VyclRvTnVsbCh0aGlzLmxvYWRBc3NldCgnbWF0ZXJpYWxzJywgaW5OYW1lT3JJbmRleCkpO1xuICB9XG5cbiAgLyoqXG4gICAqIExvYWQgYSBzaW5nbGUgdGV4dHVyZSAoIGZyb20gZ2x0Zi50ZXh0dXJlcyApXG4gICAqIEBwYXJhbSBpbk5hbWVPckluZGV4IGluZGV4IG9yIG5hbWUgKCBvciBSZWdleCApIG9mIHRoZSB0YXJnZXQgdGV4dHVyZS4gT25seSBoYW5kbGUgdGhlIDFzdCBtYXRjaCBpZiBtdWx0aXBsZSBtYXRjaGVzIGZvdW5kLlxuICAgKiBAcmV0dXJuc1xuICAgKi9cbiAgbG9hZFRleHR1cmUoaW5OYW1lT3JJbmRleDogc3RyaW5nIHwgUmVnRXhwIHwgbnVtYmVyKSB7XG4gICAgcmV0dXJuIFN5c0Vyci5zeXNFcnJUb051bGwodGhpcy5sb2FkQXNzZXQoJ3RleHR1cmVzJywgaW5OYW1lT3JJbmRleCkpO1xuICB9XG5cbiAgLyoqXG4gICAqIExvYWQgYSBzaW5nbGUgaW1hZ2UgKCBmcm9tIGdsdGYuaW1hZ2VzIClcbiAgICogQHBhcmFtIGluTmFtZU9ySW5kZXggaW5kZXggb3IgbmFtZSAoIG9yIFJlZ2V4ICkgb2YgdGhlIHRhcmdldCBpbWFnZS4gT25seSBoYW5kbGUgdGhlIDFzdCBtYXRjaCBpZiBtdWx0aXBsZSBtYXRjaGVzIGZvdW5kLlxuICAgKiBAcmV0dXJuc1xuICAgKi9cbiAgbG9hZEltYWdlKGluTmFtZU9ySW5kZXg6IHN0cmluZyB8IFJlZ0V4cCB8IG51bWJlcikge1xuICAgIHJldHVybiBTeXNFcnIuc3lzRXJyVG9OdWxsKHRoaXMubG9hZEFzc2V0KCdpbWFnZXMnLCBpbk5hbWVPckluZGV4KSk7XG4gIH1cbn1cblxuYXNzZXRNYW5hZ2VyLmZhY3RvcnkucmVnaXN0ZXIoXG4gIEdMVEZBc3NldENyZWF0b3JUeXBlLFxuICAoXG4gICAgaWQ6IHN0cmluZyxcbiAgICBkYXRhOiBhbnksXG4gICAgb3B0aW9uczogUmVjb3JkPHN0cmluZywgYW55PixcbiAgICBvbkNvbXBsZXRlOiAoZXJyOiBFcnJvciB8IG51bGwsIGRhdGE/OiBhbnkpID0+IHZvaWRcbiAgKSA9PiB7XG4gICAgY29uc3QgeyBvcHRzIH0gPSBvcHRpb25zO1xuICAgIHRyeSB7XG4gICAgICAvLyDlvZPliY3kvp3otZbkuoYgaWQg5pivIGdsdGYgdXJsICggMy44LjMg5oiQ56uLIClcbiAgICAgIGNvbnN0IGN0eCA9IEdMVEZDb250ZXh0RkNDLmZyb21SYXcoR0xURkNvbnRleHRGQ0MsIGRhdGEsIGlkKTtcbiAgICAgIGNvbnN0IG91dCA9IG5ldyBHTFRGQXNzZXQoY3R4LCBvcHRzKTtcbiAgICAgIHJldHVybiBvbkNvbXBsZXRlKG51bGwsIG91dCk7XG4gICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICByZXR1cm4gb25Db21wbGV0ZShlcnIgYXMgRXJyb3IpO1xuICAgIH1cbiAgfVxuKTtcblxuYXNzZXRNYW5hZ2VyLmRvd25sb2FkZXIucmVnaXN0ZXIoXG4gIEdMVEZBc3NldENyZWF0b3JUeXBlLFxuICAodXJsLCBvcHRpb25zLCBvbkNvbXBsZXRlKSA9PlxuICAgIGFzc2V0TWFuYWdlci5kb3dubG9hZGVyLmRvd25sb2FkKHVybCwgdXJsLCAnLmJpbmFyeScsIG9wdGlvbnMsIG9uQ29tcGxldGUpXG4pO1xuIiwiaW1wb3J0IHsgVkVSU0lPTiBhcyBMSUJfVkVSU0lPTiB9IGZyb20gJ2xpYi1nbHRmJztcblxuY29uc3QgVkVSU0lPTiA9IGBbVklde3ZlcnNpb259Wy9WSV1gO1xuY29uc3QgTEFTVF9VUERBVEUgPSBgW1ZJXXtkYXRlfVsvVkldYDtcbmNvbnN0IEZVTExfVkVSU0lPTiA9IGBjb2Nvcy1nbHRmQCR7VkVSU0lPTn0obGliLWdsdGZAJHtMSUJfVkVSU0lPTn0pYDtcblxuZXhwb3J0IHsgVkVSU0lPTiwgTEFTVF9VUERBVEUsIEZVTExfVkVSU0lPTiB9O1xuXG4vLyByZWdpc3RlciBwYXJzZXJzIChkZWZhdWx0cylcbmV4cG9ydCB7IFNraW5QYXJzZXIgfSBmcm9tICcuL2J1aWx0aW4vcGFyc2Vycy9wYXJzZXIuc2tpbic7XG5leHBvcnQgeyBBbmltYXRpb25QYXJzZXIgfSBmcm9tICcuL2J1aWx0aW4vcGFyc2Vycy9wYXJzZXIuYW5pbWF0aW9uJztcbmV4cG9ydCB7IE1lc2hQYXJzZXIgfSBmcm9tICcuL2J1aWx0aW4vcGFyc2Vycy9wYXJzZXIubWVzaCc7XG5leHBvcnQgeyBQQlJNYXRlcmlhbFBhcnNlciB9IGZyb20gJy4vYnVpbHRpbi9wYXJzZXJzL3BhcnNlci5tYXRlcmlhbCc7XG5leHBvcnQgeyBUZXh0dXJlUGFyc2VyIH0gZnJvbSAnLi9idWlsdGluL3BhcnNlcnMvcGFyc2VyLnRleHR1cmUnO1xuZXhwb3J0IHsgSW1hZ2VQYXJzZXIgfSBmcm9tICcuL2J1aWx0aW4vcGFyc2Vycy9wYXJzZXIuaW1hZ2UnO1xuZXhwb3J0IHsgQnVmZmVyVmlld1BhcnNlciB9IGZyb20gJy4vYnVpbHRpbi9wYXJzZXJzL3BhcnNlci5idWZmZXJWaWV3JztcbmV4cG9ydCB7IEFjY2Vzc29yUGFyc2VyIH0gZnJvbSAnLi9idWlsdGluL3BhcnNlcnMvcGFyc2VyLmFjY2Vzc29yJztcbmV4cG9ydCB7IEJ1ZmZlclBhcnNlciB9IGZyb20gJy4vYnVpbHRpbi9wYXJzZXJzL3BhcnNlci5idWZmZXInO1xuXG4vLyByZWdpc3RlciBleHRlbnNpb25zXG5leHBvcnQgeyBLSFJNYXRlcmlhbHNVbmxpdCB9IGZyb20gJy4vYnVpbHRpbi9leHRlbnNpb25zL2NyZWF0b3IuS0hSX21hdGVyaWFsc191bmxpdCc7XG5leHBvcnQgeyBFWFRUZXh0dXJlV2VicCB9IGZyb20gJy4vYnVpbHRpbi9leHRlbnNpb25zL2NyZWF0b3IuRVhUX3RleHR1cmVfd2VicCc7XG5leHBvcnQgeyBLSFJUZXh0dXJlVHJhbnNmb3JtIH0gZnJvbSAnLi9idWlsdGluL2V4dGVuc2lvbnMvcG9zdC5LSFJfdGV4dHVyZV90cmFuc2Zvcm0nO1xuZXhwb3J0IHsgS0hSTWF0ZXJpYWxzRW1pc3NpdmVTdHJlbmd0aCB9IGZyb20gJy4vYnVpbHRpbi9leHRlbnNpb25zL3Bvc3QuS0hSX21hdGVyaWFsc19lbWlzc2l2ZV9zdHJlbmd0aCc7XG5leHBvcnQgeyBLSFJMaWdodHNQdW5jdHVhbCB9IGZyb20gJy4vYnVpbHRpbi9leHRlbnNpb25zL3Bvc3QuS0hSX2xpZ2h0c19wdW5jdHVhbCc7XG5cbmV4cG9ydCB7IElHTFRGQXNzZXRPcHRpb25zIH0gZnJvbSAnLi9nbHRmLWFzc2V0LW9wdGlvbnMnO1xuZXhwb3J0IHsgR0xURkFzc2V0IH0gZnJvbSAnLi9nbHRmLWFzc2V0JztcbmV4cG9ydCB7IEdMVEZBc3NldENvcmUgfSBmcm9tICcuL2NvcmUvZ2x0Zi1hc3NldC1jb3JlJztcblxuZXhwb3J0IHsgQWJzdHJhY3RQYXJzZXIsIEVQYXJzZXJUeXBlIH0gZnJvbSAnLi9jb3JlL2RhdGEtcGFyc2UvYWJzdHJhY3QtcGFyc2VyJztcblxuLyoqIGRhdGEgY3JlYXRvciAqL1xuZXhwb3J0IHtcbiAgRGF0YUNyZWF0b3IsXG4gIEZhY3RvcnlQcm94eUNyZWF0b3IsXG59IGZyb20gJy4vY29yZS9kYXRhLXBhcnNlL2RhdGEtY3JlYXRvcic7XG5cbi8qKiBwb3N0IGV4dGVuc2lvbiAqL1xuZXhwb3J0IHtcbiAgUG9zdEV4dGVuc2lvbixcbiAgRVBvc3RFeHRlbnNpb25TdHJhdGVneSxcbn0gZnJvbSAnLi9jb3JlL2RhdGEtcGFyc2UvcG9zdC1leHRlbnNpb24nO1xuXG4vKiogZXh0ZW5zaW9uIHVzZWQgb3duZXIgcGFyYW0gKGludGVyZmFjZSkgKi9cbmV4cG9ydCB7IElHTFRGQXNzZXQgfSBmcm9tICcuL2NvcmUvZ2x0Zi1hc3NldC1pJztcbmV4cG9ydCB7IEdMVEZDb250ZXh0RkNDLCBFRXh0ZW5zaW9uRmxhZyB9IGZyb20gJy4vY29yZS9nbHRmLWNvbnRleHQtZmNjJztcblxuLyoqIGRlY29yYXRvciAqL1xuZXhwb3J0IHtcbiAgcmVnaXN0ZXJDcmVhdG9yLFxuICByZWdpc3RlclBvc3RFeHRlbnNpb24sXG4gIFBhcnNlck1hbmFnZXIsXG59IGZyb20gJy4vY29yZS9kYXRhLXBhcnNlL3BhcnNlci1tYW5hZ2VyJztcblxuLyoqIGRlYnVnIHVzZSAqL1xuZXhwb3J0IHsgX2xvZ2dlciwgRUxvZ1R5cGUgfSBmcm9tICcuL21pc2MvX2xvZ2dlcic7XG4iXSwibmFtZXMiOlsiTElCX1ZFUlNJT04iXSwibWFwcGluZ3MiOiI7OztBQUFBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBc0NBO0FBQ08sU0FBUyxVQUFVLENBQUMsVUFBVSxFQUFFLE1BQU0sRUFBRSxHQUFHLEVBQUUsSUFBSSxFQUFFO0FBQzFELElBQUksSUFBSSxDQUFDLEdBQUcsU0FBUyxDQUFDLE1BQU0sRUFBRSxDQUFDLEdBQUcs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QUVEOzs7O0FBSUc7QUFDSCxJQUFBLFdBQVcsQ0FBQyxhQUF1QyxFQUFBO0FBQ2pELFFBQUEsT0FBTyxNQUFNLENBQUMsWUFBWSxDQUFDLElBQUksQ0FBQyxTQUFTLENBQUMsVUFBVSxFQUFFLGFBQWEsQ0FBQyxDQUFDLENBQUM7S0FDdkU7QUFFRDs7OztBQUlHO0FBQ0gsSUFBQSxTQUFTLENBQUMsYUFBdUMsRUFBQTtBQUMvQyxRQUFBLE9BQU8sTUFBTSxDQUFDLFlBQVksQ0FBQyxJQUFJLENBQUMsU0FBUyxDQUFDLFFBQVEsRUFBRSxhQUFhLENBQUMsQ0FBQyxDQUFDO0tBQ3JFO0FBQ0YsQ0FBQTtBQUVELFlBQVksQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUMzQixvQkFBb0IsRUFDcEIsQ0FDRSxFQUFVLEVBQ1YsSUFBUyxFQUNULE9BQTRCLEVBQzVCLFVBQW1ELEtBQ2pEO0FBQ0YsSUFBQSxNQUFNLEVBQUUsSUFBSSxFQUFFLEdBQUcsT0FBTyxDQUFDO0FBQ3pCLElBQUEsSUFBSTs7QUFFRixRQUFBLE1BQU0sR0FBRyxHQUFHLGNBQWMsQ0FBQyxPQUFPLENBQUMsY0FBYyxFQUFFLElBQUksRUFBRSxFQUFFLENBQUMsQ0FBQztRQUM3RCxNQUFNLEdBQUcsR0FBRyxJQUFJLFNBQVMsQ0FBQyxHQUFHLEVBQUUsSUFBSSxDQUFDLENBQUM7QUFDckMsUUFBQSxPQUFPLFVBQVUsQ0FBQyxJQUFJLEVBQUUsR0FBRyxDQUFDLENBQUM7S0FDOUI7SUFBQyxPQUFPLEdBQUcsRUFBRTtBQUNaLFFBQUEsT0FBTyxVQUFVLENBQUMsR0FBWSxDQUFDLENBQUM7S0FDakM7QUFDSCxDQUFDLENBQ0YsQ0FBQztBQUVGLFlBQVksQ0FBQyxVQUFVLENBQUMsUUFBUSxDQUM5QixvQkFBb0IsRUFDcEIsQ0FBQyxHQUFHLEVBQUUsT0FBTyxFQUFFLFVBQVUsS0FDdkIsWUFBWSxDQUFDLFVBQVUsQ0FBQyxRQUFRLENBQUMsR0FBRyxFQUFFLEdBQUcsRUFBRSxTQUFTLEVBQUUsT0FBTyxFQUFFLFVBQVUsQ0FBQyxDQUM3RTs7QUMvTUssTUFBQSxPQUFPLEdBQUcsQ0FBQSxrQkFBQSxFQUFxQjtBQUMvQixNQUFBLFdBQVcsR0FBRyxDQUFBLGVBQUEsRUFBa0I7QUFDdEMsTUFBTSxZQUFZLEdBQUcsQ0FBQSxXQUFBLEVBQWMsT0FBTyxDQUFhLFVBQUEsRUFBQUEsU0FBVzs7OzsiLCJ4X2dvb2dsZV9pZ25vcmVMaXN0IjpbMF19
