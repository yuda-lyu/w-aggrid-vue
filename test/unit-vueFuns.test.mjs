//元件碼之模組層函數與方法之單元測試: 方法選項之讀取與提示(規則帳本 R01)、使用端函數拋錯之處置(R07、R29、R37)、showKeys 之設定基準(R35)、欄位查找之次數(R32)、過濾時讀取拋錯(R33)
//層級 unit-: 以 test/tools/vueScript.mjs 於 node 執行元件碼之 <script>, 以最小之假實例與假表格(ag-grid api)呼叫, 不起瀏覽器; 真瀏覽器之行為由 e2e-optKeep、e2e-showKeys、e2e-pinnedRows、e2e-kpCellFormat、e2e-filterall、e2e-download-extended、e2e-upload-matrix、api-consoleNoValues 驗
import assert from 'assert/strict'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import genFindColumns from '../src/js/genFindColumns.mjs'
import { loadVueScript } from './tools/vueScript.mjs'


//genCol, 假 Column 物件: field 為欄位 key, id 為 ag-grid 之欄 id
let genCol = (field, id = String(field), hide = false) => {
    let col = {
        hide,
        getColDef: () => ({ field }),
        getColId: () => id,
        isVisible: () => !col.hide,
        isPinned: () => false,
        isCellEditable: () => true,
    }
    return col
}

//genApi, 假表格: 以 cols 建立, 記錄 getColumns 之次數與 setGridOption、applyColumnState 之引數
let genApi = (cols, rows = []) => {
    let api = {
        nGetColumns: 0,
        options: {},
        states: [],
        filterModel: {},
        updates: [],
        getColumns: () => {
            api.nGetColumns++
            return cols
        },
        getAllGridColumns: () => cols,
        applyColumnState: (p) => {
            api.states.push(p)
            p.state.forEach((s) => {
                cols.find((c) => c.getColId() === s.colId).hide = s.hide
            })
        },
        setGridOption: (k, v) => {
            api.options[k] = v
        },
        getFilterModel: () => api.filterModel,
        forEachNodeAfterFilterAndSort: (f) => {
            rows.forEach((data, i) => f({ id: String(i), data }, i))
        },
        applyTransaction: (p) => {
            api.updates.push(p)
        },
        refreshCells: () => {},
        listeners: [],
        addEventListener: (name, f) => {
            api.listeners.push([name, f])
        },
        removeEventListener: (name, f) => {
            api.listeners = api.listeners.filter((l) => l[0] !== name || l[1] !== f)
        },
    }
    return api
}

//captureConsole, 執行 fun 期間收集 console.log、warn、error 之引數, 結束後還原
let captureConsole = async (fun) => {
    let logs = []
    let olds = {}
    for (let k of ['log', 'warn', 'error']) {
        olds[k] = console[k]
        console[k] = (...args) => logs.push([k, ...args])
    }
    try {
        await fun()
    }
    finally {
        Object.assign(console, olds)
    }
    return logs
}


describe('unit-vueFuns:選項讀取與提示、使用端函數拋錯、showKeys之設定基準', function() {

    //dls, 觸發下載之各次引數; picks, 選檔之結果
    let dls = []
    let picks = []
    let sheets = null
    let v = null
    let methods = null
    let computed = null

    before(async function() {
        this.timeout(60000)
        v = await loadVueScript(['genOptReader', 'getShownBase', 'logFunThrew', 'logFunReturn', 'findColumn'], {
            downloadExcelFileFromData: async (...args) => {
                dls.push(args)
                return {}
            },
            domShowInputAndGetFilesU8Arrs: async () => picks,
            getDataFromExcelFileU8Arr: async () => sheets,
        })
        methods = v.component.methods
        computed = v.component.computed
    })

    beforeEach(function() {
        getOptReader.resetWarned() //提示之去重以行程計, 各案重設而不受其他案影響
        dls = []
        picks = []
        sheets = null
    })

    //genVo, 假元件實例: 只含各方法所讀之欄位
    let genVo = (p = {}) => {
        let vo = {
            opt: { keys: ['a', 'b'], rows: [] },
            keys: ['a', 'b'],
            rows: [{ a: 1, b: 2 }],
            kpHead: {},
            kpHeadHide: {},
            kpCellFormat: {},
            kpRowStyle: {},
            shown: null,
            shownBase: null,
            funIssues: new Set(),
            pinnSnap: { top: null, bottom: null },
            rowsFrom: { act: null, load: null, rowsIn: null, nEdit: 0, nEditUsed: 0, seen: { rows: null, mark: null } },
            api: null,
            getApi: () => vo.api,
            $nextTick: async () => {},
            ...p,
        }
        return vo
    }

    describe('genOptReader(R01)', function() {

        //同一案內 tag 之方法名逐次不同: 同一鍵同一原因於行程內只提示一次
        it('VF1 debug 恰為 true 才提示, 字樣依 wsemi getOptReader; 未給予(undefined、null)不提示而用預設', async function() {
            let isbol = (x) => typeof x === 'boolean'
            for (let debug of [undefined, false, null, 1, 'true', {}]) {
                let logs = await captureConsole(() => {
                    let rd = v.genOptReader(genVo(), 'vf1a', { debug }, { k: 'x' })
                    assert.equal(rd('k', false, isbol, 'a boolean', 'false'), false)
                })
                assert.deepEqual(logs, [], String(debug))
            }
            let logs = await captureConsole(() => {
                let rd = v.genOptReader(genVo(), 'vf1b', { debug: true }, { k: 'x', n: null, u: undefined, g: true })
                assert.equal(rd('n', false, isbol, 'a boolean', 'false'), false)
                assert.equal(rd('u', false, isbol, 'a boolean', 'false'), false)
                assert.equal(rd('g', false, isbol, 'a boolean', 'false'), true)
                assert.equal(rd('k', false, isbol, 'a boolean', 'false'), false)
            })
            assert.deepEqual(logs.map((r) => r.slice(0, 2)), [['warn', '[w-aggrid-vue vf1b] invalid opt.k: must be a boolean, using default false']])
        })

        it('VF2 提示交給該次呼叫之 funLog, 未給或非函數者交給元件之 opt.funLog; 不再寫 console', async function() {
            let read = (vo, name, opt) => v.genOptReader(vo, name, { debug: true, ...opt }, { k: 'x' })('k', 0, (x) => x === 1, '1', '0')
            let own = []
            let comp = []
            let vo = genVo()
            vo.opt.funLog = (...args) => comp.push(args)
            let logs = await captureConsole(() => {
                read(vo, 'vf2a', { funLog: (...args) => own.push(args) })
                read(vo, 'vf2b', {})
                read(vo, 'vf2c', { funLog: 'x' })
            })
            assert.deepEqual(logs, [])
            assert.deepEqual(own, [['[w-aggrid-vue vf2a] invalid opt.k: must be 1, using default 0', { fn: 'w-aggrid-vue vf2a', reason: 'invalid', key: 'k' }]])
            assert.deepEqual(comp.map((r) => r[0]), ['[w-aggrid-vue vf2b] invalid opt.k: must be 1, using default 0', '[w-aggrid-vue vf2c] invalid opt.k: must be 1, using default 0'])
        })

        it('VF3 debug、funLog 讀取即拋錯者視為未給予, 不影響取值; 元件之 opt 不可用時亦同', async function() {
            let bad = {}
            for (let k of ['debug', 'funLog']) {
                Object.defineProperty(bad, k, {
                    enumerable: true,
                    get: () => {
                        throw new Error(`read ${k}`)
                    }
                })
            }
            let logs = await captureConsole(() => {
                assert.equal(v.genOptReader(genVo(), 'vf3a', bad, { k: 'x' })('k', 0, (x) => x === 1, '1', '0'), 0)
                assert.equal(v.genOptReader(genVo({ opt: bad }), 'vf3b', { debug: true }, { k: 1 })('k', 0, (x) => x === 1, '1', '0'), 1)
                assert.equal(v.genOptReader(genVo({ opt: null }), 'vf3c', {}, { k: 1 })('k', 0, (x) => x === 1, '1', '0'), 1)
            })
            assert.deepEqual(logs, [])
        })

    })

    //R01: 各方法之選項, 有給予但無效者用預設並提示(debug 為 true)
    describe('downloadData、uploadData、showKeys 之選項(R01、R16)', function() {

        //run, 呼叫 downloadData 並收集提示; 去重以行程計, 故各案之無效值皆於同一次呼叫驗完
        let run = async (opt, p = {}) => {
            let msgs = []
            let vo = genVo(p)
            let mat = methods.downloadData.call(vo, opt === undefined ? opt : { funLog: (m) => msgs.push(m), ...opt })
            return { mat, msgs, args: dls[dls.length - 1] }
        }

        it('VF4 downloadData 之 7 鍵: 無效值用預設並各提示一次', async function() {
            let r = await run({ debug: true, funGetKeysHook: 1, funGetLtdtHook: 'x', funGetMatHook: {}, useHead: 'true', useFormat: 0, kpColumnFormat: 'x', fileName: 5 }, { kpHead: { a: 'A' }, kpCellFormat: { a: () => 'fmt' } })
            assert.deepEqual(r.mat, [['a', 'b'], ['fmt', 2]], '表頭用 key、依格式化函數')
            assert.equal(r.args[0], 'data.xlsx')
            assert.deepEqual(r.args[3].columnFormats, [null, null])
            assert.deepEqual(r.msgs, [
                '[w-aggrid-vue downloadData] invalid opt.funGetKeysHook: must be a function, using default null',
                '[w-aggrid-vue downloadData] invalid opt.funGetLtdtHook: must be a function, using default null',
                '[w-aggrid-vue downloadData] invalid opt.funGetMatHook: must be a function, using default null',
                '[w-aggrid-vue downloadData] invalid opt.useHead: must be a boolean, using default false',
                '[w-aggrid-vue downloadData] invalid opt.useFormat: must be a boolean, using default true',
                '[w-aggrid-vue downloadData] invalid opt.kpColumnFormat: must be an object, using default {}',
                '[w-aggrid-vue downloadData] invalid opt.fileName: must be a non-empty string, using default \'data.xlsx\'',
            ])
        })

        it('VF5 downloadData 之有效值照用, 未給予者用預設', async function() {
            let r = await run({ useHead: true, useFormat: false, kpColumnFormat: { b: '0.00' }, funGetKeysHook: (ks) => [...ks, 5], funGetLtdtHook: (ds) => ds.map((d) => ({ ...d, b: 9 })), funGetMatHook: (m) => [...m, ['z']] }, { kpHead: { a: 'A' }, kpCellFormat: { a: () => 'fmt' } })
            assert.deepEqual(r.mat, [['A', 'b', 5], [1, 9, ''], ['z']])
            assert.deepEqual(r.args[3].columnFormats, [null, '0.00', null])
            assert.deepEqual(r.msgs, [])
            for (let opt of [undefined, {}, { useHead: null, useFormat: null, funGetKeysHook: null, kpColumnFormat: null, fileName: null }]) {
                let t = await run(opt, { kpHead: { a: 'A' }, kpCellFormat: { a: () => 'fmt' } })
                assert.deepEqual(t.mat, [['a', 'b'], ['fmt', 2]])
                assert.equal(t.args[0], 'data.xlsx')
            }
        })

        //R16: 未以 .xlsx 結尾(不分大小寫)即補上
        it('VF6 檔名未以 .xlsx 結尾(不分大小寫)者補上, 已有者不變', async function() {
            let cases = [['report', 'report.xlsx'], ['a.b', 'a.b.xlsx'], ['v1.2', 'v1.2.xlsx'], ['x.xls', 'x.xls.xlsx'], ['x.csv', 'x.csv.xlsx'], ['xlsx', 'xlsx.xlsx'], ['a.xlsx.bak', 'a.xlsx.bak.xlsx'], ['a_xlsx', 'a_xlsx.xlsx'], ['a.xlsx', 'a.xlsx'], ['A.XLSX', 'A.XLSX'], ['a.Xlsx', 'a.Xlsx'], ['a.b.xlsx', 'a.b.xlsx']]
            for (let [fileName, e] of cases) {
                let r = await run({ fileName })
                assert.equal(r.args[0], e, fileName)
            }
        })

        it('VF7 funGetKeysHook 之元素須為非空字串或有限數值, 錯誤訊息如實說明', async function() {
            for (let k of [null, '', Infinity, NaN, {}, true]) {
                await assert.rejects(run({ funGetKeysHook: () => ['a', k] }), { message: '[w-aggrid-vue] downloadData: funGetKeysHook must return an array of non-empty strings or finite numbers' }, String(k))
            }
            assert.deepEqual((await run({ funGetKeysHook: () => ['a', 5] })).mat, [['a', 5], [1, '']])
        })

        it('VF8 uploadData 之 3 鍵: 無效值用預設並各提示一次, 有效值照用', async function() {
            let up = async (opt) => {
                let msgs = []
                let got = null
                picks = [{ u8a: new Uint8Array() }]
                sheets = [{ data: [{ a: '0' }] }, { data: [{ a: '1' }] }]
                let vo = genVo({ opt: { keys: ['a'], rows: [{ a: 'old' }] }, keys: ['a'], agRowsSave: null })
                //寫入之後之更新流程需表格, 於取得將寫入之列後即止
                vo.$nextTick = async () => {}
                Object.defineProperty(vo.opt, 'rows', {
                    get: () => vo.rowsOld || [{ a: 'old' }],
                    set: (rs) => {
                        got = rs
                    },
                    enumerable: true
                })
                await methods.uploadData.call(vo, { funLog: (m) => msgs.push(m), ...opt }).catch(() => {})
                return { got, msgs }
            }
            let r = await up({ debug: true, beforeUpload: 'x', uploadMode: 'APPEND', parseSheetInd: -1 })
            assert.deepEqual(r.got, [{ a: '0' }], '取代、第 0 個分頁、不處理數據')
            assert.deepEqual(r.msgs, [
                '[w-aggrid-vue uploadData] invalid opt.beforeUpload: must be a function, using default null',
                '[w-aggrid-vue uploadData] invalid opt.uploadMode: must be one of \'replace\', \'append\', using default \'replace\'',
                '[w-aggrid-vue uploadData] invalid opt.parseSheetInd: must be a non-negative integer, using default 0',
            ])
            for (let parseSheetInd of [Infinity, 1.5, true, '', 'x', null, undefined]) {
                assert.deepEqual((await up({ parseSheetInd })).got, [{ a: '0' }], String(parseSheetInd))
            }
            assert.deepEqual((await up({ parseSheetInd: '1' })).got, [{ a: '1' }])
            assert.deepEqual((await up({ uploadMode: 'append', parseSheetInd: 1 })).got, [{ a: 'old' }, { a: '1' }])
            assert.deepEqual((await up({ beforeUpload: (rs) => rs.concat([{ a: 'n' }]) })).got, [{ a: '0' }, { a: 'n' }])
        })

        it('VF9 showKeys 之 applyOrder: 無效者用 true 並提示一次', async function() {
            let run = (opt) => {
                let api = genApi([genCol('a'), genCol('b')])
                methods.showKeys.call(genVo({ api }), ['a'], opt)
                return api.states[0].applyOrder
            }
            let msgs = []
            assert.equal(run({ debug: true, funLog: (m) => msgs.push(m), applyOrder: 'false' }), true)
            assert.deepEqual(msgs, ['[w-aggrid-vue showKeys] invalid opt.applyOrder: must be a boolean, using default true'])
            assert.equal(run({ applyOrder: false }), false)
            assert.equal(run({ applyOrder: null }), true)
            assert.equal(run(undefined), true)
        })

    })

    //R35: showKeys 之結果依呼叫當時之 opt 記錄
    describe('showKeys 與同一更新週期內之設定變更(R35)', function() {

        it('VF10 getShownBase: 以當下之 opt 為準且為副本; opt 不可用者為已套用之設定', function() {
            let keys = ['a', 'c']
            let kpHeadHide = { c: true }
            let vo = genVo({ opt: { keys, rows: [], kpHeadHide }, kpHeadHide: { a: true } })
            let base = v.getShownBase(vo)
            assert.deepEqual(base, { keys: ['a', 'c'], kpHeadHide: { c: true } })
            keys.push('d')
            kpHeadHide.d = true
            assert.deepEqual(base, { keys: ['a', 'c'], kpHeadHide: { c: true } }, '其後就地改動不影響')
            assert.deepEqual(v.getShownBase(genVo({ opt: { keys: [1, 'a'], rows: [] } })).keys, ['1', 'a'], '數值 key 為其文字')
            for (let h of [undefined, null, {}, [], 'x', 5]) {
                assert.deepEqual(v.getShownBase(genVo({ opt: { keys: ['a'], rows: [], kpHeadHide: h }, kpHeadHide: { a: true } })), { keys: ['a'], kpHeadHide: {} })
            }
            for (let opt of [null, undefined, {}, 'x', { keys: [], rows: [] }, { keys: 'a', rows: [] }, { keys: ['z'] }, { keys: ['z'], rows: 'x' }]) {
                assert.deepEqual(v.getShownBase(genVo({ opt, kpHeadHide: { a: true } })), { keys: ['a', 'b'], kpHeadHide: { a: true } }, JSON.stringify(opt))
            }
        })

        //apply, 模擬 changeOpt 套用 opt 後呼叫 syncShown
        let apply = (vo) => {
            vo.keys = vo.opt.keys
            vo.kpHeadHide = vo.opt.kpHeadHide || {}
            methods.syncShown.call(vo)
        }
        let genShown = () => {
            let api = genApi([genCol('a'), genCol('b'), genCol('c')])
            let vo = genVo({ api, keys: ['a', 'b', 'c'], opt: { keys: ['a', 'b', 'c'], rows: [] } })
            apply(vo)
            return vo
        }
        let hides = (vo) => vo.shown && Object.fromEntries(vo.shown.hide)

        it('VF11 先改 keys 再呼叫 showKeys: 套用後保留結果; 未套用之欄依新設定', function() {
            let vo = genShown()
            vo.opt.keys = ['a', 'b', 'd']
            methods.showKeys.call(vo, ['d', 'a'])
            apply(vo)
            assert.deepEqual(hides(vo), { a: false, b: true, d: false })
            assert.deepEqual(vo.shown.order, ['d', 'a', 'b'])
            vo.opt.rows = [{}]
            apply(vo)
            assert.deepEqual(hides(vo), { a: false, b: true, d: false }, '其後內容未變者續留')
        })

        it('VF12 先改 kpHeadHide 再呼叫 showKeys: 套用後保留結果; applyOrder 為 false 者欄序為 opt.keys', function() {
            let vo = genShown()
            vo.opt.kpHeadHide = { a: true }
            methods.showKeys.call(vo, ['c', 'a'], { applyOrder: false })
            apply(vo)
            assert.deepEqual(hides(vo), { a: false, b: true, c: false })
            assert.deepEqual(vo.shown.order, ['a', 'b', 'c'])
        })

        it('VF13 先呼叫 showKeys 再改 keys 或 kpHeadHide: 以新設定為準', function() {
            for (let ch of [{ keys: ['a', 'b'] }, { kpHeadHide: { b: true } }]) {
                let vo = genShown()
                methods.showKeys.call(vo, ['a'])
                assert.deepEqual(hides(vo), { a: false, b: true, c: true })
                Object.assign(vo.opt, ch)
                apply(vo)
                assert.equal(vo.shown, null, JSON.stringify(ch))
            }
        })

        it('VF14 設定未變者依表格之實況記錄(含表格自行調整後之欄序)', function() {
            let vo = genShown()
            let cols = vo.api.getAllGridColumns()
            cols.reverse()
            methods.showKeys.call(vo, ['b'])
            assert.deepEqual(vo.shown.order, ['c', 'b', 'a'])
            apply(vo)
            assert.deepEqual(hides(vo), { c: true, b: false, a: true })
        })

    })

    //R32: 逐欄查找者於迴圈外建一次對照
    describe('欄位查找(R32)', function() {

        it('VF15 genFindColumns: key 重複得多欄且依欄序; 字串可查得數值 key; 查無退回欄 id; 皆無為空陣列', function() {
            let cols = [genCol('a', 'a'), genCol('a', 'a_1'), genCol(5, 'n5'), genCol('constructor', 'constructor_1'), genCol('b', 'x')]
            let find = genFindColumns(cols, (c) => c.getColDef().field)
            let ids = (key) => find(key).map((c) => c.getColId())
            assert.deepEqual(ids('a'), ['a', 'a_1'])
            assert.deepEqual(ids('a_1'), ['a_1'], '退回欄 id')
            assert.deepEqual(ids(5), ['n5'])
            assert.deepEqual(ids('5'), ['n5'], '字串查數值 key(欄 id 與文字不同, 不是由退回欄 id 得到)')
            assert.deepEqual(ids('constructor'), ['constructor_1'])
            assert.deepEqual(ids('x'), ['x'])
            assert.deepEqual(ids('b'), ['x'])
            for (let k of ['zz', 6, null, undefined, '__proto__', 'toString']) {
                assert.deepEqual(find(k), [], String(k))
            }
            for (let c of [null, undefined, []]) {
                assert.deepEqual(genFindColumns(c, () => 'a')('a'), [])
            }
        })

        it('VF16 showKeys、getFilters、pasteText 每次呼叫只取一次全部欄位', async function() {
            let ks = Array.from({ length: 30 }, (x, i) => `k${i}`)
            let api = genApi(ks.map((k) => genCol(k)), [{ k0: 1 }])
            api.filterModel = { k3: { filterType: 'text' }, k1: { filterType: 'number' } }
            let vo = genVo({ api, keys: ks, opt: { keys: ks, rows: [] }, rows: [{ k0: 1 }] })
            methods.showKeys.call(vo, ['k1', 'k2'])
            assert.equal(api.nGetColumns, 1, 'showKeys')
            assert.deepEqual(api.states[0].state.length, 30)
            assert.deepEqual(await methods.getFilters.call(vo), [{ filterType: 'number' }, { filterType: 'text' }])
            assert.equal(api.nGetColumns, 2, 'getFilters')
            try {
                methods.pasteText.call(vo, 'x\ty', 0, 'k1')
            }
            catch (err) {
                //寫入後之流程需真表格, 此處只計次
            }
            assert.equal(api.nGetColumns, 3, 'pasteText')
            assert.equal(v.findColumn(api, 'k7').getColId(), 'k7')
            assert.equal(v.findColumn(api, 'zz'), null)
        })

        //起點欄可給欄位 key、欄 id 或 Column 物件; key 重複者只寫第一欄, 其餘各欄略過而仍占貼上之一欄
        it('VF24 pasteText: 起點欄之查找與 key 重複之欄', function() {
            let paste = (getStart) => {
                let cols = [genCol('b', 'b_1'), genCol('a', 'a_1'), genCol('a', 'a_2'), genCol('c', 'c_1')]
                let rows = [{ a: 1, b: 2, c: 3 }, { a: 4, b: 5, c: 6 }]
                let api = genApi(cols, rows)
                let vo = genVo({ api, rows, opt: { keys: ['b', 'a', 'a', 'c'], rows } })
                methods.pasteText.call(vo, 'x\ty\tz', 1, getStart(cols))
                return { rows, n: api.updates.length }
            }
            let r0 = { a: 1, b: 2, c: 3 }
            let cases = [
                ['key', () => 'b', { a: 'y', b: 'x', c: 6 }],
                ['key 重複者取第一欄', () => 'a', { a: 'x', b: 5, c: 'z' }],
                ['欄 id', () => 'a_1', { a: 'x', b: 5, c: 'z' }],
                ['第一欄之 Column 物件', (cols) => cols[0], { a: 'y', b: 'x', c: 6 }],
                ['key 重複之第二欄之 Column 物件', (cols) => cols[2], { a: 4, b: 5, c: 'y' }],
                ['查無', () => 'zz', null],
            ]
            for (let [name, getStart, e] of cases) {
                let { rows, n } = paste(getStart)
                assert.deepEqual(rows, [r0, e || { a: 4, b: 5, c: 6 }], name)
                assert.equal(n, e ? 1 : 0, name)
            }
        })

    })

    //R37: 使用端函數拋錯時以替代結果續行, 同一份設定同一則只說明一次
    describe('使用端函數拋錯之處置(R37)', function() {

        let errOf = (msg) => {
            throw new TypeError(msg)
        }

        it('VF17 logFunThrew、logFunReturn: 同一則只輸出一次, 以 error 層級, 不含錯誤原文; 清除後重新計次', async function() {
            let vo = genVo()
            let logs = await captureConsole(() => {
                v.logFunThrew(vo, 'L1', new TypeError('CANARY'), { colKey: 'a' })
                v.logFunThrew(vo, 'L1', new TypeError('CANARY'), { colKey: 'b' })
                v.logFunReturn(vo, 'L2', 'CANARY')
                v.logFunReturn(vo, 'L2', 'CANARY')
                vo.funIssues.clear()
                v.logFunReturn(vo, 'L2', null)
            })
            assert.deepEqual(logs, [['error', 'L1', { colKey: 'a', errType: 'TypeError' }], ['error', 'L2', { valueShape: '(string)' }], ['error', 'L2', { valueShape: '(null)' }]])
            //細節只隨元件之 opt.funLog 交出
            let got = []
            vo = genVo()
            vo.opt.funLog = (label, safe, detail) => got.push([label, safe, detail])
            v.logFunThrew(vo, 'L1', new TypeError('CANARY'))
            v.logFunReturn(vo, 'L2', 'CANARY')
            assert.equal(got[0][2].message, 'CANARY')
            assert.equal(got[1][2], 'CANARY')
        })

        it('VF18 kpRowStyle: 任一函數拋錯者該列不套樣式, 其餘列照常; 只說明一次', async function() {
            let vo = genVo({ kpRowStyle: { a: () => ({ color: 'red' }), b: (x) => (x === 2 ? errOf('CANARY') : { background: 'blue' }), c: 'x' } })
            let rs = []
            let logs = await captureConsole(() => {
                for (let data of [{ a: 1, b: 2 }, { a: 1, b: 3 }, { a: 1, b: 2 }]) {
                    rs.push(methods.agGetRowStyle.call(vo, { data }))
                }
            })
            assert.deepEqual(rs, [{}, { color: 'red', background: 'blue' }, {}])
            assert.deepEqual(logs, [['error', '[w-aggrid-vue] opt.kpRowStyle function threw, no style is applied to the row', { colKey: 'b', errType: 'TypeError' }]])
        })

        //SIDES, 置頂與置底共用同一段處置, 各案兩側皆跑: [側, 選項名, 方法名, ag-grid 之選項名]
        let SIDES = [['top', 'genRowsPinnTop', 'setRowsPinnTop', 'pinnedTopRowData'], ['bottom', 'genRowsPinnBottom', 'setRowsPinnBottom', 'pinnedBottomRowData']]

        it('VF19 genRowsPinnTop、genRowsPinnBottom: 拋錯或回傳非陣列者視為沒有該側之列, 兩種各說明一次; 回傳陣列者照用; 另一側不受影響', async function() {
            for (let [kind, name, method, optName] of SIDES) {
                let api = genApi([])
                let other = SIDES.find((x) => x[0] !== kind)
                let L1 = `[w-aggrid-vue] opt.${name} function threw, no pinned ${kind} row is shown`
                let L2 = `[w-aggrid-vue] opt.${name} must return an array, no pinned ${kind} row is shown`
                let vo = genVo({ api })
                let set = (f) => {
                    api.options = { [optName]: 'before', [other[3]]: 'other' }
                    vo[name] = f
                    vo.pinnSnap = { top: null, bottom: null }
                    methods[method].call(vo, [{ a: 1 }])
                    assert.equal(vo.pinnSnap[kind], f, '已套用之函數照記, 不於下次更新反覆重算')
                    assert.equal(vo.pinnSnap[other[0]], null, '另一側之快照不變')
                    assert.equal(api.options[other[3]], 'other', '另一側之列不變')
                    return api.options[optName]
                }
                let logs = await captureConsole(() => {
                    assert.deepEqual(set((rows) => [{ a: rows.length }]), [{ a: 1 }])
                    assert.deepEqual(set(() => errOf('CANARY')), [])
                    assert.deepEqual(set(() => errOf('CANARY')), [])
                    for (let r of [undefined, null, { a: 1 }, 'x', 5]) {
                        assert.deepEqual(set(() => r), [], String(r))
                    }
                    assert.deepEqual(set(() => []), [])
                })
                assert.deepEqual(logs, [['error', L1, { errType: 'TypeError' }], ['error', L2, { valueShape: '(undefined)' }]])
                //說明載明回傳值之形狀(逐次清除去重之紀錄)
                for (let [r, s] of [[null, '(null)'], ['x', '(string)'], [5, '(number)']]) {
                    vo.funIssues.clear()
                    assert.deepEqual(await captureConsole(() => set(() => r)), [['error', L2, { valueShape: s }]])
                }
                //沒有產生函數者不處理
                api.options = {}
                vo[name] = null
                methods[method].call(vo, [])
                assert.deepEqual(api.options, {})
            }
        })

        it('VF20 genRowsPinnTop、genRowsPinnBottom 誤給 async 函數而失敗者, 不成為未處理之 rejection; 執行中銷毀表格者不拋錯', async function() {
            let got = []
            let on = (err) => got.push(err)
            process.on('unhandledRejection', on)
            try {
                for (let [kind, name, method, optName] of SIDES) {
                    let api = genApi([])
                    let vo = genVo({ api, [name]: async () => errOf('CANARY') })
                    await captureConsole(() => methods[method].call(vo, []))
                    assert.deepEqual(api.options[optName], [], name)
                    //產生函數內銷毀表格
                    api.options = {}
                    vo.pinnSnap[kind] = null
                    vo[name] = () => {
                        vo.api = null
                        return []
                    }
                    methods[method].call(vo, [])
                    assert.deepEqual(api.options, {}, name)
                    assert.equal(vo.pinnSnap[kind], null, name)
                }
                await new Promise((resolve) => setTimeout(resolve, 20))
            }
            finally {
                process.off('unhandledRejection', on)
            }
            assert.deepEqual(got, [])
        })

        it('VF21 kpCellFormat: 拋錯者 valueFormatter 回傳 null(顯示原值), 只說明一次; 未拋錯者回傳值原樣', async function() {
            let calls = []
            let vo = genVo({
                kpCellFormat: {
                    a: (...args) => {
                        calls.push(args)
                        return args[0] === 1 ? errOf('CANARY') : `v${args[0]}`
                    }
                },
                $scopedSlots: {},
                keys: ['a'],
            })
            //keys2columns 所讀之各對照表皆給空表
            let kps = new Proxy(vo, { get: (o, k) => (k in o ? o[k] : (typeof k === 'string' && k.startsWith('kp') ? {} : undefined)) })
            let cs = methods.keys2columns.call(kps, ['a'])
            let f = cs[0].valueFormatter
            let rs = []
            let logs = await captureConsole(() => {
                for (let value of [1, 2, 1]) {
                    rs.push(f({ value, data: { a: value } }))
                }
            })
            assert.deepEqual(rs, [null, 'v2', null])
            assert.deepEqual(logs, [['error', '[w-aggrid-vue] opt.kpCellFormat function threw, the raw value is shown', { colKey: 'a', errType: 'TypeError' }]])
            //引數依序為 value、key、row、params, 後二者為同一物件
            let params = { value: 7, data: { a: 7, b: 8 } }
            calls = []
            assert.equal(f(params), 'v7')
            assert.equal(calls.length, 1)
            assert.deepEqual(calls[0].slice(0, 2), [7, 'a'])
            assert.ok(calls[0].length === 4 && calls[0][2] === params.data && calls[0][3] === params, 'row 與 params 為原物件')
        })

        it('VF23 套用新設定後重新計次; opt 不可用而不更新表格者不重新計次', async function() {
            let genVoOpt = (opt) => {
                let vo = genVo({ opt, syncShown: () => {}, keys2columns: () => [], funIssues: new Set(['L1']) })
                vo.$nextTick = () => {} //其後之同步需真表格, 不在本案範圍
                return vo
            }
            await captureConsole(() => {
                let vo = genVoOpt({ keys: ['a'], rows: [] })
                methods.changeOpt.call(vo)
                assert.deepEqual([...vo.funIssues], [])
                assert.deepEqual(vo.keys, ['a'], '新設定已套用')
                for (let opt of [null, {}, { keys: [], rows: [] }, { keys: ['a'], rows: 'x' }]) {
                    vo = genVoOpt(opt)
                    methods.changeOpt.call(vo)
                    assert.deepEqual([...vo.funIssues], ['L1'], JSON.stringify(opt))
                    assert.deepEqual(vo.keys, ['a', 'b'], JSON.stringify(opt))
                }
            })
        })

        it('VF26 created 所設之起始狀態: 尚無 showKeys 結果與過濾結果, 提示之紀錄為空且各實例獨立', async function() {
            let vos = [{}, {}]
            vos.forEach((vo) => {
                let watches = []
                v.component.created.call(Object.defineProperty(vo, '$watch', { value: (k) => watches.push(k) }))
                assert.deepEqual(watches, ['filterRows'])
            })
            for (let vo of vos) {
                assert.deepEqual(vo, {
                    pinnSnap: { seen: null, rows: null, list: [], top: null, bottom: null },
                    pinnDirty: false,
                    shown: null,
                    shownBase: null,
                    funIssues: new Set(),
                    filterLast: null,
                    rowsFrom: { act: null, load: null, rowsIn: null, nEdit: 0, nEditUsed: 0, seen: { rows: null, mark: null } },
                })
            }
            assert.ok(vos[0].rowsFrom !== vos[1].rowsFrom && vos[0].rowsFrom.seen !== vos[1].rowsFrom.seen)
            let logs = await captureConsole(() => {
                for (let vo of [vos[0], vos[0], vos[1]]) {
                    v.logFunThrew(vo, 'L1', new TypeError('CANARY'))
                }
            })
            assert.deepEqual(logs, [['error', 'L1', { errType: 'TypeError' }], ['error', 'L1', { errType: 'TypeError' }]], '每個實例各一則')
        })

        it('VF27 agReady: 置頂、置底產生函數拋錯者不影響其後之就緒動作(記快照、顯示、淡入監聽、標為就緒), 錯誤不往外傳(R29)', async function() {
            for (let [kind, name] of [[null, null], ...SIDES]) {
                let calls = []
                let api = genApi([])
                let params = { api }
                let vo = genVo({
                    ag: null,
                    api,
                    autoFitColumn: true,
                    opacity: 0,
                    state: 'showing',
                    isReady: false,
                    rowsFrom: {},
                    pinnSnap: { seen: null, rows: null, list: [], top: null, bottom: null },
                    genRowsPinnTop: (rows) => [{ a: rows.length }],
                    genRowsPinnBottom: (rows) => [{ a: rows.length }],
                    bindHeaderScrollSync: () => calls.push('bindHeaderScrollSync'),
                    fitColumns: (b) => calls.push(`fitColumns ${b}`),
                    watchFade: () => calls.push('watchFade'),
                    syncRowsPinn: (b) => {
                        calls.push(`syncRowsPinn ${b}`)
                        return methods.syncRowsPinn.call(vo, b)
                    },
                    setRowsPinnTop: (rows) => methods.setRowsPinnTop.call(vo, rows),
                    setRowsPinnBottom: (rows) => methods.setRowsPinnBottom.call(vo, rows),
                })
                if (name) {
                    vo[name] = () => errOf('CANARY')
                }
                let logs = await captureConsole(() => methods.agReady.call(vo, params))
                assert.equal(logs.length, name ? 1 : 0, JSON.stringify(logs))
                assert.ok(vo.ag === params)
                assert.ok(vo.pinnSnap.seen === vo.rows && vo.pinnSnap.rows === vo.rows && vo.rowsFrom.rowsIn === vo.rows)
                assert.deepEqual([vo.opacity, vo.isReady], [1, true])
                assert.deepEqual(calls, ['bindHeaderScrollSync', 'fitColumns false', 'syncRowsPinn true', 'watchFade'])
                assert.deepEqual(api.options, { pinnedTopRowData: kind === 'top' ? [] : [{ a: 1 }], pinnedBottomRowData: kind === 'bottom' ? [] : [{ a: 1 }] })
            }
        })

    })

    //R33: 列數據有無改變以 rowsMark 之參照判斷, 其相依由讀取各列全部欄位登記, 故每一欄都須讀到
    it('VF25 rowsMark: 讀取各列之全部自有欄位(值為 false 或讀取拋錯者之後各欄亦讀), 每次為新物件(R33)', function() {
        let reads = []
        let genRow = (id, fs) => {
            let row = {}
            for (let [k, f] of Object.entries(fs)) {
                Object.defineProperty(row, k, {
                    enumerable: true,
                    get: () => {
                        reads.push(`${id}.${k}`)
                        return f()
                    }
                })
            }
            return row
        }
        let errOf = () => {
            throw new Error('CANARY')
        }
        let vo = genVo({ rows: [genRow(0, { a: () => 1, b: () => false, c: () => 3 }), null, 'abc', genRow(3, { a: errOf, b: () => 2 })] })
        let m1 = computed.rowsMark.call(vo)
        assert.deepEqual(reads, ['0.a', '0.b', '0.c', '3.a', '3.b'])
        let m2 = computed.rowsMark.call(vo)
        assert.deepEqual([m1, m2], [{}, {}])
        assert.ok(m1 !== m2, '每次為新物件')
    })

    //R33: 過濾時讀取欄位值即拋錯者視為空文字
    it('VF22 filterall: 讀取欄位值拋錯之欄視為空文字, 其餘欄照常比對, 說明一次並載明欄位(R33)', async function() {
        class Row {
            constructor(a) {
                this.a = a
            }

            get b() {
                throw new RangeError('CANARY')
            }
        }
        let rows = [new Row('foo'), new Row('bar'), { a: 'x', b: 'foo' }]
        let own = { a: 'foo2' }
        Object.defineProperty(own, 'b', {
            enumerable: true,
            get: () => {
                throw new RangeError('CANARY')
            }
        })
        rows.push(own)
        let vo = genVo({ rows, filterall: 'foo', hasFilterall: true, filterLast: null })
        let r = null
        let logs = await captureConsole(() => {
            vo.rowsMark = computed.rowsMark.call(vo)
            r = computed.filterRows.call(vo)
        })
        assert.ok(r.length === 3 && r[0] === rows[0] && r[1] === rows[2] && r[2] === rows[3], '第 1、3、4 列')
        assert.deepEqual(logs, [['log', '[w-aggrid-vue] filterall: reading the value threw, the cell is treated as empty', { colKey: 'b', errType: 'RangeError' }]])
    })

})
