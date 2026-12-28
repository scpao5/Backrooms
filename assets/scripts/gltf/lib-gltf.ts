// @ts-nocheck
/* Version: 1.0.0 - January 20, 2025 15:35:10 */
/** @ready */
var EAccessorComponentType;
(function (EAccessorComponentType) {
    /**
     * Byte
     */
    EAccessorComponentType[EAccessorComponentType["BYTE"] = 5120] = "BYTE";
    /**
     * Unsigned Byte
     */
    EAccessorComponentType[EAccessorComponentType["UNSIGNED_BYTE"] = 5121] = "UNSIGNED_BYTE";
    /**
     * Short
     */
    EAccessorComponentType[EAccessorComponentType["SHORT"] = 5122] = "SHORT";
    /**
     * Unsigned Short
     */
    EAccessorComponentType[EAccessorComponentType["UNSIGNED_SHORT"] = 5123] = "UNSIGNED_SHORT";
    /**
     * Unsigned Int
     */
    EAccessorComponentType[EAccessorComponentType["UNSIGNED_INT"] = 5125] = "UNSIGNED_INT";
    /**
     * Float
     */
    EAccessorComponentType[EAccessorComponentType["FLOAT"] = 5126] = "FLOAT";
})(EAccessorComponentType || (EAccessorComponentType = {}));

var EAccessorType;
(function (EAccessorType) {
    /**
     * Scalar
     */
    EAccessorType["SCALAR"] = "SCALAR";
    /**
     * Vector2
     */
    EAccessorType["VEC2"] = "VEC2";
    /**
     * Vector3
     */
    EAccessorType["VEC3"] = "VEC3";
    /**
     * Vector4
     */
    EAccessorType["VEC4"] = "VEC4";
    /**
     * Matrix2x2
     */
    EAccessorType["MAT2"] = "MAT2";
    /**
     * Matrix3x3
     */
    EAccessorType["MAT3"] = "MAT3";
    /**
     * Matrix4x4
     */
    EAccessorType["MAT4"] = "MAT4";
})(EAccessorType || (EAccessorType = {}));

/**
 * static helper for gltf operations
 */
class GLTF {
    /**
     * 输入一个json, 检查  `.asset.version` 是否大于等于2小于3.
     * 如果是: 返回`IGLTF`;
     * 否则返回 `undefined`.
     * @param inJson
     * @returns
     */
    static validateJson(inJson) {
        const asset = inJson?.asset || undefined;
        const version = asset?.version || undefined;
        const gltfVersion = parseFloat(version);
        return gltfVersion >= 2 && gltfVersion < 3 ? inJson : undefined;
    }
    static getComponentTypedArray(inComponentType) {
        switch (inComponentType) {
            case EAccessorComponentType.BYTE:
                return Int8Array;
            case EAccessorComponentType.UNSIGNED_BYTE:
                return Uint8Array;
            case EAccessorComponentType.SHORT:
                return Int16Array;
            case EAccessorComponentType.UNSIGNED_SHORT:
                return Uint16Array;
            case EAccessorComponentType.UNSIGNED_INT:
                return Uint32Array;
            case EAccessorComponentType.FLOAT:
                return Float32Array;
            default:
                throw new Error(`getComponentTypedArray: invalid accessor componentType: ${inComponentType}`);
        }
    }
    static getNumComponents(inAccessorType) {
        switch (inAccessorType) {
            case EAccessorType.SCALAR:
                return 1;
            case EAccessorType.VEC2:
                return 2;
            case EAccessorType.VEC3:
                return 3;
            case EAccessorType.VEC4:
                return 4;
            case EAccessorType.MAT2:
                return 4;
            case EAccessorType.MAT3:
                return 9;
            case EAccessorType.MAT4:
                return 16;
            default:
                throw new Error(`getNumComponents: invalid accessor type: ${inAccessorType}`);
        }
    }
    static getAccessorElementSize(inAccessorOrType, inComponentType) {
        let aType;
        let aComponentType;
        if (typeof inAccessorOrType === 'object') {
            aType = inAccessorOrType.type;
            aComponentType = inAccessorOrType.componentType;
        }
        else {
            aType = inAccessorOrType;
            aComponentType = inComponentType;
        }
        if (aComponentType === undefined)
            throw new Error('invalid args: inComponentType undefined...');
        const dataType = GLTF.getComponentTypedArray(aComponentType);
        const nComponents = GLTF.getNumComponents(aType);
        return dataType.BYTES_PER_ELEMENT * nComponents;
    }
}

const _matchName = (inItem, inMatch) => {
    const { name } = inItem;
    if (!name)
        return false;
    return name === inMatch || (inMatch instanceof RegExp && inMatch.test(name));
};
/** 基本文档操作器 */
class ArrayRecordContext {
    /** the optional name */
    name;
    _doc;
    /** mark modified */
    isDirty = false;
    constructor(inDoc, inName) {
        this._doc = inDoc;
        this.name = inName;
    }
    get doc() {
        return this._doc;
    }
    get _internalDoc() {
        return this._doc;
    }
    getIndexedElement(inKey, inIndexOrName) {
        const { _internalDoc } = this;
        const array = _internalDoc[inKey];
        if (!array)
            return undefined;
        if (typeof inIndexOrName === 'number') {
            const value = array[inIndexOrName];
            return value
                ? {
                    value,
                    index: inIndexOrName,
                }
                : undefined;
        }
        for (let i = 0, l = array.length; i !== l; ++i) {
            const value = array[i];
            if (!_matchName(value, inIndexOrName))
                continue;
            return { value, index: i };
        }
        return undefined;
    }
    /**
     * get an element via index or name. return `undefined` if not found ( or index out of range ).
     * if the input is a name string or regex, return the first match only.
     */
    get(inKey, inIndexOrName) {
        const { _internalDoc } = this;
        const array = _internalDoc[inKey];
        if (!array)
            return undefined;
        if (typeof inIndexOrName === 'number')
            return array[inIndexOrName];
        for (const item of array) {
            if (_matchName(item, inIndexOrName))
                return item;
        }
        return undefined;
    }
    /** get all matched elements. */
    getAll(inKey, inMatchName, out) {
        const { _internalDoc } = this;
        const array = _internalDoc[inKey];
        if (!out)
            out = [];
        array?.forEach((item) => {
            if (_matchName(item, inMatchName))
                out.push(item);
        });
        return out;
    }
    /** get the index of the first match, or -1 if no match found. */
    getIndex(inKey, inMatchName) {
        const { _internalDoc } = this;
        const array = _internalDoc[inKey];
        if (!array)
            return -1;
        for (let i = 0, l = array.length; i !== l; ++i) {
            const item = array[i];
            if (_matchName(item, inMatchName))
                return i;
        }
        return -1;
    }
    /** get all matched indices. */
    getIndices(inKey, inMatchName, out) {
        const { _internalDoc } = this;
        const array = _internalDoc[inKey];
        if (!out)
            out = [];
        array?.forEach((item, i) => {
            if (_matchName(item, inMatchName))
                out.push(i);
        });
        return out;
    }
    /**
     * 修改某元素的值. 成功修改返回 true; 否则 false.
     * @deprecated
     */
    set(inKey, inIndex, inItemProperty, inValue) {
        const { _internalDoc } = this;
        const array = _internalDoc[inKey];
        const targetItem = array?.[inIndex];
        if (!targetItem)
            return false;
        targetItem[inItemProperty] = inValue;
        this.isDirty = true;
        return true;
    }
    /**
     * 添加一个新元素, 返回新元素 index.
     * @param inKey
     * @param inValue
     * @returns
     */
    add(inKey, inValue) {
        this.isDirty = true;
        const { _internalDoc } = this;
        let array = _internalDoc[inKey];
        if (!array) {
            _internalDoc[inKey] = [inValue];
            return 0;
        }
        return array.push(inValue) - 1;
    }
}

const GLBConstants = {
    magic: 0x46546c67,
    headLen: 12,
    chunkType: {
        json: 0x4e4f534a,
        bin: 0x004e4942,
    },
};
class GLTFContextCore extends ArrayRecordContext {
    url;
    _cache = {};
    constructor(inGLTF, inUrl, inName) {
        super(inGLTF, inName);
        this.url = inUrl;
    }
    /**
     * Create a `GLTFContext` instance via raw data. \
     * CAUTION: this function is SYNC and may directly throw errors,
     * be sure to call it within a try-cache!
     */
    static fromRaw(inClass, inRaw, inUrl, inName) {
        let json;
        const parsedBuffers = [];
        // check if glb or gltf
        const view = new DataView(inRaw);
        const magic = view.getUint32(0, true);
        // for glb (future), parsed buffers.
        if (magic === GLBConstants.magic) {
            /**
             * | 12-byte header --------> | chunk0 ( json ) ------------------> | chunk1 ( buffer 0 ) --------------> |
             * +                          +                                     +                                     +
             * | magic | version | length | chunkLength | chunkType | chunkData | chunkLength | chunkType | chunkData |
             * | 4     | 4       | 4      | 4           | 4         | 4         | 4           | 4         | 4         |
             */
            const headLen = view.getUint32(8, true);
            // parse json
            const chunk0Type = view.getUint32(16, true);
            if (chunk0Type !== GLBConstants.chunkType.json)
                throw new Error('invalid glb: chunk0 is not a json type');
            const chunk0Len = view.getUint32(12, true);
            if (!chunk0Len)
                throw new Error('invalid glb: length of chunk0 is 0');
            const jsonArray = new Uint8Array(inRaw, 20, chunk0Len);
            json = JSON.parse(new TextDecoder(undefined, { fatal: true }).decode(jsonArray));
            // console.log('json: ', json);
            // parse bin(s)
            let binOffset = 20 + chunk0Len;
            let bIndex = 0;
            while (binOffset < headLen) {
                const chunkLength = view.getUint32(binOffset, true);
                const chunkType = view.getUint32(binOffset + 4, true);
                binOffset += 8;
                if (chunkType === GLBConstants.chunkType.bin) {
                    const buffer = inRaw.slice(binOffset, binOffset + chunkLength);
                    parsedBuffers[bIndex] = buffer;
                }
                else {
                    console.warn(`chunk for buffer[${bIndex}] is not a bin`);
                }
                bIndex++;
                binOffset += chunkLength;
            }
        }
        else {
            // gltf
            json = JSON.parse(new TextDecoder(undefined, { fatal: true }).decode(inRaw));
        }
        // validate version
        const gltf = GLTF.validateJson(json);
        if (!gltf)
            throw new Error(`invalid gltf json: ${json}`);
        const ctx = new inClass(gltf, inUrl, inName);
        parsedBuffers.forEach((ab, i) => ab && ctx._addCache('buffers', i, Promise.resolve(ab)));
        return ctx;
    }
    /**
     * node 默认命名规则: 对于动画相关(path相关)逻辑, 名字是必须的. 当前对参与该逻辑但缺少名字的 node 会自动走这个规则补一个名字.
     * @param inIndex
     * @returns
     */
    static defaultNodeName(inIndex) {
        return `node_${inIndex}`;
    }
    /**
     * Find the parent index of the given node, or return `-1` if not found.
     */
    parentIndex(inIndex) {
        const { nodes } = this.doc;
        if (!nodes)
            return -1;
        for (let i = 0, l = nodes.length; i !== l; ++i) {
            const { children } = nodes[i];
            if (!children || children.indexOf(inIndex) === -1)
                continue;
            return i;
        }
        return -1;
    }
    /**
     * Find the hierarchy path (string) of the given node, or return `undefined` if no valid path found.
     */
    nodePath(inIndex) {
        const graphPath = this.sceneGraphPath(inIndex);
        const path = [];
        for (const nodeIndex of graphPath) {
            const nName = this.get('nodes', nodeIndex)?.name ||
                GLTFContextCore.defaultNodeName(nodeIndex);
            path.push(nName);
        }
        return path.length ? path.join('/') : undefined;
    }
    /**
     * Return hierarchy of the given node, represented as an array of node indices.
     * @param inIndex
     * @returns
     */
    sceneGraphPath(inIndex) {
        const out = [];
        while (inIndex >= 0) {
            out.push(inIndex);
            inIndex = this.parentIndex(inIndex);
        }
        return out.reverse();
    }
    /**
     * Find the target node index for the given hierarchy path, or return `-1` if not found.
     * @param inNodePath
     * @returns
     */
    targeting(inNodePath) {
        const pathArray = inNodePath?.split('/') || [];
        const { scenes } = this.doc;
        const searchChildren = [];
        scenes?.forEach((scene) => {
            const { nodes: rootNodes } = scene;
            rootNodes && searchChildren.push(...rootNodes);
        });
        // TODO: performance
        let findIndex = -1;
        for (const name of pathArray) {
            findIndex = -1;
            for (const nodeIndex of searchChildren) {
                const node = this.get('nodes', nodeIndex);
                if (node?.name !== name)
                    continue;
                findIndex = nodeIndex;
                searchChildren.length = 0;
                node.children && searchChildren.push(...node.children);
                break;
            }
            if (findIndex === -1)
                return -1;
        }
        return findIndex;
    }
    getCache(inKey, inIndex) {
        const { _cache } = this;
        const map = _cache[inKey];
        return map?.get(inIndex);
    }
    /**
     * @internal
     */
    _addCache(inKey, inIndex, inValue) {
        const { _cache } = this;
        const map = _cache[inKey] || new Map();
        _cache[inKey] = map;
        map.set(inIndex, inValue);
        return inValue;
    }
    /**
     * @internal
     */
    _deleteCache(inKey, inIndex) {
        return this._cache[inKey]?.delete(inIndex) || false;
    }
}

class Helper {
    static toDataUrl(inUrl) {
        const exec = /^data:(.+?);base64,/.exec(inUrl);
        if (!exec)
            return null;
        return inUrl.substring(exec[0].length);
    }
}

class GLTFContext extends GLTFContextCore {
    /**
     * @internal
     */
    _info = {
        loadCount: {
            buffers: 0,
            bufferViews: 0,
            accessors: 0,
        },
    };
    /**
     * Fetch a gltf file (via url), then return a new `GLTFContext` instance.
     * throw Error if fetching failed or parsing invalid.
     * @param inUrl
     * @param inName
     * @returns
     */
    static async create(inUrl, inName) {
        return fetch(inUrl).then(async (res) => {
            const ab = await res.arrayBuffer();
            const url = res.url; // use res.url, it's absolute.
            return this.fromRaw(GLTFContext, ab, url, inName);
        });
    }
    async loadBuffer(inNameOrIndex) {
        const inElement = this._getElementOrErr('buffers', inNameOrIndex);
        const { index, value } = inElement;
        const cache = this.getCache('buffers', index);
        if (cache)
            return cache;
        // load new
        const { uri } = value;
        if (!uri)
            throw new Error(`invalid buffers: no uri...`);
        const dataUrl = Helper.toDataUrl(uri);
        if (dataUrl)
            throw new Error('TODO: base64 url...');
        this._info.loadCount.buffers++;
        const newCache = fetch(this.resolveSubUrl(uri))
            .then((res) => res.arrayBuffer())
            .catch((err) => {
            this._deleteCache('buffers', index);
            throw err;
        });
        // add to cache
        this._addCache('buffers', index, newCache);
        return newCache;
    }
    async loadBufferView(inNameOrIndex) {
        const inElement = this._getElementOrErr('bufferViews', inNameOrIndex);
        const { index, value } = inElement;
        const cache = this.getCache('bufferViews', index);
        if (cache)
            return cache;
        this._info.loadCount.bufferViews++;
        const newCache = this.loadBuffer(value.buffer)
            .then((ab) => {
            const { byteLength, byteOffset = 0, byteStride, target, name } = value;
            const data = new Uint8Array(ab, byteOffset, byteLength);
            return { data, byteStride, target, name };
        })
            .catch((err) => {
            this._deleteCache('bufferViews', index);
            throw err;
        });
        this._addCache('bufferViews', index, newCache);
        return newCache;
    }
    async loadAccessor(inNameOrIndex) {
        const inElement = this._getElementOrErr('accessors', inNameOrIndex);
        const { index, value } = inElement;
        const cache = this.getCache('accessors', index);
        if (cache)
            return cache;
        this._info.loadCount.accessors++;
        const newCache = new Promise(async (resolve) => {
            const { bufferView: bufferViewIndex, byteOffset: aByteOffset = 0, componentType, type: aType, count: aCount, normalized, min, max, sparse, } = value;
            const dataType = GLTF.getComponentTypedArray(componentType);
            const nComponents = GLTF.getNumComponents(aType);
            const elementSize = dataType.BYTES_PER_ELEMENT * nComponents;
            let outData;
            if (bufferViewIndex !== undefined) {
                const bufferViewData = await this.loadBufferView(bufferViewIndex);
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
                console.log(`parse accessor[${index}]: new empty`);
                outData = new dataType(aCount * nComponents);
            }
            if (sparse)
                outData = await this._parseSparse(sparse, outData, componentType);
            return resolve({ data: outData, min, max, normalized });
        }).catch((err) => {
            this._deleteCache('accessors', index);
            throw err;
        });
        this._addCache('accessors', index, newCache);
        return newCache;
    }
    async _parseSparse(inSparse, inData, inBaseComponentType) {
        const { count, indices: { bufferView: iBufferViewIndex, componentType: iComponentType, byteOffset: iByteOffset = 0, }, values: { bufferView: vBufferViewIndex, byteOffset: vByteOffset = 0 }, } = inSparse;
        const [{ data: iData }, { data: vData }] = await Promise.all([
            this.loadBufferView(iBufferViewIndex),
            this.loadBufferView(vBufferViewIndex),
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
    _getElementOrErr(inKey, inNameOrIndex) {
        const inElement = this.getIndexedElement(inKey, inNameOrIndex);
        if (!inElement)
            throw new Error(`${inKey}[${inNameOrIndex}] not found`);
        return inElement;
    }
    resolveSubUrl(inUrl) {
        return new URL(inUrl, this.url).toString();
    }
}

var ESamplerFilter;
(function (ESamplerFilter) {
    ESamplerFilter[ESamplerFilter["NEAREST"] = 9728] = "NEAREST";
    ESamplerFilter[ESamplerFilter["LINEAR"] = 9729] = "LINEAR";
    ESamplerFilter[ESamplerFilter["NEAREST_MIPMAP_NEAREST"] = 9984] = "NEAREST_MIPMAP_NEAREST";
    ESamplerFilter[ESamplerFilter["LINEAR_MIPMAP_NEAREST"] = 9985] = "LINEAR_MIPMAP_NEAREST";
    ESamplerFilter[ESamplerFilter["NEAREST_MIPMAP_LINEAR"] = 9986] = "NEAREST_MIPMAP_LINEAR";
    ESamplerFilter[ESamplerFilter["LINEAR_MIPMAP_LINEAR"] = 9987] = "LINEAR_MIPMAP_LINEAR";
})(ESamplerFilter || (ESamplerFilter = {}));
var ESamplerWrap;
(function (ESamplerWrap) {
    ESamplerWrap[ESamplerWrap["CLAMP_TO_EDGE"] = 33071] = "CLAMP_TO_EDGE";
    ESamplerWrap[ESamplerWrap["MIRRORED_REPEAT"] = 33648] = "MIRRORED_REPEAT";
    ESamplerWrap[ESamplerWrap["REPEAT"] = 10497] = "REPEAT";
})(ESamplerWrap || (ESamplerWrap = {}));

const VERSION = `1.0.0`;
const LAST_UPDATE = `January 20, 2025 15:35:10`;

export { EAccessorComponentType, EAccessorType, ESamplerFilter, ESamplerWrap, GLTF, GLTFContext, GLTFContextCore, LAST_UPDATE, VERSION };
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VzIjpbIi4uL3NyYy9nbHRmMi4wL2FjY2Vzc29yLmNvbXBvbmVudFR5cGUudHMiLCIuLi9zcmMvZ2x0ZjIuMC9hY2Nlc3Nvci50eXBlLnRzIiwiLi4vc3JjL21pc2MvZ2x0Zi50cyIsIi4uL3NyYy9jb250ZXh0L2FycmF5LXJlY29yZC1jb250ZXh0LnRzIiwiLi4vc3JjL2NvbnRleHQvZ2x0Zi1jb250ZXh0LWNvcmUudHMiLCIuLi9zcmMvbWlzYy9oZWxwZXIudHMiLCIuLi9zcmMvY29udGV4dC9nbHRmLWNvbnRleHQudHMiLCIuLi9zcmMvZ2x0ZjIuMC9zYW1wbGVyLnRzIiwiLi4vc3JjL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKiBAcmVhZHkgKi9cbmV4cG9ydCBlbnVtIEVBY2Nlc3NvckNvbXBvbmVudFR5cGUge1xuICAvKipcbiAgICogQnl0ZVxuICAgKi9cbiAgQllURSA9IDUxMjAsXG4gIC8qKlxuICAgKiBVbnNpZ25lZCBCeXRlXG4gICAqL1xuICBVTlNJR05FRF9CWVRFID0gNTEyMSxcbiAgLyoqXG4gICAqIFNob3J0XG4gICAqL1xuICBTSE9SVCA9IDUxMjIsXG4gIC8qKlxuICAgKiBVbnNpZ25lZCBTaG9ydFxuICAgKi9cbiAgVU5TSUdORURfU0hPUlQgPSA1MTIzLFxuICAvKipcbiAgICogVW5zaWduZWQgSW50XG4gICAqL1xuICBVTlNJR05FRF9JTlQgPSA1MTI1LFxuICAvKipcbiAgICogRmxvYXRcbiAgICovXG4gIEZMT0FUID0gNTEyNixcbn1cbiIsImV4cG9ydCBlbnVtIEVBY2Nlc3NvclR5cGUge1xuICAvKipcbiAgICogU2NhbGFyXG4gICAqL1xuICBTQ0FMQVIgPSAnU0NBTEFSJyxcbiAgLyoqXG4gICAqIFZlY3RvcjJcbiAgICovXG4gIFZFQzIgPSAnVkVDMicsXG4gIC8qKlxuICAgKiBWZWN0b3IzXG4gICAqL1xuICBWRUMzID0gJ1ZFQzMnLFxuICAvKipcbiAgICogVmVjdG9yNFxuICAgKi9cbiAgVkVDNCA9ICdWRUM0JyxcbiAgLyoqXG4gICAqIE1hdHJpeDJ4MlxuICAgKi9cbiAgTUFUMiA9ICdNQVQyJyxcbiAgLyoqXG4gICAqIE1hdHJpeDN4M1xuICAgKi9cbiAgTUFUMyA9ICdNQVQzJyxcbiAgLyoqXG4gICAqIE1hdHJpeDR4NFxuICAgKi9cbiAgTUFUNCA9ICdNQVQ0Jyxcbn1cbiIsImltcG9ydCB7IEVBY2Nlc3NvckNvbXBvbmVudFR5cGUgfSBmcm9tICcuLi9nbHRmMi4wL2FjY2Vzc29yLmNvbXBvbmVudFR5cGUnO1xuaW1wb3J0IHsgRUFjY2Vzc29yVHlwZSB9IGZyb20gJy4uL2dsdGYyLjAvYWNjZXNzb3IudHlwZSc7XG5pbXBvcnQgeyBJQWNjZXNzb3IsIElHTFRGIH0gZnJvbSAnLi4vZ2x0ZjIuMCc7XG5pbXBvcnQgeyBJbW11dGFibGUgfSBmcm9tICcuL2ltbXV0YWJsZSc7XG5pbXBvcnQgeyBJVHlwZWRBcnJheUNvbnN0cnVjdG9yIH0gZnJvbSAnLi90eXBlZC1hcnJheSc7XG5cbi8qKlxuICogc3RhdGljIGhlbHBlciBmb3IgZ2x0ZiBvcGVyYXRpb25zXG4gKi9cbmV4cG9ydCBjbGFzcyBHTFRGIHtcbiAgLyoqXG4gICAqIOi+k+WFpeS4gOS4qmpzb24sIOajgOafpSAgYC5hc3NldC52ZXJzaW9uYCDmmK/lkKblpKfkuo7nrYnkuo4y5bCP5LqOMy5cbiAgICog5aaC5p6c5pivOiDov5Tlm55gSUdMVEZgO1xuICAgKiDlkKbliJnov5Tlm54gYHVuZGVmaW5lZGAuXG4gICAqIEBwYXJhbSBpbkpzb25cbiAgICogQHJldHVybnNcbiAgICovXG4gIHN0YXRpYyB2YWxpZGF0ZUpzb24oaW5Kc29uOiBhbnkpIHtcbiAgICBjb25zdCBhc3NldCA9IGluSnNvbj8uYXNzZXQgfHwgdW5kZWZpbmVkO1xuICAgIGNvbnN0IHZlcnNpb24gPSBhc3NldD8udmVyc2lvbiB8fCB1bmRlZmluZWQ7XG4gICAgY29uc3QgZ2x0ZlZlcnNpb24gPSBwYXJzZUZsb2F0KHZlcnNpb24pO1xuICAgIHJldHVybiBnbHRmVmVyc2lvbiA+PSAyICYmIGdsdGZWZXJzaW9uIDwgMyA/IChpbkpzb24gYXMgSUdMVEYpIDogdW5kZWZpbmVkO1xuICB9XG5cbiAgc3RhdGljIGdldENvbXBvbmVudFR5cGVkQXJyYXkoXG4gICAgaW5Db21wb25lbnRUeXBlOiBFQWNjZXNzb3JDb21wb25lbnRUeXBlXG4gICk6IElUeXBlZEFycmF5Q29uc3RydWN0b3Ige1xuICAgIHN3aXRjaCAoaW5Db21wb25lbnRUeXBlKSB7XG4gICAgICBjYXNlIEVBY2Nlc3NvckNvbXBvbmVudFR5cGUuQllURTpcbiAgICAgICAgcmV0dXJuIEludDhBcnJheTtcbiAgICAgIGNhc2UgRUFjY2Vzc29yQ29tcG9uZW50VHlwZS5VTlNJR05FRF9CWVRFOlxuICAgICAgICByZXR1cm4gVWludDhBcnJheTtcbiAgICAgIGNhc2UgRUFjY2Vzc29yQ29tcG9uZW50VHlwZS5TSE9SVDpcbiAgICAgICAgcmV0dXJuIEludDE2QXJyYXk7XG4gICAgICBjYXNlIEVBY2Nlc3NvckNvbXBvbmVudFR5cGUuVU5TSUdORURfU0hPUlQ6XG4gICAgICAgIHJldHVybiBVaW50MTZBcnJheTtcbiAgICAgIGNhc2UgRUFjY2Vzc29yQ29tcG9uZW50VHlwZS5VTlNJR05FRF9JTlQ6XG4gICAgICAgIHJldHVybiBVaW50MzJBcnJheTtcbiAgICAgIGNhc2UgRUFjY2Vzc29yQ29tcG9uZW50VHlwZS5GTE9BVDpcbiAgICAgICAgcmV0dXJuIEZsb2F0MzJBcnJheTtcbiAgICAgIGRlZmF1bHQ6XG4gICAgICAgIHRocm93IG5ldyBFcnJvcihcbiAgICAgICAgICBgZ2V0Q29tcG9uZW50VHlwZWRBcnJheTogaW52YWxpZCBhY2Nlc3NvciBjb21wb25lbnRUeXBlOiAke2luQ29tcG9uZW50VHlwZX1gXG4gICAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgc3RhdGljIGdldE51bUNvbXBvbmVudHMoaW5BY2Nlc3NvclR5cGU6IEVBY2Nlc3NvclR5cGUpIHtcbiAgICBzd2l0Y2ggKGluQWNjZXNzb3JUeXBlKSB7XG4gICAgICBjYXNlIEVBY2Nlc3NvclR5cGUuU0NBTEFSOlxuICAgICAgICByZXR1cm4gMTtcbiAgICAgIGNhc2UgRUFjY2Vzc29yVHlwZS5WRUMyOlxuICAgICAgICByZXR1cm4gMjtcbiAgICAgIGNhc2UgRUFjY2Vzc29yVHlwZS5WRUMzOlxuICAgICAgICByZXR1cm4gMztcbiAgICAgIGNhc2UgRUFjY2Vzc29yVHlwZS5WRUM0OlxuICAgICAgICByZXR1cm4gNDtcbiAgICAgIGNhc2UgRUFjY2Vzc29yVHlwZS5NQVQyOlxuICAgICAgICByZXR1cm4gNDtcbiAgICAgIGNhc2UgRUFjY2Vzc29yVHlwZS5NQVQzOlxuICAgICAgICByZXR1cm4gOTtcbiAgICAgIGNhc2UgRUFjY2Vzc29yVHlwZS5NQVQ0OlxuICAgICAgICByZXR1cm4gMTY7XG4gICAgICBkZWZhdWx0OlxuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoXG4gICAgICAgICAgYGdldE51bUNvbXBvbmVudHM6IGludmFsaWQgYWNjZXNzb3IgdHlwZTogJHtpbkFjY2Vzc29yVHlwZX1gXG4gICAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgc3RhdGljIGdldEFjY2Vzc29yRWxlbWVudFNpemUoaW5BY2Nlc3NvcjogSW1tdXRhYmxlPElBY2Nlc3Nvcj4pOiBudW1iZXI7XG5cbiAgc3RhdGljIGdldEFjY2Vzc29yRWxlbWVudFNpemUoXG4gICAgaW5UeXBlOiBFQWNjZXNzb3JUeXBlLFxuICAgIGluQ29tcG9uZW50VHlwZTogRUFjY2Vzc29yQ29tcG9uZW50VHlwZVxuICApOiBudW1iZXI7XG5cbiAgc3RhdGljIGdldEFjY2Vzc29yRWxlbWVudFNpemUoXG4gICAgaW5BY2Nlc3Nvck9yVHlwZTogSW1tdXRhYmxlPElBY2Nlc3Nvcj4gfCBFQWNjZXNzb3JUeXBlLFxuICAgIGluQ29tcG9uZW50VHlwZT86IEVBY2Nlc3NvckNvbXBvbmVudFR5cGVcbiAgKSB7XG4gICAgbGV0IGFUeXBlO1xuICAgIGxldCBhQ29tcG9uZW50VHlwZTtcbiAgICBpZiAodHlwZW9mIGluQWNjZXNzb3JPclR5cGUgPT09ICdvYmplY3QnKSB7XG4gICAgICBhVHlwZSA9IGluQWNjZXNzb3JPclR5cGUudHlwZTtcbiAgICAgIGFDb21wb25lbnRUeXBlID0gaW5BY2Nlc3Nvck9yVHlwZS5jb21wb25lbnRUeXBlO1xuICAgIH0gZWxzZSB7XG4gICAgICBhVHlwZSA9IGluQWNjZXNzb3JPclR5cGU7XG4gICAgICBhQ29tcG9uZW50VHlwZSA9IGluQ29tcG9uZW50VHlwZTtcbiAgICB9XG5cbiAgICBpZiAoYUNvbXBvbmVudFR5cGUgPT09IHVuZGVmaW5lZClcbiAgICAgIHRocm93IG5ldyBFcnJvcignaW52YWxpZCBhcmdzOiBpbkNvbXBvbmVudFR5cGUgdW5kZWZpbmVkLi4uJyk7XG5cbiAgICBjb25zdCBkYXRhVHlwZSA9IEdMVEYuZ2V0Q29tcG9uZW50VHlwZWRBcnJheShhQ29tcG9uZW50VHlwZSk7XG4gICAgY29uc3QgbkNvbXBvbmVudHMgPSBHTFRGLmdldE51bUNvbXBvbmVudHMoYVR5cGUpO1xuICAgIHJldHVybiBkYXRhVHlwZS5CWVRFU19QRVJfRUxFTUVOVCAqIG5Db21wb25lbnRzO1xuICB9XG59XG4iLCJpbXBvcnQgeyBJTmFtYWJsZSB9IGZyb20gJy4uL2dsdGYyLjAvYWJzdHJhY3QtZ2x0Zi1ub2RlJztcbmltcG9ydCB7IEltbXV0YWJsZSB9IGZyb20gJy4uL21pc2MvaW1tdXRhYmxlJztcblxuLyoqIGBBcnJheVJlY29yZDxUPmAg6L+U5Zue5LiA5Liq57G75Z6LLCBrZXkg5ZCMIFQsIOS9huWFtuWAvOWFqOaYr+aVsOe7hCAqL1xudHlwZSBBcnJheVJlY29yZDxUPiA9IHsgW0sgaW4ga2V5b2YgVF0/OiBUW0tdW10gfTtcblxuY29uc3QgX21hdGNoTmFtZSA9IChpbkl0ZW06IElOYW1hYmxlLCBpbk1hdGNoOiBzdHJpbmcgfCBSZWdFeHApID0+IHtcbiAgY29uc3QgeyBuYW1lIH0gPSBpbkl0ZW07XG4gIGlmICghbmFtZSkgcmV0dXJuIGZhbHNlO1xuICByZXR1cm4gbmFtZSA9PT0gaW5NYXRjaCB8fCAoaW5NYXRjaCBpbnN0YW5jZW9mIFJlZ0V4cCAmJiBpbk1hdGNoLnRlc3QobmFtZSkpO1xufTtcblxuZXhwb3J0IHR5cGUgSUluZGV4ZWRFbGVtZW50PFQ+ID0ge1xuICBpbmRleDogbnVtYmVyO1xuICB2YWx1ZTogVDtcbn07XG5cbi8qKiDln7rmnKzmlofmoaPmk43kvZzlmaggKi9cbmV4cG9ydCBjbGFzcyBBcnJheVJlY29yZENvbnRleHQ8XG4gIFQgZXh0ZW5kcyB7IFtrZXk6IHN0cmluZ106IGFueSB9LFxuICBEb2NUeXBlIGV4dGVuZHMgQXJyYXlSZWNvcmQ8VD4gPSBBcnJheVJlY29yZDxUPixcbiAgLyoqICBXcml0ZWFibGVLZXlzIOeUqOadpemZkOWItuWTquS6myBrZXkg5Y+v5YaZICovXG4gIFdyaXRlYWJsZUtleXMgZXh0ZW5kcyBrZXlvZiBUID0ga2V5b2YgVFxuPiB7XG4gIC8qKiB0aGUgb3B0aW9uYWwgbmFtZSAqL1xuICBwdWJsaWMgcmVhZG9ubHkgbmFtZT86IHN0cmluZztcblxuICBwcml2YXRlIF9kb2M6IERvY1R5cGU7XG5cbiAgLyoqIG1hcmsgbW9kaWZpZWQgKi9cbiAgcHVibGljIGlzRGlydHkgPSBmYWxzZTtcblxuICBwcm90ZWN0ZWQgY29uc3RydWN0b3IoaW5Eb2M6IERvY1R5cGUsIGluTmFtZT86IHN0cmluZykge1xuICAgIHRoaXMuX2RvYyA9IGluRG9jO1xuICAgIHRoaXMubmFtZSA9IGluTmFtZTtcbiAgfVxuXG4gIGdldCBkb2MoKSB7XG4gICAgcmV0dXJuIHRoaXMuX2RvYyBhcyBJbW11dGFibGU8RG9jVHlwZT47XG4gIH1cblxuICBwcml2YXRlIGdldCBfaW50ZXJuYWxEb2MoKTogQXJyYXlSZWNvcmQ8VD4ge1xuICAgIHJldHVybiB0aGlzLl9kb2M7XG4gIH1cblxuICBnZXRJbmRleGVkRWxlbWVudDxLIGV4dGVuZHMga2V5b2YgVD4oXG4gICAgaW5LZXk6IEssXG4gICAgaW5JbmRleE9yTmFtZTogbnVtYmVyIHwgc3RyaW5nIHwgUmVnRXhwXG4gICk6IElJbmRleGVkRWxlbWVudDxUW0tdPiB8IHVuZGVmaW5lZCB7XG4gICAgY29uc3QgeyBfaW50ZXJuYWxEb2MgfSA9IHRoaXM7XG4gICAgY29uc3QgYXJyYXkgPSBfaW50ZXJuYWxEb2NbaW5LZXldO1xuICAgIGlmICghYXJyYXkpIHJldHVybiB1bmRlZmluZWQ7XG4gICAgaWYgKHR5cGVvZiBpbkluZGV4T3JOYW1lID09PSAnbnVtYmVyJykge1xuICAgICAgY29uc3QgdmFsdWUgPSBhcnJheVtpbkluZGV4T3JOYW1lXTtcbiAgICAgIHJldHVybiB2YWx1ZVxuICAgICAgICA/IHtcbiAgICAgICAgICAgIHZhbHVlLFxuICAgICAgICAgICAgaW5kZXg6IGluSW5kZXhPck5hbWUsXG4gICAgICAgICAgfVxuICAgICAgICA6IHVuZGVmaW5lZDtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gMCwgbCA9IGFycmF5Lmxlbmd0aDsgaSAhPT0gbDsgKytpKSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGFycmF5W2ldO1xuICAgICAgaWYgKCFfbWF0Y2hOYW1lKHZhbHVlLCBpbkluZGV4T3JOYW1lKSkgY29udGludWU7XG4gICAgICByZXR1cm4geyB2YWx1ZSwgaW5kZXg6IGkgfTtcbiAgICB9XG4gICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgfVxuXG4gIC8qKlxuICAgKiBnZXQgYW4gZWxlbWVudCB2aWEgaW5kZXggb3IgbmFtZS4gcmV0dXJuIGB1bmRlZmluZWRgIGlmIG5vdCBmb3VuZCAoIG9yIGluZGV4IG91dCBvZiByYW5nZSApLlxuICAgKiBpZiB0aGUgaW5wdXQgaXMgYSBuYW1lIHN0cmluZyBvciByZWdleCwgcmV0dXJuIHRoZSBmaXJzdCBtYXRjaCBvbmx5LlxuICAgKi9cbiAgZ2V0PEsgZXh0ZW5kcyBrZXlvZiBUPihpbktleTogSywgaW5JbmRleE9yTmFtZTogbnVtYmVyIHwgc3RyaW5nIHwgUmVnRXhwKSB7XG4gICAgY29uc3QgeyBfaW50ZXJuYWxEb2MgfSA9IHRoaXM7XG4gICAgY29uc3QgYXJyYXkgPSBfaW50ZXJuYWxEb2NbaW5LZXldO1xuICAgIGlmICghYXJyYXkpIHJldHVybiB1bmRlZmluZWQ7XG4gICAgaWYgKHR5cGVvZiBpbkluZGV4T3JOYW1lID09PSAnbnVtYmVyJykgcmV0dXJuIGFycmF5W2luSW5kZXhPck5hbWVdO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBhcnJheSkge1xuICAgICAgaWYgKF9tYXRjaE5hbWUoaXRlbSwgaW5JbmRleE9yTmFtZSkpIHJldHVybiBpdGVtO1xuICAgIH1cbiAgICByZXR1cm4gdW5kZWZpbmVkO1xuICB9XG5cbiAgLyoqIGdldCBhbGwgbWF0Y2hlZCBlbGVtZW50cy4gKi9cbiAgZ2V0QWxsPEsgZXh0ZW5kcyBrZXlvZiBUPihcbiAgICBpbktleTogSyxcbiAgICBpbk1hdGNoTmFtZTogc3RyaW5nIHwgUmVnRXhwLFxuICAgIG91dD86IFRbS11bXVxuICApIHtcbiAgICBjb25zdCB7IF9pbnRlcm5hbERvYyB9ID0gdGhpcztcbiAgICBjb25zdCBhcnJheSA9IF9pbnRlcm5hbERvY1tpbktleV07XG4gICAgaWYgKCFvdXQpIG91dCA9IFtdO1xuICAgIGFycmF5Py5mb3JFYWNoKChpdGVtKSA9PiB7XG4gICAgICBpZiAoX21hdGNoTmFtZShpdGVtLCBpbk1hdGNoTmFtZSkpIG91dC5wdXNoKGl0ZW0pO1xuICAgIH0pO1xuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICAvKiogZ2V0IHRoZSBpbmRleCBvZiB0aGUgZmlyc3QgbWF0Y2gsIG9yIC0xIGlmIG5vIG1hdGNoIGZvdW5kLiAqL1xuICBnZXRJbmRleDxLIGV4dGVuZHMga2V5b2YgVD4oaW5LZXk6IEssIGluTWF0Y2hOYW1lOiBzdHJpbmcgfCBSZWdFeHApIHtcbiAgICBjb25zdCB7IF9pbnRlcm5hbERvYyB9ID0gdGhpcztcbiAgICBjb25zdCBhcnJheSA9IF9pbnRlcm5hbERvY1tpbktleV07XG4gICAgaWYgKCFhcnJheSkgcmV0dXJuIC0xO1xuICAgIGZvciAobGV0IGkgPSAwLCBsID0gYXJyYXkubGVuZ3RoOyBpICE9PSBsOyArK2kpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBhcnJheVtpXTtcbiAgICAgIGlmIChfbWF0Y2hOYW1lKGl0ZW0sIGluTWF0Y2hOYW1lKSkgcmV0dXJuIGk7XG4gICAgfVxuICAgIHJldHVybiAtMTtcbiAgfVxuXG4gIC8qKiBnZXQgYWxsIG1hdGNoZWQgaW5kaWNlcy4gKi9cbiAgZ2V0SW5kaWNlczxLIGV4dGVuZHMga2V5b2YgVD4oXG4gICAgaW5LZXk6IEssXG4gICAgaW5NYXRjaE5hbWU6IHN0cmluZyB8IFJlZ0V4cCxcbiAgICBvdXQ/OiBudW1iZXJbXVxuICApIHtcbiAgICBjb25zdCB7IF9pbnRlcm5hbERvYyB9ID0gdGhpcztcbiAgICBjb25zdCBhcnJheSA9IF9pbnRlcm5hbERvY1tpbktleV07XG4gICAgaWYgKCFvdXQpIG91dCA9IFtdO1xuICAgIGFycmF5Py5mb3JFYWNoKChpdGVtLCBpKSA9PiB7XG4gICAgICBpZiAoX21hdGNoTmFtZShpdGVtLCBpbk1hdGNoTmFtZSkpIG91dC5wdXNoKGkpO1xuICAgIH0pO1xuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICAvKipcbiAgICog5L+u5pS55p+Q5YWD57Sg55qE5YC8LiDmiJDlip/kv67mlLnov5Tlm54gdHJ1ZTsg5ZCm5YiZIGZhbHNlLlxuICAgKiBAZGVwcmVjYXRlZFxuICAgKi9cbiAgc2V0PEsgZXh0ZW5kcyBXcml0ZWFibGVLZXlzLCBJdGVtUHJvcGVydHkgZXh0ZW5kcyBrZXlvZiBUW0tdPihcbiAgICBpbktleTogSyxcbiAgICBpbkluZGV4OiBudW1iZXIsXG4gICAgaW5JdGVtUHJvcGVydHk6IEl0ZW1Qcm9wZXJ0eSxcbiAgICBpblZhbHVlOiBUW0tdW0l0ZW1Qcm9wZXJ0eV1cbiAgKSB7XG4gICAgY29uc3QgeyBfaW50ZXJuYWxEb2MgfSA9IHRoaXM7XG4gICAgY29uc3QgYXJyYXkgPSBfaW50ZXJuYWxEb2NbaW5LZXldO1xuICAgIGNvbnN0IHRhcmdldEl0ZW0gPSBhcnJheT8uW2luSW5kZXhdO1xuICAgIGlmICghdGFyZ2V0SXRlbSkgcmV0dXJuIGZhbHNlO1xuICAgIHRhcmdldEl0ZW1baW5JdGVtUHJvcGVydHldID0gaW5WYWx1ZTtcbiAgICB0aGlzLmlzRGlydHkgPSB0cnVlO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgLyoqXG4gICAqIOa3u+WKoOS4gOS4quaWsOWFg+e0oCwg6L+U5Zue5paw5YWD57SgIGluZGV4LlxuICAgKiBAcGFyYW0gaW5LZXlcbiAgICogQHBhcmFtIGluVmFsdWVcbiAgICogQHJldHVybnNcbiAgICovXG4gIGFkZDxLIGV4dGVuZHMgV3JpdGVhYmxlS2V5cz4oaW5LZXk6IEssIGluVmFsdWU6IFRbS10pIHtcbiAgICB0aGlzLmlzRGlydHkgPSB0cnVlO1xuICAgIGNvbnN0IHsgX2ludGVybmFsRG9jIH0gPSB0aGlzO1xuICAgIGxldCBhcnJheSA9IF9pbnRlcm5hbERvY1tpbktleV07XG4gICAgaWYgKCFhcnJheSkge1xuICAgICAgX2ludGVybmFsRG9jW2luS2V5XSA9IFtpblZhbHVlXTtcbiAgICAgIHJldHVybiAwO1xuICAgIH1cblxuICAgIHJldHVybiBhcnJheS5wdXNoKGluVmFsdWUpIC0gMTtcbiAgfVxufVxuIiwiaW1wb3J0IHsgSUFjY2Vzc29yIH0gZnJvbSAnLi4vZ2x0ZjIuMC9hY2Nlc3Nvcic7XG5pbXBvcnQgeyBJQW5pbWF0aW9uIH0gZnJvbSAnLi4vZ2x0ZjIuMC9hbmltYXRpb24nO1xuaW1wb3J0IHsgSUJ1ZmZlciB9IGZyb20gJy4uL2dsdGYyLjAvYnVmZmVyJztcbmltcG9ydCB7IElCdWZmZXJWaWV3IH0gZnJvbSAnLi4vZ2x0ZjIuMC9idWZmZXItdmlldyc7XG5pbXBvcnQgeyBJQ2FtZXJhLCBJR0xURiB9IGZyb20gJy4uL2dsdGYyLjAnO1xuaW1wb3J0IHsgSUltYWdlIH0gZnJvbSAnLi4vZ2x0ZjIuMC9pbWFnZSc7XG5pbXBvcnQgeyBJTWF0ZXJpYWwgfSBmcm9tICcuLi9nbHRmMi4wL21hdGVyaWFsJztcbmltcG9ydCB7IElNZXNoIH0gZnJvbSAnLi4vZ2x0ZjIuMC9tZXNoJztcbmltcG9ydCB7IElOb2RlIH0gZnJvbSAnLi4vZ2x0ZjIuMC9ub2RlJztcbmltcG9ydCB7IElTYW1wbGVyIH0gZnJvbSAnLi4vZ2x0ZjIuMC9zYW1wbGVyJztcbmltcG9ydCB7IElTY2VuZSB9IGZyb20gJy4uL2dsdGYyLjAvc2NlbmUnO1xuaW1wb3J0IHsgSVNraW4gfSBmcm9tICcuLi9nbHRmMi4wL3NraW4nO1xuaW1wb3J0IHsgSVRleHR1cmUgfSBmcm9tICcuLi9nbHRmMi4wL3RleHR1cmUnO1xuaW1wb3J0IHsgR0xURiB9IGZyb20gJy4uL21pc2MvZ2x0Zic7XG5pbXBvcnQgeyBBcnJheVJlY29yZENvbnRleHQgfSBmcm9tICcuL2FycmF5LXJlY29yZC1jb250ZXh0JztcblxuLyoqXG4gKiBFbGVtZW50IHR5cGUgb2YgZWFjaCBnbHRmIGFycmF5IHByb3BlcnR5LlxuICogKCBUaGUgcGx1cmFsaXplZCBuYW1pbmcgZm9yIGVhY2gga2V5IGlzIGRlbGliZXJhdGUgKVxuICovXG5leHBvcnQgdHlwZSBJR0xURkNvcmVUeXBlcyA9IHtcbiAgYWNjZXNzb3JzOiBJQWNjZXNzb3I7XG4gIGFuaW1hdGlvbnM6IElBbmltYXRpb247XG4gIGJ1ZmZlcnM6IElCdWZmZXI7XG4gIGJ1ZmZlclZpZXdzOiBJQnVmZmVyVmlldztcbiAgY2FtZXJhczogSUNhbWVyYTtcbiAgaW1hZ2VzOiBJSW1hZ2U7XG4gIG1hdGVyaWFsczogSU1hdGVyaWFsO1xuICBtZXNoZXM6IElNZXNoO1xuICBub2RlczogSU5vZGU7XG4gIHNhbXBsZXJzOiBJU2FtcGxlcjtcbiAgc2NlbmVzOiBJU2NlbmU7XG4gIHNraW5zOiBJU2tpbjtcbiAgdGV4dHVyZXM6IElUZXh0dXJlO1xufTtcblxuZXhwb3J0IGNvbnN0IEdMQkNvbnN0YW50cyA9IHtcbiAgbWFnaWM6IDB4NDY1NDZjNjcsXG4gIGhlYWRMZW46IDEyLFxuICBjaHVua1R5cGU6IHtcbiAgICBqc29uOiAweDRlNGY1MzRhLFxuICAgIGJpbjogMHgwMDRlNDk0MixcbiAgfSxcbn07XG5cbnR5cGUgSUJhc2VDYWNoZWFibGUgPSB7XG4gIGJ1ZmZlcnM6IEFycmF5QnVmZmVyO1xufTtcblxudHlwZSBJQ2FjaGU8VD4gPSB7XG4gIFtLIGluIGtleW9mIFRdPzogTWFwPG51bWJlciwgUHJvbWlzZTxUW0tdPj47XG59O1xuXG5leHBvcnQgY2xhc3MgR0xURkNvbnRleHRDb3JlPFxuICBJQ2FjaGVhYmxlIGV4dGVuZHMgSUJhc2VDYWNoZWFibGUgPSBJQmFzZUNhY2hlYWJsZVxuPiBleHRlbmRzIEFycmF5UmVjb3JkQ29udGV4dDxJR0xURkNvcmVUeXBlcywgSUdMVEY+IHtcbiAgcHVibGljIHJlYWRvbmx5IHVybD86IHN0cmluZztcblxuICBwcml2YXRlIF9jYWNoZTogSUNhY2hlPElDYWNoZWFibGU+ID0ge307XG5cbiAgY29uc3RydWN0b3IoaW5HTFRGOiBJR0xURiwgaW5Vcmw/OiBzdHJpbmcsIGluTmFtZT86IHN0cmluZykge1xuICAgIHN1cGVyKGluR0xURiwgaW5OYW1lKTtcbiAgICB0aGlzLnVybCA9IGluVXJsO1xuICB9XG5cbiAgLyoqXG4gICAqIENyZWF0ZSBhIGBHTFRGQ29udGV4dGAgaW5zdGFuY2UgdmlhIHJhdyBkYXRhLiBcXFxuICAgKiBDQVVUSU9OOiB0aGlzIGZ1bmN0aW9uIGlzIFNZTkMgYW5kIG1heSBkaXJlY3RseSB0aHJvdyBlcnJvcnMsXG4gICAqIGJlIHN1cmUgdG8gY2FsbCBpdCB3aXRoaW4gYSB0cnktY2FjaGUhXG4gICAqL1xuICBzdGF0aWMgZnJvbVJhdzxUIGV4dGVuZHMgR0xURkNvbnRleHRDb3JlPihcbiAgICBpbkNsYXNzOiB7IG5ldyAoZ2x0ZjogSUdMVEYsIHVybD86IHN0cmluZywgbmFtZT86IHN0cmluZyk6IFQgfSxcbiAgICBpblJhdzogQXJyYXlCdWZmZXIsXG4gICAgaW5Vcmw/OiBzdHJpbmcsXG4gICAgaW5OYW1lPzogc3RyaW5nXG4gICkge1xuICAgIGxldCBqc29uOiBhbnk7XG5cbiAgICBjb25zdCBwYXJzZWRCdWZmZXJzOiAoQXJyYXlCdWZmZXIgfCB1bmRlZmluZWQpW10gPSBbXTtcblxuICAgIC8vIGNoZWNrIGlmIGdsYiBvciBnbHRmXG4gICAgY29uc3QgdmlldyA9IG5ldyBEYXRhVmlldyhpblJhdyk7XG4gICAgY29uc3QgbWFnaWMgPSB2aWV3LmdldFVpbnQzMigwLCB0cnVlKTtcblxuICAgIC8vIGZvciBnbGIgKGZ1dHVyZSksIHBhcnNlZCBidWZmZXJzLlxuICAgIGlmIChtYWdpYyA9PT0gR0xCQ29uc3RhbnRzLm1hZ2ljKSB7XG4gICAgICAvKipcbiAgICAgICAqIHwgMTItYnl0ZSBoZWFkZXIgLS0tLS0tLS0+IHwgY2h1bmswICgganNvbiApIC0tLS0tLS0tLS0tLS0tLS0tLT4gfCBjaHVuazEgKCBidWZmZXIgMCApIC0tLS0tLS0tLS0tLS0tPiB8XG4gICAgICAgKiArICAgICAgICAgICAgICAgICAgICAgICAgICArICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICsgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgK1xuICAgICAgICogfCBtYWdpYyB8IHZlcnNpb24gfCBsZW5ndGggfCBjaHVua0xlbmd0aCB8IGNodW5rVHlwZSB8IGNodW5rRGF0YSB8IGNodW5rTGVuZ3RoIHwgY2h1bmtUeXBlIHwgY2h1bmtEYXRhIHxcbiAgICAgICAqIHwgNCAgICAgfCA0ICAgICAgIHwgNCAgICAgIHwgNCAgICAgICAgICAgfCA0ICAgICAgICAgfCA0ICAgICAgICAgfCA0ICAgICAgICAgICB8IDQgICAgICAgICB8IDQgICAgICAgICB8XG4gICAgICAgKi9cblxuICAgICAgY29uc3QgaGVhZExlbiA9IHZpZXcuZ2V0VWludDMyKDgsIHRydWUpO1xuXG4gICAgICAvLyBwYXJzZSBqc29uXG4gICAgICBjb25zdCBjaHVuazBUeXBlID0gdmlldy5nZXRVaW50MzIoMTYsIHRydWUpO1xuICAgICAgaWYgKGNodW5rMFR5cGUgIT09IEdMQkNvbnN0YW50cy5jaHVua1R5cGUuanNvbilcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdpbnZhbGlkIGdsYjogY2h1bmswIGlzIG5vdCBhIGpzb24gdHlwZScpO1xuICAgICAgY29uc3QgY2h1bmswTGVuID0gdmlldy5nZXRVaW50MzIoMTIsIHRydWUpO1xuICAgICAgaWYgKCFjaHVuazBMZW4pIHRocm93IG5ldyBFcnJvcignaW52YWxpZCBnbGI6IGxlbmd0aCBvZiBjaHVuazAgaXMgMCcpO1xuXG4gICAgICBjb25zdCBqc29uQXJyYXkgPSBuZXcgVWludDhBcnJheShpblJhdywgMjAsIGNodW5rMExlbik7XG4gICAgICBqc29uID0gSlNPTi5wYXJzZShcbiAgICAgICAgbmV3IFRleHREZWNvZGVyKHVuZGVmaW5lZCwgeyBmYXRhbDogdHJ1ZSB9KS5kZWNvZGUoanNvbkFycmF5KVxuICAgICAgKTtcbiAgICAgIC8vIGNvbnNvbGUubG9nKCdqc29uOiAnLCBqc29uKTtcblxuICAgICAgLy8gcGFyc2UgYmluKHMpXG4gICAgICBsZXQgYmluT2Zmc2V0ID0gMjAgKyBjaHVuazBMZW47XG4gICAgICBsZXQgYkluZGV4ID0gMDtcbiAgICAgIHdoaWxlIChiaW5PZmZzZXQgPCBoZWFkTGVuKSB7XG4gICAgICAgIGNvbnN0IGNodW5rTGVuZ3RoID0gdmlldy5nZXRVaW50MzIoYmluT2Zmc2V0LCB0cnVlKTtcbiAgICAgICAgY29uc3QgY2h1bmtUeXBlID0gdmlldy5nZXRVaW50MzIoYmluT2Zmc2V0ICsgNCwgdHJ1ZSk7XG4gICAgICAgIGJpbk9mZnNldCArPSA4O1xuXG4gICAgICAgIGlmIChjaHVua1R5cGUgPT09IEdMQkNvbnN0YW50cy5jaHVua1R5cGUuYmluKSB7XG4gICAgICAgICAgY29uc3QgYnVmZmVyID0gaW5SYXcuc2xpY2UoYmluT2Zmc2V0LCBiaW5PZmZzZXQgKyBjaHVua0xlbmd0aCk7XG4gICAgICAgICAgcGFyc2VkQnVmZmVyc1tiSW5kZXhdID0gYnVmZmVyO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnNvbGUud2FybihgY2h1bmsgZm9yIGJ1ZmZlclske2JJbmRleH1dIGlzIG5vdCBhIGJpbmApO1xuICAgICAgICB9XG5cbiAgICAgICAgYkluZGV4Kys7XG4gICAgICAgIGJpbk9mZnNldCArPSBjaHVua0xlbmd0aDtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gZ2x0ZlxuICAgICAganNvbiA9IEpTT04ucGFyc2UoXG4gICAgICAgIG5ldyBUZXh0RGVjb2Rlcih1bmRlZmluZWQsIHsgZmF0YWw6IHRydWUgfSkuZGVjb2RlKGluUmF3KVxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyB2YWxpZGF0ZSB2ZXJzaW9uXG4gICAgY29uc3QgZ2x0ZiA9IEdMVEYudmFsaWRhdGVKc29uKGpzb24pO1xuICAgIGlmICghZ2x0ZikgdGhyb3cgbmV3IEVycm9yKGBpbnZhbGlkIGdsdGYganNvbjogJHtqc29ufWApO1xuXG4gICAgY29uc3QgY3R4ID0gbmV3IGluQ2xhc3MoZ2x0ZiwgaW5VcmwsIGluTmFtZSk7XG4gICAgcGFyc2VkQnVmZmVycy5mb3JFYWNoKFxuICAgICAgKGFiLCBpKSA9PiBhYiAmJiBjdHguX2FkZENhY2hlKCdidWZmZXJzJywgaSwgUHJvbWlzZS5yZXNvbHZlKGFiKSlcbiAgICApO1xuXG4gICAgcmV0dXJuIGN0eDtcbiAgfVxuXG4gIC8qKlxuICAgKiBub2RlIOm7mOiupOWRveWQjeinhOWImTog5a+55LqO5Yqo55S755u45YWzKHBhdGjnm7jlhbMp6YC76L6RLCDlkI3lrZfmmK/lv4XpobvnmoQuIOW9k+WJjeWvueWPguS4juivpemAu+i+keS9hue8uuWwkeWQjeWtl+eahCBub2RlIOS8muiHquWKqOi1sOi/meS4quinhOWImeihpeS4gOS4quWQjeWtly5cbiAgICogQHBhcmFtIGluSW5kZXhcbiAgICogQHJldHVybnNcbiAgICovXG4gIHN0YXRpYyBkZWZhdWx0Tm9kZU5hbWUoaW5JbmRleDogbnVtYmVyKSB7XG4gICAgcmV0dXJuIGBub2RlXyR7aW5JbmRleH1gO1xuICB9XG5cbiAgLyoqXG4gICAqIEZpbmQgdGhlIHBhcmVudCBpbmRleCBvZiB0aGUgZ2l2ZW4gbm9kZSwgb3IgcmV0dXJuIGAtMWAgaWYgbm90IGZvdW5kLlxuICAgKi9cbiAgcGFyZW50SW5kZXgoaW5JbmRleDogbnVtYmVyKSB7XG4gICAgY29uc3QgeyBub2RlcyB9ID0gdGhpcy5kb2M7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuIC0xO1xuICAgIGZvciAobGV0IGkgPSAwLCBsID0gbm9kZXMubGVuZ3RoOyBpICE9PSBsOyArK2kpIHtcbiAgICAgIGNvbnN0IHsgY2hpbGRyZW4gfSA9IG5vZGVzW2ldO1xuICAgICAgaWYgKCFjaGlsZHJlbiB8fCBjaGlsZHJlbi5pbmRleE9mKGluSW5kZXgpID09PSAtMSkgY29udGludWU7XG4gICAgICByZXR1cm4gaTtcbiAgICB9XG4gICAgcmV0dXJuIC0xO1xuICB9XG5cbiAgLyoqXG4gICAqIEZpbmQgdGhlIGhpZXJhcmNoeSBwYXRoIChzdHJpbmcpIG9mIHRoZSBnaXZlbiBub2RlLCBvciByZXR1cm4gYHVuZGVmaW5lZGAgaWYgbm8gdmFsaWQgcGF0aCBmb3VuZC5cbiAgICovXG4gIG5vZGVQYXRoKGluSW5kZXg6IG51bWJlcikge1xuICAgIGNvbnN0IGdyYXBoUGF0aCA9IHRoaXMuc2NlbmVHcmFwaFBhdGgoaW5JbmRleCk7XG4gICAgY29uc3QgcGF0aDogc3RyaW5nW10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IG5vZGVJbmRleCBvZiBncmFwaFBhdGgpIHtcbiAgICAgIGNvbnN0IG5OYW1lID1cbiAgICAgICAgdGhpcy5nZXQoJ25vZGVzJywgbm9kZUluZGV4KT8ubmFtZSB8fFxuICAgICAgICBHTFRGQ29udGV4dENvcmUuZGVmYXVsdE5vZGVOYW1lKG5vZGVJbmRleCk7XG4gICAgICBwYXRoLnB1c2gobk5hbWUpO1xuICAgIH1cbiAgICByZXR1cm4gcGF0aC5sZW5ndGggPyBwYXRoLmpvaW4oJy8nKSA6IHVuZGVmaW5lZDtcbiAgfVxuXG4gIC8qKlxuICAgKiBSZXR1cm4gaGllcmFyY2h5IG9mIHRoZSBnaXZlbiBub2RlLCByZXByZXNlbnRlZCBhcyBhbiBhcnJheSBvZiBub2RlIGluZGljZXMuXG4gICAqIEBwYXJhbSBpbkluZGV4XG4gICAqIEByZXR1cm5zXG4gICAqL1xuICBzY2VuZUdyYXBoUGF0aChpbkluZGV4OiBudW1iZXIpIHtcbiAgICBjb25zdCBvdXQ6IG51bWJlcltdID0gW107XG4gICAgd2hpbGUgKGluSW5kZXggPj0gMCkge1xuICAgICAgb3V0LnB1c2goaW5JbmRleCk7XG4gICAgICBpbkluZGV4ID0gdGhpcy5wYXJlbnRJbmRleChpbkluZGV4KTtcbiAgICB9XG4gICAgcmV0dXJuIG91dC5yZXZlcnNlKCk7XG4gIH1cblxuICAvKipcbiAgICogRmluZCB0aGUgdGFyZ2V0IG5vZGUgaW5kZXggZm9yIHRoZSBnaXZlbiBoaWVyYXJjaHkgcGF0aCwgb3IgcmV0dXJuIGAtMWAgaWYgbm90IGZvdW5kLlxuICAgKiBAcGFyYW0gaW5Ob2RlUGF0aFxuICAgKiBAcmV0dXJuc1xuICAgKi9cbiAgdGFyZ2V0aW5nKGluTm9kZVBhdGg6IHN0cmluZyB8IHVuZGVmaW5lZCkge1xuICAgIGNvbnN0IHBhdGhBcnJheSA9IGluTm9kZVBhdGg/LnNwbGl0KCcvJykgfHwgW107XG4gICAgY29uc3QgeyBzY2VuZXMgfSA9IHRoaXMuZG9jO1xuICAgIGNvbnN0IHNlYXJjaENoaWxkcmVuOiBudW1iZXJbXSA9IFtdO1xuICAgIHNjZW5lcz8uZm9yRWFjaCgoc2NlbmUpID0+IHtcbiAgICAgIGNvbnN0IHsgbm9kZXM6IHJvb3ROb2RlcyB9ID0gc2NlbmU7XG4gICAgICByb290Tm9kZXMgJiYgc2VhcmNoQ2hpbGRyZW4ucHVzaCguLi5yb290Tm9kZXMpO1xuICAgIH0pO1xuICAgIC8vIFRPRE86IHBlcmZvcm1hbmNlXG4gICAgbGV0IGZpbmRJbmRleCA9IC0xO1xuICAgIGZvciAoY29uc3QgbmFtZSBvZiBwYXRoQXJyYXkpIHtcbiAgICAgIGZpbmRJbmRleCA9IC0xO1xuICAgICAgZm9yIChjb25zdCBub2RlSW5kZXggb2Ygc2VhcmNoQ2hpbGRyZW4pIHtcbiAgICAgICAgY29uc3Qgbm9kZSA9IHRoaXMuZ2V0KCdub2RlcycsIG5vZGVJbmRleCk7XG4gICAgICAgIGlmIChub2RlPy5uYW1lICE9PSBuYW1lKSBjb250aW51ZTtcbiAgICAgICAgZmluZEluZGV4ID0gbm9kZUluZGV4O1xuICAgICAgICBzZWFyY2hDaGlsZHJlbi5sZW5ndGggPSAwO1xuICAgICAgICBub2RlLmNoaWxkcmVuICYmIHNlYXJjaENoaWxkcmVuLnB1c2goLi4ubm9kZS5jaGlsZHJlbik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBpZiAoZmluZEluZGV4ID09PSAtMSkgcmV0dXJuIC0xO1xuICAgIH1cbiAgICByZXR1cm4gZmluZEluZGV4O1xuICB9XG5cbiAgZ2V0Q2FjaGU8SyBleHRlbmRzIGtleW9mIElDYWNoZWFibGU+KGluS2V5OiBLLCBpbkluZGV4OiBudW1iZXIpIHtcbiAgICBjb25zdCB7IF9jYWNoZSB9ID0gdGhpcztcbiAgICBjb25zdCBtYXAgPSBfY2FjaGVbaW5LZXldO1xuICAgIHJldHVybiBtYXA/LmdldChpbkluZGV4KTtcbiAgfVxuXG4gIC8qKlxuICAgKiBAaW50ZXJuYWxcbiAgICovXG4gIHByb3RlY3RlZCBfYWRkQ2FjaGU8SyBleHRlbmRzIGtleW9mIElDYWNoZWFibGU+KFxuICAgIGluS2V5OiBLLFxuICAgIGluSW5kZXg6IG51bWJlcixcbiAgICBpblZhbHVlOiBQcm9taXNlPElDYWNoZWFibGVbS10+XG4gICkge1xuICAgIGNvbnN0IHsgX2NhY2hlIH0gPSB0aGlzO1xuICAgIGNvbnN0IG1hcCA9IF9jYWNoZVtpbktleV0gfHwgbmV3IE1hcCgpO1xuICAgIF9jYWNoZVtpbktleV0gPSBtYXA7XG4gICAgbWFwLnNldChpbkluZGV4LCBpblZhbHVlKTtcbiAgICByZXR1cm4gaW5WYWx1ZTtcbiAgfVxuXG4gIC8qKlxuICAgKiBAaW50ZXJuYWxcbiAgICovXG4gIHByb3RlY3RlZCBfZGVsZXRlQ2FjaGU8SyBleHRlbmRzIGtleW9mIElDYWNoZWFibGU+KFxuICAgIGluS2V5OiBLLFxuICAgIGluSW5kZXg6IG51bWJlclxuICApIHtcbiAgICByZXR1cm4gdGhpcy5fY2FjaGVbaW5LZXldPy5kZWxldGUoaW5JbmRleCkgfHwgZmFsc2U7XG4gIH1cbn1cbiIsImV4cG9ydCBjbGFzcyBIZWxwZXIge1xuICBzdGF0aWMgdG9EYXRhVXJsKGluVXJsOiBzdHJpbmcpIHtcbiAgICBjb25zdCBleGVjID0gL15kYXRhOiguKz8pO2Jhc2U2NCwvLmV4ZWMoaW5VcmwpO1xuICAgIGlmICghZXhlYykgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIGluVXJsLnN1YnN0cmluZyhleGVjWzBdLmxlbmd0aCk7XG4gIH1cbn1cbiIsImltcG9ydCB7IEVBY2Nlc3NvckNvbXBvbmVudFR5cGUsIElBY2Nlc3NvclNwYXJzZSB9IGZyb20gJy4uL2dsdGYyLjAnO1xuaW1wb3J0IHsgSVBhcnNlZEFjY2Vzc29yLCBJUGFyc2VkQnVmZmVyVmlldyB9IGZyb20gJy4uL2ludGVybWVkaWF0ZXMnO1xuaW1wb3J0IHsgR0xURiB9IGZyb20gJy4uL21pc2MvZ2x0Zic7XG5pbXBvcnQgeyBIZWxwZXIgfSBmcm9tICcuLi9taXNjL2hlbHBlcic7XG5pbXBvcnQgeyBHTFRGQ29udGV4dENvcmUsIElHTFRGQ29yZVR5cGVzIH0gZnJvbSAnLi9nbHRmLWNvbnRleHQtY29yZSc7XG5cbnR5cGUgSUJhc2VMb2FkYWJsZXMgPSB7XG4gIGJ1ZmZlcnM6IEFycmF5QnVmZmVyO1xuICBidWZmZXJWaWV3czogSVBhcnNlZEJ1ZmZlclZpZXc7XG4gIGFjY2Vzc29yczogSVBhcnNlZEFjY2Vzc29yO1xufTtcblxuZXhwb3J0IGNsYXNzIEdMVEZDb250ZXh0IGV4dGVuZHMgR0xURkNvbnRleHRDb3JlPElCYXNlTG9hZGFibGVzPiB7XG4gIC8qKlxuICAgKiBAaW50ZXJuYWxcbiAgICovXG4gIF9pbmZvOiB7XG4gICAgbG9hZENvdW50OiB7XG4gICAgICBidWZmZXJzOiBudW1iZXI7XG4gICAgICBidWZmZXJWaWV3czogbnVtYmVyO1xuICAgICAgYWNjZXNzb3JzOiBudW1iZXI7XG4gICAgfTtcbiAgfSA9IHtcbiAgICBsb2FkQ291bnQ6IHtcbiAgICAgIGJ1ZmZlcnM6IDAsXG4gICAgICBidWZmZXJWaWV3czogMCxcbiAgICAgIGFjY2Vzc29yczogMCxcbiAgICB9LFxuICB9O1xuXG4gIC8qKlxuICAgKiBGZXRjaCBhIGdsdGYgZmlsZSAodmlhIHVybCksIHRoZW4gcmV0dXJuIGEgbmV3IGBHTFRGQ29udGV4dGAgaW5zdGFuY2UuXG4gICAqIHRocm93IEVycm9yIGlmIGZldGNoaW5nIGZhaWxlZCBvciBwYXJzaW5nIGludmFsaWQuXG4gICAqIEBwYXJhbSBpblVybFxuICAgKiBAcGFyYW0gaW5OYW1lXG4gICAqIEByZXR1cm5zXG4gICAqL1xuICBzdGF0aWMgYXN5bmMgY3JlYXRlKGluVXJsOiBzdHJpbmcsIGluTmFtZT86IHN0cmluZykge1xuICAgIHJldHVybiBmZXRjaChpblVybCkudGhlbihhc3luYyAocmVzKSA9PiB7XG4gICAgICBjb25zdCBhYiA9IGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgICAgY29uc3QgdXJsID0gcmVzLnVybDsgLy8gdXNlIHJlcy51cmwsIGl0J3MgYWJzb2x1dGUuXG4gICAgICByZXR1cm4gdGhpcy5mcm9tUmF3KEdMVEZDb250ZXh0LCBhYiwgdXJsLCBpbk5hbWUpO1xuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgbG9hZEJ1ZmZlcihpbk5hbWVPckluZGV4OiBudW1iZXIgfCBzdHJpbmcgfCBSZWdFeHApIHtcbiAgICBjb25zdCBpbkVsZW1lbnQgPSB0aGlzLl9nZXRFbGVtZW50T3JFcnIoJ2J1ZmZlcnMnLCBpbk5hbWVPckluZGV4KTtcbiAgICBjb25zdCB7IGluZGV4LCB2YWx1ZSB9ID0gaW5FbGVtZW50O1xuICAgIGNvbnN0IGNhY2hlID0gdGhpcy5nZXRDYWNoZSgnYnVmZmVycycsIGluZGV4KTtcbiAgICBpZiAoY2FjaGUpIHJldHVybiBjYWNoZTtcblxuICAgIC8vIGxvYWQgbmV3XG4gICAgY29uc3QgeyB1cmkgfSA9IHZhbHVlO1xuICAgIGlmICghdXJpKSB0aHJvdyBuZXcgRXJyb3IoYGludmFsaWQgYnVmZmVyczogbm8gdXJpLi4uYCk7XG5cbiAgICBjb25zdCBkYXRhVXJsID0gSGVscGVyLnRvRGF0YVVybCh1cmkpO1xuICAgIGlmIChkYXRhVXJsKSB0aHJvdyBuZXcgRXJyb3IoJ1RPRE86IGJhc2U2NCB1cmwuLi4nKTtcblxuICAgIHRoaXMuX2luZm8ubG9hZENvdW50LmJ1ZmZlcnMrKztcblxuICAgIGNvbnN0IG5ld0NhY2hlID0gZmV0Y2godGhpcy5yZXNvbHZlU3ViVXJsKHVyaSkpXG4gICAgICAudGhlbigocmVzKSA9PiByZXMuYXJyYXlCdWZmZXIoKSlcbiAgICAgIC5jYXRjaCgoZXJyKSA9PiB7XG4gICAgICAgIHRoaXMuX2RlbGV0ZUNhY2hlKCdidWZmZXJzJywgaW5kZXgpO1xuICAgICAgICB0aHJvdyBlcnI7XG4gICAgICB9KTtcblxuICAgIC8vIGFkZCB0byBjYWNoZVxuICAgIHRoaXMuX2FkZENhY2hlKCdidWZmZXJzJywgaW5kZXgsIG5ld0NhY2hlKTtcbiAgICByZXR1cm4gbmV3Q2FjaGU7XG4gIH1cblxuICBhc3luYyBsb2FkQnVmZmVyVmlldyhpbk5hbWVPckluZGV4OiBudW1iZXIgfCBzdHJpbmcgfCBSZWdFeHApIHtcbiAgICBjb25zdCBpbkVsZW1lbnQgPSB0aGlzLl9nZXRFbGVtZW50T3JFcnIoJ2J1ZmZlclZpZXdzJywgaW5OYW1lT3JJbmRleCk7XG4gICAgY29uc3QgeyBpbmRleCwgdmFsdWUgfSA9IGluRWxlbWVudDtcbiAgICBjb25zdCBjYWNoZSA9IHRoaXMuZ2V0Q2FjaGUoJ2J1ZmZlclZpZXdzJywgaW5kZXgpO1xuICAgIGlmIChjYWNoZSkgcmV0dXJuIGNhY2hlO1xuXG4gICAgdGhpcy5faW5mby5sb2FkQ291bnQuYnVmZmVyVmlld3MrKztcblxuICAgIGNvbnN0IG5ld0NhY2hlID0gdGhpcy5sb2FkQnVmZmVyKHZhbHVlLmJ1ZmZlcilcbiAgICAgIC50aGVuKChhYikgPT4ge1xuICAgICAgICBjb25zdCB7IGJ5dGVMZW5ndGgsIGJ5dGVPZmZzZXQgPSAwLCBieXRlU3RyaWRlLCB0YXJnZXQsIG5hbWUgfSA9IHZhbHVlO1xuICAgICAgICBjb25zdCBkYXRhID0gbmV3IFVpbnQ4QXJyYXkoYWIsIGJ5dGVPZmZzZXQsIGJ5dGVMZW5ndGgpO1xuICAgICAgICByZXR1cm4geyBkYXRhLCBieXRlU3RyaWRlLCB0YXJnZXQsIG5hbWUgfTtcbiAgICAgIH0pXG4gICAgICAuY2F0Y2goKGVycikgPT4ge1xuICAgICAgICB0aGlzLl9kZWxldGVDYWNoZSgnYnVmZmVyVmlld3MnLCBpbmRleCk7XG4gICAgICAgIHRocm93IGVycjtcbiAgICAgIH0pO1xuXG4gICAgdGhpcy5fYWRkQ2FjaGUoJ2J1ZmZlclZpZXdzJywgaW5kZXgsIG5ld0NhY2hlKTtcbiAgICByZXR1cm4gbmV3Q2FjaGU7XG4gIH1cblxuICBhc3luYyBsb2FkQWNjZXNzb3IoaW5OYW1lT3JJbmRleDogbnVtYmVyIHwgc3RyaW5nIHwgUmVnRXhwKSB7XG4gICAgY29uc3QgaW5FbGVtZW50ID0gdGhpcy5fZ2V0RWxlbWVudE9yRXJyKCdhY2Nlc3NvcnMnLCBpbk5hbWVPckluZGV4KTtcbiAgICBjb25zdCB7IGluZGV4LCB2YWx1ZSB9ID0gaW5FbGVtZW50O1xuICAgIGNvbnN0IGNhY2hlID0gdGhpcy5nZXRDYWNoZSgnYWNjZXNzb3JzJywgaW5kZXgpO1xuICAgIGlmIChjYWNoZSkgcmV0dXJuIGNhY2hlO1xuXG4gICAgdGhpcy5faW5mby5sb2FkQ291bnQuYWNjZXNzb3JzKys7XG5cbiAgICBjb25zdCBuZXdDYWNoZSA9IG5ldyBQcm9taXNlPElQYXJzZWRBY2Nlc3Nvcj4oYXN5bmMgKHJlc29sdmUpID0+IHtcbiAgICAgIGNvbnN0IHtcbiAgICAgICAgYnVmZmVyVmlldzogYnVmZmVyVmlld0luZGV4LFxuICAgICAgICBieXRlT2Zmc2V0OiBhQnl0ZU9mZnNldCA9IDAsXG4gICAgICAgIGNvbXBvbmVudFR5cGUsXG4gICAgICAgIHR5cGU6IGFUeXBlLFxuICAgICAgICBjb3VudDogYUNvdW50LFxuICAgICAgICBub3JtYWxpemVkLFxuICAgICAgICBtaW4sXG4gICAgICAgIG1heCxcbiAgICAgICAgc3BhcnNlLFxuICAgICAgfSA9IHZhbHVlO1xuXG4gICAgICBjb25zdCBkYXRhVHlwZSA9IEdMVEYuZ2V0Q29tcG9uZW50VHlwZWRBcnJheShjb21wb25lbnRUeXBlKTtcbiAgICAgIGNvbnN0IG5Db21wb25lbnRzID0gR0xURi5nZXROdW1Db21wb25lbnRzKGFUeXBlKTtcbiAgICAgIGNvbnN0IGVsZW1lbnRTaXplID0gZGF0YVR5cGUuQllURVNfUEVSX0VMRU1FTlQgKiBuQ29tcG9uZW50cztcbiAgICAgIGxldCBvdXREYXRhO1xuXG4gICAgICBpZiAoYnVmZmVyVmlld0luZGV4ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgY29uc3QgYnVmZmVyVmlld0RhdGEgPSBhd2FpdCB0aGlzLmxvYWRCdWZmZXJWaWV3KGJ1ZmZlclZpZXdJbmRleCk7XG4gICAgICAgIGNvbnN0IHsgYnl0ZVN0cmlkZSwgZGF0YTogYkRhdGEgfSA9IGJ1ZmZlclZpZXdEYXRhO1xuICAgICAgICBpZiAoIWJEYXRhKVxuICAgICAgICAgIHRocm93IG5ldyBFcnJvcihcbiAgICAgICAgICAgIGBpbXBvc3NpYmxlOiBidWZmZXJWaWV3WyR7YnVmZmVyVmlld0luZGV4fV0gbm8gZGF0YS4uLmBcbiAgICAgICAgICApO1xuICAgICAgICBpZiAoYnl0ZVN0cmlkZSAhPT0gdW5kZWZpbmVkICYmIGJ5dGVTdHJpZGUgIT09IGVsZW1lbnRTaXplKSB7XG4gICAgICAgICAgLy8gSXQgbWVhbnMgdGhlIGFjY2Vzc29yIHZhbHVlcyBhcmUgbm90IHRpZ2h0bHktcGFja2VkISBGcm9tIHRoZSBET0M6XG4gICAgICAgICAgLy8gMS4gLi4udGhlIGxvY2F0aW9ucyBvZiB0aGUgc3Vic2VxdWVudCBkYXRhIGVsZW1lbnRzIGFyZSBjb250cm9sbGVkIGJ5IHRoZSBidWZmZXJWaWV3LmJ5dGVTdHJpZGUgcHJvcGVydHkuXG4gICAgICAgICAgLy8gKCBodHRwczovL3JlZ2lzdHJ5Lmtocm9ub3Mub3JnL2dsVEYvc3BlY3MvMi4wL2dsVEYtMi4wLmh0bWwjYWNjZXNzb3JzLW92ZXJ2aWV3IClcbiAgICAgICAgICAvLyAyLiBXaGVuIGFjY2Vzc29yIHZhbHVlcyBhcmUgbm90IHRpZ2h0bHktcGFja2VkIChpLmUuLCBidWZmZXJWaWV3LmJ5dGVTdHJpZGUgaXMgZ3JlYXRlciB0aGFuIGVsZW1lbnTigJlzIGJ5dGUgbGVuZ3RoKSxcbiAgICAgICAgICAvLyBpdGVyYXRpb24gb3ZlciB0aGUgY3JlYXRlZCBkYXRhIHZpZXcgd291bGQgbmVlZCB0byB0YWtlIGludGVybGVhdmVkIHZhbHVlcyBpbnRvIGFjY291bnQgKGkuZS4sIHNraXAgdGhlbSkuXG4gICAgICAgICAgLy8gKCBodHRwczovL3JlZ2lzdHJ5Lmtocm9ub3Mub3JnL2dsVEYvc3BlY3MvMi4wL2dsVEYtMi4wLmh0bWwjZGF0YS1hbGlnbm1lbnQgKVxuICAgICAgICAgIC8vIGRlYnVnIHRlc3Q6IHNob3VsZCBuZXZlciBoYXBwZW5lZC5cbiAgICAgICAgICBpZiAoYnl0ZVN0cmlkZSA8IGVsZW1lbnRTaXplKVxuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdiYWQgZGF0YTogYnl0ZVN0cmlkZSA8IGVsZW1lbnRTaXplIScpO1xuICAgICAgICAgIGNvbnN0IHVpbnQ4QXJyYXkgPSBuZXcgVWludDhBcnJheShhQ291bnQgKiBlbGVtZW50U2l6ZSk7XG4gICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBhQ291bnQ7IGkrKykge1xuICAgICAgICAgICAgZm9yIChsZXQgaiA9IDA7IGogPCBlbGVtZW50U2l6ZTsgaisrKSB7XG4gICAgICAgICAgICAgIHVpbnQ4QXJyYXlbaSAqIGVsZW1lbnRTaXplICsgal0gPVxuICAgICAgICAgICAgICAgIGJEYXRhW2kgKiBieXRlU3RyaWRlICsgYUJ5dGVPZmZzZXQgKyBqXTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgICAgb3V0RGF0YSA9IG5ldyBkYXRhVHlwZSh1aW50OEFycmF5LmJ1ZmZlcik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3Qgb2Zmc2V0ID0gYkRhdGEuYnl0ZU9mZnNldCArIGFCeXRlT2Zmc2V0O1xuICAgICAgICAgIGNvbnN0IGNvdW50ID0gYUNvdW50ICogbkNvbXBvbmVudHM7IC8vIGFEYXRhRWxlbWVudFNpemUgPSA0XG4gICAgICAgICAgb3V0RGF0YSA9IG5ldyBkYXRhVHlwZShiRGF0YS5idWZmZXIsIG9mZnNldCwgY291bnQpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBhY2Nlc3NvciB3aXRoIG5vIGJ1ZmZlclZpZXcsIGZyb20gdGhlIERPQzpcbiAgICAgICAgLy8gLi4uIFdoZW4gKGJ1ZmZlclZpZXcpIHVuZGVmaW5lZCwgdGhlIGFjY2Vzc29yIE1VU1QgYmUgaW5pdGlhbGl6ZWQgd2l0aCB6ZXJvcztcbiAgICAgICAgLy8gc3BhcnNlIHByb3BlcnR5IG9yIGV4dGVuc2lvbnMgTUFZIG92ZXJyaWRlIHplcm9zIHdpdGggYWN0dWFsIHZhbHVlcy5cbiAgICAgICAgY29uc29sZS5sb2coYHBhcnNlIGFjY2Vzc29yWyR7aW5kZXh9XTogbmV3IGVtcHR5YCk7XG4gICAgICAgIG91dERhdGEgPSBuZXcgZGF0YVR5cGUoYUNvdW50ICogbkNvbXBvbmVudHMpO1xuICAgICAgfVxuXG4gICAgICBpZiAoc3BhcnNlKVxuICAgICAgICBvdXREYXRhID0gYXdhaXQgdGhpcy5fcGFyc2VTcGFyc2Uoc3BhcnNlLCBvdXREYXRhLCBjb21wb25lbnRUeXBlKTtcblxuICAgICAgcmV0dXJuIHJlc29sdmUoeyBkYXRhOiBvdXREYXRhLCBtaW4sIG1heCwgbm9ybWFsaXplZCB9KTtcbiAgICB9KS5jYXRjaCgoZXJyKSA9PiB7XG4gICAgICB0aGlzLl9kZWxldGVDYWNoZSgnYWNjZXNzb3JzJywgaW5kZXgpO1xuICAgICAgdGhyb3cgZXJyO1xuICAgIH0pO1xuICAgIHRoaXMuX2FkZENhY2hlKCdhY2Nlc3NvcnMnLCBpbmRleCwgbmV3Q2FjaGUpO1xuICAgIHJldHVybiBuZXdDYWNoZTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgX3BhcnNlU3BhcnNlKFxuICAgIGluU3BhcnNlOiBJQWNjZXNzb3JTcGFyc2UsXG4gICAgaW5EYXRhOlxuICAgICAgfCBJbnQ4QXJyYXlcbiAgICAgIHwgVWludDhBcnJheVxuICAgICAgfCBJbnQxNkFycmF5XG4gICAgICB8IFVpbnQxNkFycmF5XG4gICAgICB8IFVpbnQzMkFycmF5XG4gICAgICB8IEZsb2F0MzJBcnJheSxcbiAgICBpbkJhc2VDb21wb25lbnRUeXBlOiBFQWNjZXNzb3JDb21wb25lbnRUeXBlXG4gICkge1xuICAgIGNvbnN0IHtcbiAgICAgIGNvdW50LFxuICAgICAgaW5kaWNlczoge1xuICAgICAgICBidWZmZXJWaWV3OiBpQnVmZmVyVmlld0luZGV4LFxuICAgICAgICBjb21wb25lbnRUeXBlOiBpQ29tcG9uZW50VHlwZSxcbiAgICAgICAgYnl0ZU9mZnNldDogaUJ5dGVPZmZzZXQgPSAwLFxuICAgICAgfSxcbiAgICAgIHZhbHVlczogeyBidWZmZXJWaWV3OiB2QnVmZmVyVmlld0luZGV4LCBieXRlT2Zmc2V0OiB2Qnl0ZU9mZnNldCA9IDAgfSxcbiAgICB9ID0gaW5TcGFyc2U7XG5cbiAgICBjb25zdCBbeyBkYXRhOiBpRGF0YSB9LCB7IGRhdGE6IHZEYXRhIH1dID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgdGhpcy5sb2FkQnVmZmVyVmlldyhpQnVmZmVyVmlld0luZGV4KSxcbiAgICAgIHRoaXMubG9hZEJ1ZmZlclZpZXcodkJ1ZmZlclZpZXdJbmRleCksXG4gICAgXSk7XG5cbiAgICBjb25zdCBpbmRpY2VzQXJyYXlUeXBlID0gR0xURi5nZXRDb21wb25lbnRUeXBlZEFycmF5KGlDb21wb25lbnRUeXBlKTtcbiAgICBjb25zdCByZXBsYWNlSW5kaWNlcyA9IG5ldyBpbmRpY2VzQXJyYXlUeXBlKFxuICAgICAgaURhdGEuYnVmZmVyLFxuICAgICAgaURhdGEuYnl0ZU9mZnNldCArIGlCeXRlT2Zmc2V0LFxuICAgICAgaURhdGEuYnl0ZUxlbmd0aCAvIGluZGljZXNBcnJheVR5cGUuQllURVNfUEVSX0VMRU1FTlRcbiAgICApO1xuXG4gICAgY29uc3QgdmFsdWVBcnJheVR5cGUgPSBHTFRGLmdldENvbXBvbmVudFR5cGVkQXJyYXkoaW5CYXNlQ29tcG9uZW50VHlwZSk7XG4gICAgY29uc3QgcmVwbGFjZVZhbHVlcyA9IG5ldyB2YWx1ZUFycmF5VHlwZShcbiAgICAgIHZEYXRhLmJ1ZmZlcixcbiAgICAgIHZEYXRhLmJ5dGVPZmZzZXQgKyB2Qnl0ZU9mZnNldCxcbiAgICAgIHZEYXRhLmJ5dGVMZW5ndGggLyB2YWx1ZUFycmF5VHlwZS5CWVRFU19QRVJfRUxFTUVOVFxuICAgICk7XG5cbiAgICBjb25zdCBuQ29tcG9uZW50cyA9IHJlcGxhY2VWYWx1ZXMubGVuZ3RoIC8gcmVwbGFjZUluZGljZXMubGVuZ3RoO1xuXG4gICAgY29uc3Qgb3V0ID0gaW5EYXRhLnNsaWNlKCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHJlcGxhY2VJbmRleCA9IHJlcGxhY2VJbmRpY2VzW2ldO1xuICAgICAgZm9yIChsZXQgaiA9IDA7IGogPCBuQ29tcG9uZW50czsgaisrKSB7XG4gICAgICAgIG91dFtyZXBsYWNlSW5kZXggKiBuQ29tcG9uZW50cyArIGpdID1cbiAgICAgICAgICByZXBsYWNlVmFsdWVzW2kgKiBuQ29tcG9uZW50cyArIGpdO1xuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICBwcml2YXRlIF9nZXRFbGVtZW50T3JFcnI8SyBleHRlbmRzIGtleW9mIElHTFRGQ29yZVR5cGVzPihcbiAgICBpbktleTogSyxcbiAgICBpbk5hbWVPckluZGV4OiBudW1iZXIgfCBzdHJpbmcgfCBSZWdFeHBcbiAgKSB7XG4gICAgY29uc3QgaW5FbGVtZW50ID0gdGhpcy5nZXRJbmRleGVkRWxlbWVudChpbktleSwgaW5OYW1lT3JJbmRleCk7XG4gICAgaWYgKCFpbkVsZW1lbnQpIHRocm93IG5ldyBFcnJvcihgJHtpbktleX1bJHtpbk5hbWVPckluZGV4fV0gbm90IGZvdW5kYCk7XG4gICAgcmV0dXJuIGluRWxlbWVudDtcbiAgfVxuXG4gIHJlc29sdmVTdWJVcmwoaW5Vcmw6IHN0cmluZykge1xuICAgIHJldHVybiBuZXcgVVJMKGluVXJsLCB0aGlzLnVybCkudG9TdHJpbmcoKTtcbiAgfVxufVxuIiwiaW1wb3J0IHsgSUFic3RyYWN0R2x0Zk5vZGUsIElOYW1hYmxlIH0gZnJvbSAnLi9hYnN0cmFjdC1nbHRmLW5vZGUnO1xuXG5leHBvcnQgaW50ZXJmYWNlIElTYW1wbGVyIGV4dGVuZHMgSUFic3RyYWN0R2x0Zk5vZGUsIElOYW1hYmxlIHtcbiAgLyoqXG4gICAqIE1hZ25pZmljYXRpb24gZmlsdGVyLlxuICAgKi9cbiAgbWFnRmlsdGVyPzogRVNhbXBsZXJGaWx0ZXIuTElORUFSIHwgRVNhbXBsZXJGaWx0ZXIuTkVBUkVTVDtcblxuICAvKipcbiAgICogTWluaWZpY2F0aW9uIGZpbHRlci5cbiAgICovXG4gIG1pbkZpbHRlcj86IEVTYW1wbGVyRmlsdGVyO1xuXG4gIC8qKlxuICAgKiBTIChVKSB3cmFwcGluZyBtb2RlLlxuICAgKiBObywgZGVmYXVsdDogMTA0OTcgKEVTYW1wbGVyV3JhcC5SRVBFQVQpXG4gICAqL1xuICB3cmFwUz86IEVTYW1wbGVyV3JhcDtcblxuICAvKipcbiAgICogVCAoVikgd3JhcHBpbmcgbW9kZS5cbiAgICogTm8sIGRlZmF1bHQ6IDEwNDk3IChFU2FtcGxlcldyYXAuUkVQRUFUKVxuICAgKi9cbiAgd3JhcFQ/OiBFU2FtcGxlcldyYXA7XG59XG5cbmV4cG9ydCBlbnVtIEVTYW1wbGVyRmlsdGVyIHtcbiAgTkVBUkVTVCA9IDk3MjgsXG4gIExJTkVBUiA9IDk3MjksXG4gIE5FQVJFU1RfTUlQTUFQX05FQVJFU1QgPSA5OTg0LFxuICBMSU5FQVJfTUlQTUFQX05FQVJFU1QgPSA5OTg1LFxuICBORUFSRVNUX01JUE1BUF9MSU5FQVIgPSA5OTg2LFxuICBMSU5FQVJfTUlQTUFQX0xJTkVBUiA9IDk5ODcsXG59XG5cbmV4cG9ydCBlbnVtIEVTYW1wbGVyV3JhcCB7XG4gIENMQU1QX1RPX0VER0UgPSAzMzA3MSxcbiAgTUlSUk9SRURfUkVQRUFUID0gMzM2NDgsXG4gIFJFUEVBVCA9IDEwNDk3LFxufVxuIiwiY29uc3QgVkVSU0lPTiA9IGBbVklde3ZlcnNpb259Wy9WSV1gO1xuY29uc3QgTEFTVF9VUERBVEUgPSBgW1ZJXXtkYXRlfVsvVkldYDtcbmV4cG9ydCB7IFZFUlNJT04sIExBU1RfVVBEQVRFIH07XG5cbmV4cG9ydCB7IElJbmRleGVkRWxlbWVudCB9IGZyb20gJy4vY29udGV4dC9hcnJheS1yZWNvcmQtY29udGV4dCc7XG5leHBvcnQgeyBHTFRGQ29udGV4dENvcmUgfSBmcm9tICcuL2NvbnRleHQvZ2x0Zi1jb250ZXh0LWNvcmUnO1xuZXhwb3J0IHsgR0xURkNvbnRleHQgfSBmcm9tICcuL2NvbnRleHQvZ2x0Zi1jb250ZXh0JztcbmV4cG9ydCB7IEltbXV0YWJsZSB9IGZyb20gJy4vbWlzYy9pbW11dGFibGUnO1xuZXhwb3J0IHsgR0xURiB9IGZyb20gJy4vbWlzYy9nbHRmJztcbmV4cG9ydCB7IElUeXBlZEFycmF5LCBJVHlwZWRBcnJheUNvbnN0cnVjdG9yIH0gZnJvbSAnLi9taXNjL3R5cGVkLWFycmF5JztcbmV4cG9ydCAqIGZyb20gJy4vZ2x0ZjIuMCc7XG4iXSwibmFtZXMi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
