//欄位 key 與 rowsChange 之 from 於元件各接線處之單元測試: 各回呼與 slot props 所交出之 key(規則帳本 R32)、對照表之空值(R03)、貼上之起點(R13)、各觸發站點之 from(R38)、opt 選項之提示(R01)
//層級 unit-: 以 test/tools/vueScript.mjs 於 node 執行元件碼之 <script>, 以假實例與假表格(ag-grid api)呼叫, 不起瀏覽器; 真瀏覽器之行為由 e2e-numKeys、e2e-kpEmpty、e2e-rowsFrom、api-pasteText、api-consoleNoValues 驗證
import assert from 'assert/strict'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import genFindColumns from '../src/js/genFindColumns.mjs'
import { loadVueScript } from './tools/vueScript.mjs'


//genCol, 假 Column 物件: 如 keys2columns 所給, field 為 key 之文字, 原值在 cellRendererParams.key
let genCol = (key) => {
    let col = {
        hide: false,
        getColDef: () => ({ field: String(key), cellRendererParams: { key } }),
        getColId: () => `id_${key}`,
        isVisible: () => !col.hide,
        isPinned: () => false,
        isCellEditable: () => true,
    }
    return col
}

//genApi, 假表格: applyTransaction 於發出當下排定 rowDataUpdated 之接收者, flush 時才送達
let genApi = (cols, rows) => {
    let fns = []
    let waits = []
    let api = {
        options: {},
        states: [],
        size: () => fns.length,
        getColumns: () => cols,
        getAllGridColumns: () => cols,
        forEachNodeAfterFilterAndSort: (f) => rows.forEach((data, i) => f({ id: String(i), data }, i)),
        addEventListener: (type, f) => {
            assert.equal(type, 'rowDataUpdated')
            fns.push(f)
        },
        removeEventListener: (type, f) => {
            fns = fns.filter((v) => v !== f)
        },
        trans: [],
        applyTransaction: (p) => {
            api.trans.push(p)
            waits.push(...fns)
        },
        applyColumnState: (p) => {
            api.states.push(p)
            p.state.forEach((s) => {
                cols.find((c) => c.getColId() === s.colId).hide = s.hide
            })
        },
        setGridOption: (k, v) => {
            api.options[k] = v
        },
        flush: () => waits.splice(0).forEach((f) => f()),
    }
    return api
}


describe('unit-keyWiring:欄位 key、空值、貼上起點與 rowsChange 之 from 之接線', function() {
    let F = null
    let methods = null

    before(async function() {
        this.timeout(60000)
        F = await loadVueScript(['CellSlotRenderer', 'initRowsFrom', 'takeRowsLoad'])
        methods = F.component.methods
    })

    beforeEach(function() {
        getOptReader.resetWarned() //提示之去重以行程計, 各案重設而不受其他案影響
    })

    //genVo, 假實例: 方法取自元件, 狀態取自元件之 data 與 created; calls 記錄 names 各函數之呼叫
    let genVo = (o = {}, names = []) => {
        let calls = []
        let ticks = []
        let watches = {}
        let vo = Object.create(methods)
        Object.assign(vo, F.component.data.call(vo), {
            opt: {},
            rows: [],
            hasFilterall: false,
            rowsMark: null,
            $scopedSlots: {},
            $watch: (k, f) => {
                watches[k] = f
            },
            $nextTick: (f) => {
                ticks.push(f)
            },
            api: null,
            getApi: () => vo.api,
        })
        F.component.created.call(vo)
        for (let name of names) {
            vo[name] = (...args) => {
                calls.push([name, ...args])
            }
        }
        return Object.assign(vo, { calls, ticks, watches }, o)
    }

    //colDefOf, ag-grid 交給事件之欄位定義
    let colDefOf = (key) => genCol(key).getColDef()

    describe('事件回呼與 slot props 之 key 為 opt.keys 所給之原值(R32)', function() {

        it('KW1 點擊、雙擊: 儲存格回呼先於列回呼, 皆為 (key, row)', function() {
            let row = { 1: 'x' }
            for (let [name, a, b] of [['agCellClick', 'cellClick', 'rowClick'], ['agCellDbClick', 'cellDbClick', 'rowDbClick']]) {
                for (let key of [1, 'a']) {
                    let vo = genVo({}, [a, b])
                    vo[name]({ colDef: colDefOf(key), data: row })
                    assert.deepEqual(vo.calls, [[a, key, row], [b, key, row]])
                    assert.ok(vo.calls.every((c) => c[2] === row), '同一列物件')
                }
            }
        })

        it('KW2 編輯: 重繪後依序為 cellChange、rowChange、rowsChange, 再強制重算置頂置底列; from 於回呼前取定; 值未變者不觸發', function() {
            let rows = [{ 1: 'x' }]
            let names = ['refresh', 'cellChange', 'rowChange', 'rowsChange', 'syncRowsPinn']
            let run = (o, param) => {
                let vo = genVo({ rows, ...o }, names)
                vo.agCellChange({ colDef: colDefOf(1), data: rows[0], oldValue: 'w', newValue: 'x', ...param })
                return vo.calls
            }
            let expect = (row, from) => [['refresh'], ['cellChange', 1, row, rows], ['rowChange', 1, row, rows], ['rowsChange', rows, { from }], ['syncRowsPinn', true]]
            assert.deepEqual(run({}, {}), expect(rows[0], 'edit'))
            let gone = { 1: 'gone' }
            assert.deepEqual(run({}, { data: gone }), expect(gone, 'load'), '該列已不在表格內')
            assert.deepEqual(run({}, { data: gone, node: { rowPinned: 'top' } }), expect(gone, 'edit'), '置頂列')
            assert.deepEqual(run({}, { newValue: 'w' }), [])
            //回呼內換入另一份數據者, 該次編輯仍為 edit
            let vo = genVo({ rows }, names)
            vo.cellChange = () => {
                vo.rows = [{ 1: 'new' }]
            }
            vo.agCellChange({ colDef: colDefOf(1), data: rows[0], oldValue: 'w', newValue: 'x' })
            assert.deepEqual(vo.calls.find((c) => c[0] === 'rowsChange')[2], { from: 'edit' })
        })

        it('KW3 滑鼠移入移出: 同列相鄰兩欄各觸發一次儲存格之移入與移出, 列之移入只有一次', function() {
            let vo = genVo({}, ['cellMouseEnter', 'cellMouseLeave', 'rowMouseEnter', 'rowMouseLeave'])
            let data = { 1: 'x', 2: 'x' }
            let take = (f) => {
                f()
                return vo.calls.splice(0)
            }
            let enter = (key, row = data) => take(() => vo.agCellMouseEnter({ colDef: colDefOf(key), data: row }))
            let leave = (key, row = data) => take(() => vo.agCellMouseLeave({
                colDef: colDefOf(key),
                data: row,
                event: { target: { contains: () => false, getAttribute: () => 'gridcell' }, relatedTarget: null },
            }))
            assert.deepEqual(enter(1), [['cellMouseEnter', 1, data], ['rowMouseEnter', 1, data]])
            assert.deepEqual(enter(1), [])
            assert.deepEqual(leave(1), [['cellMouseLeave', 1, data]])
            assert.deepEqual(enter(2), [['cellMouseEnter', 2, data]])
            assert.deepEqual(leave(2), [['cellMouseLeave', 2, data]])
            //未收到移出即移入另一欄者, 先補前一欄之移出
            assert.deepEqual(enter(1), [['cellMouseEnter', 1, data]])
            assert.deepEqual(enter(2), [['cellMouseLeave', 1, data], ['cellMouseEnter', 2, data]])
            //移至另一列
            let next = { 1: 'y', 2: 'y' }
            assert.deepEqual(enter(2, next), [['cellMouseLeave', 2, data], ['cellMouseEnter', 2, next], ['rowMouseLeave', 1, data], ['rowMouseEnter', 2, next]])
            assert.deepEqual(leave(2, { 1: 'z', 2: 'z' }), [['cellMouseLeave', 2, next], ['rowMouseLeave', 2, next]])
        })

        it('KW4 cell-render、cell-tooltip slot 之 props', function() {
            let row = { 1: 5 }
            let gots = []
            let stop = new Error('stop')
            let params = {
                value: 5,
                valueFormatted: '5 m',
                bCellFormat: true,
                colDef: colDefOf(1),
                data: row,
                cellRenderSlotFn: (p) => {
                    gots.push(p)
                    return 'vnodes'
                },
                cellTooltipSlotFn: (p) => {
                    gots.push(p)
                    throw stop //其後之提示框需真瀏覽器
                },
            }
            let r = F.CellSlotRenderer.render.call({ params }, (...args) => args)
            assert.deepEqual(r, ['span', 'vnodes'])
            assert.throws(() => F.CellSlotRenderer.mounted.call({ params }), (err) => err === stop)
            assert.deepEqual(gots, [0, 1].map(() => ({ value: 5, valueFormatted: '5 m', key: 1, row })))
        })

        it('KW5 欄位定義: field 為 key 之文字, 原值在 cellRendererParams.key, 有無 slot 皆同', function() {
            let keys = [1, 2.5, -3, 'a']
            for (let slots of [{}, { 'cell-render': () => [] }, { 'cell-tooltip': () => [] }]) {
                let vo = genVo({ opt: { keys, rows: [] }, $scopedSlots: slots })
                vo.changeOpt()
                assert.deepEqual(vo.columns.map((c) => c.field), ['1', '2.5', '-3', 'a'])
                assert.deepEqual(vo.columns.map((c) => c.cellRendererParams.key), keys)
            }
        })

        it('KW6 genFindColumns: 有限數值與其文字查得同一欄(欄 id 亦然); 其餘型別以原值比對, 查無者不退回欄 id', function() {
            let cols = [genCol(1), genCol('2'), genCol('a')]
            let odd = [null, NaN].map((key) => ({ ...genCol('odd'), key, getColId: () => String(key) }))
            let find = genFindColumns([...cols, ...odd], (c) => 'key' in c ? c.key : c.getColDef().cellRendererParams.key)
            assert.deepEqual([1, '1', 2, '2', 'a', 'id_1'].map((k) => find(k).map((c) => c.getColId())), [['id_1'], ['id_1'], ['id_2'], ['id_2'], ['id_a'], ['id_1']])
            assert.ok(find(null).length === 1 && find(null)[0] === odd[0])
            assert.ok(find(NaN).length === 1 && find(NaN)[0] === odd[1])
            assert.deepEqual([undefined, true, 7, {}].map((k) => find(k)), [[], [], [], []])
            let byId = genFindColumns([{ getColId: () => '7' }], () => 'x')
            assert.deepEqual([byId(7).length, byId('7').length, byId(true).length], [1, 1, 0])
        })

        it('KW7 showKeys: 數值與其文字皆可, 以文字記錄切換結果; 元素非非空字串亦非有限數值者拋錯且不改變欄位', function() {
            let keys = [1, 2, 'a']
            let run = (ks) => {
                let api = genApi(keys.map(genCol), [])
                let vo = genVo({ opt: { keys, rows: [] }, api })
                vo.changeOpt()
                vo.showKeys(ks)
                return { vo, api }
            }
            for (let ks of [[2, 'a'], ['2', 'a']]) {
                let { vo, api } = run(ks)
                assert.deepEqual(api.states, [{ state: [{ colId: 'id_2', hide: false }, { colId: 'id_a', hide: false }, { colId: 'id_1', hide: true }], applyOrder: true }])
                assert.deepEqual(vo.shown, { hide: new Map([['1', true], ['2', false], ['a', false]]), order: ['1', '2', 'a'] })
                //其後換入內容相同之 opt 者沿用
                vo.opt = { keys: [1, 2, 'a'], rows: [] }
                vo.changeOpt()
                assert.deepEqual(vo.columns.map((c) => [c.field, c.hide]), [['1', true], ['2', false], ['a', false]])
            }
            for (let ks of [[NaN], [Infinity], [''], [null], ['a', undefined], [true], 'a', 1, null, { 0: 'a' }]) {
                assert.throws(() => run(ks), { message: '[w-aggrid-vue] showKeys: keys must be an array of non-empty strings or finite numbers' })
            }
            assert.equal(run([]).api.states[0].state.every((s) => s.hide), true, '空陣列代表全部隱藏')
        })

    })

    describe('對照表之空值(R03)', function() {

        //run, 套用 opt 後取元件之對照表
        let run = (o, name) => {
            let vo = genVo({ opt: { keys: ['a', 1], rows: [], ...o } })
            vo.changeOpt()
            return { ...vo[name] }
        }

        it('KW8 kpHead、kpHeadAlignH、kpHeadSort、kpCellAlignH: 某鍵為 null、undefined 者同未給而用預設, 有效值照用(含 false 與空字串)', function() {
            let cases = [
                ['kpHead', {}, { a: 'a', 1: '1' }, '甲'],
                ['kpHead', {}, { a: 'a', 1: '1' }, ''],
                ['kpHeadAlignH', { defHeadAlignH: 'left' }, { a: 'left', 1: 'left' }, 'right'],
                ['kpHeadSort', { defHeadSort: true }, { a: true, 1: true }, false],
                ['kpHeadSort', { defHeadSort: false }, { a: false, 1: false }, true],
                ['kpCellAlignH', { defCellAlignH: 'right' }, { a: 'right', 1: 'right' }, 'left'],
            ]
            for (let [name, o, def, v] of cases) {
                for (let kp of [undefined, null, {}, { a: null, 1: null }, { a: undefined, 1: undefined }]) {
                    assert.deepEqual(run({ ...o, [name]: kp }, name), def, `${name} ${JSON.stringify(kp)}`)
                }
                assert.deepEqual(run({ ...o, [name]: { a: v, 1: null } }, name), { ...def, a: v }, name)
                assert.deepEqual(run({ ...o, [name]: { a: undefined, 1: v } }, name), { ...def, 1: v }, name)
            }
        })

        it('KW9 其餘經 setobj 之對照表原樣採用 null、undefined(如 kpHeadFilter 以 null 關閉), 未列之鍵用預設', function() {
            for (let name of ['kpHeadFilter', 'kpHeadSortMethod', 'kpHeadDrag', 'kpCellEditable']) {
                assert.deepEqual(run({ [name]: { a: null, 1: undefined } }, name), { a: null, 1: undefined }, name)
            }
            for (let [name, o, def] of [['kpHeadFilter', {}, true], ['kpHeadDrag', {}, true], ['kpCellEditable', { defCellEditable: true }, true]]) {
                assert.deepEqual(run({ ...o, [name]: { 1: null } }, name), { a: def, 1: null }, name)
            }
        })

        it('KW10 opt.keys 之空位視為 undefined 之欄, 不略過', function() {
            let keys = ['a', 'b', 'c']
            delete keys[1]
            let vo = genVo({ opt: { keys, rows: [] } })
            vo.changeOpt()
            assert.deepEqual(vo.keys, ['a', undefined, 'c'])
            assert.equal(1 in vo.keys, true)
            assert.ok(vo.keysOpt === keys)
        })

    })

    it('KW11 opt 之 5 個選項無效者: opt.debug 恰為 true 時各提示一次而用預設, 其餘不提示; 結果不因 debug 而異(R01)', function() {
        let bad = { defHeadFilterType: 'x', kpHeadFilterType: { a: 'x', 1: 'y' }, localeText: { k: 5, noRowsToShow: '空' }, showOverlayWhenFilteredEmpty: 'no' }
        let run = (o) => {
            let msgs = []
            let vo = genVo({ opt: { keys: ['a', 1], rows: [], funLog: (...args) => msgs.push(args), ...o } })
            vo.changeOpt()
            return { msgs, r: [vo.defHeadFilterType, { ...vo.kpHeadFilterType }, { ...vo.localeText }, vo.showOverlayWhenFilteredEmpty] }
        }
        let def = ['num', { a: 'num', 1: 'num' }, { noRowsToShow: '空' }, true]
        for (let debug of [undefined, false, 1, 'true', null]) {
            assert.deepEqual(run({ ...bad, debug }), { msgs: [], r: def }, String(debug))
        }
        let { msgs, r } = run({ ...bad, debug: true })
        assert.deepEqual(r, def)
        let types = `one of 'num', 'text', 'time'`
        let expect = [
            ['defHeadFilterType', types, `'num'`],
            ['kpHeadFilterType[<key>]', types, 'opt.defHeadFilterType'],
            ['localeText[<key>]', 'a string', 'text'],
            ['showOverlayWhenFilteredEmpty', 'a boolean', 'true'],
        ]
        assert.deepEqual(msgs.map((m) => m[0]), expect.map(([k, desc, d]) => `[w-aggrid-vue] invalid opt.${k}: must be ${desc}, using default ${d}`))
        assert.deepEqual(run({ localeText: 5, debug: true }).msgs.map((m) => m[0]), [`[w-aggrid-vue] invalid opt.localeText: must be an object of strings, using default {}`])
        //未給予與有效者不提示
        for (let o of [{}, { defHeadFilterType: null, kpHeadFilterType: { a: null }, localeText: null, showOverlayWhenFilteredEmpty: null }, { defHeadFilterType: 'text', kpHeadFilterType: { a: 'time', 1: 'num' }, localeText: { k: '' }, showOverlayWhenFilteredEmpty: false }]) {
            assert.deepEqual(run({ ...o, debug: true }).msgs, [], JSON.stringify(o))
        }
    })

    describe('pasteText(R13、R38)', function() {

        //paste, 於 25 列之表格貼上兩列一欄, 回傳被寫入之列號
        let paste = (ind, key = 'a') => {
            let rows = Array.from({ length: 25 }, (x, i) => ({ a: `a${i}`, 7: `s${i}` }))
            let api = genApi([genCol('a'), genCol(7)], rows)
            let vo = genVo({ api, rows, opt: { rows: null } })
            vo.pasteText('X\nY', ind, key)
            let inds = ['a', 7].map((k) => rows.flatMap((r, i) => ['X', 'Y'].includes(r[k]) ? [`${i}${r[k]}`] : []))
            return { vo, api, rows, inds }
        }

        it('KW12 起點列: 非負整數與其文字以數值計算列號; null、undefined 為首列; 其餘不寫入任何儲存格', function() {
            let cases = [[2, 2], ['2', 2], ['02', 2], [0, 0], ['0', 0], [null, 0], [undefined, 0], [23, 23]]
            for (let [ind, n] of cases) {
                assert.deepEqual(paste(ind).inds, [[`${n}X`, `${n + 1}Y`], []], String(ind))
            }
            assert.deepEqual(paste('24').inds, [['24X'], []], '超出之列不寫入')
            for (let ind of [-1, '-1', 1.5, '1.5', '', ' ', 'x', NaN, Infinity, true, false, {}, [2], 25, 1e9, Number.MAX_SAFE_INTEGER + 1, '9007199254740993']) {
                let { vo, api, inds } = paste(ind)
                assert.deepEqual(inds, [[], []], String(ind))
                assert.ok(vo.opt.rows === null && vo.rowsFrom.act === null && api.size() === 0, '不改動 opt.rows')
            }
        })

        it('KW13 起點欄: 數值 key 可以數值或其文字給予', function() {
            for (let key of [7, '7']) {
                assert.deepEqual(paste(3, key).inds, [[], ['3X', '4Y']])
            }
            assert.deepEqual(paste(3, 8).inds, [[], []])
        })

        it('KW14 from 為 paste: 由該次更新事件交出, 監聽函數隨即解除; 表格拋錯時亦解除而錯誤照常往外傳', function() {
            let { vo, api, rows } = paste(0)
            assert.deepEqual(api.trans, [{ update: [{ a: 'X', 7: 's0' }, { a: 'Y', 7: 's1' }] }], '只更新被貼上之列')
            assert.ok(api.trans[0].update[0] === rows[0] && api.trans[0].update[1] === rows[1], '同一列物件')
            assert.equal(api.size(), 0)
            assert.deepEqual(vo.rowsFrom.act, { rows, from: 'paste' }, 'filterall 生效時其後之重新載入亦為 paste')
            assert.ok(vo.rowsFrom.act.rows === rows && vo.opt.rows === rows)
            assert.equal(vo.pinnDirty, true)
            api.flush()
            assert.equal(F.takeRowsLoad(vo), 'paste')
            assert.ok(vo.rowsFrom.rowsIn === rows)
            vo.ticks.splice(0).forEach((f) => f())
            assert.equal(vo.rowsFrom.act, null)
            let e = new Error('CANARY')
            vo.api.applyTransaction = () => {
                throw e
            }
            assert.throws(() => vo.pasteText('X', 0, 'a'), (err) => err === e)
            assert.equal(api.size(), 0)
        })

    })

    describe('rowsChange 之觸發站點(R38)', function() {

        it('KW15 filterRows 換成另一陣列時才監看載入', function() {
            let vo = genVo({ api: genApi([], []) })
            let rows = [{ a: 1 }]
            vo.rows = rows
            vo.watches.filterRows(rows, rows)
            assert.equal(vo.api.size(), 0)
            vo.watches.filterRows(rows, [])
            assert.equal(vo.api.size(), 1)
            vo.ticks.splice(0).forEach((f) => f())
            assert.equal(vo.api.size(), 0)
        })

        it('KW16 載入事件: 就緒後交出 rowsChange(rows, { from }) 再重算置頂置底列; 就緒前不觸發, 亦不把成因留給下一次', function() {
            let rows = [{ a: 1 }]
            let vo = genVo({ rows, isReady: false }, ['rowsChange', 'syncRowsPinn'])
            vo.rowsFrom.load = { from: 'paste', rows }
            vo.agRowDataUpdated()
            assert.deepEqual(vo.calls, [])
            vo.isReady = true
            vo.agRowDataUpdated()
            vo.rowsFrom.load = { from: 'upload', rows }
            vo.agRowDataUpdated()
            assert.deepEqual(vo.calls, [['rowsChange', rows, { from: 'load' }], ['syncRowsPinn'], ['rowsChange', rows, { from: 'upload' }], ['syncRowsPinn']])
            assert.ok(vo.calls[0][1] === rows)
        })

        it('KW17 列拖曳寫回: 成因為 rowDrag, 於 rowDragChange 之前登記; 位置未變或 filterall 生效中不寫回', function() {
            let [a, b, c] = [{ 1: 'a' }, { 1: 'b' }, { 1: 'c' }]
            let run = (o, indTo = 2) => {
                let acts = []
                let vo = genVo({ rows: [a, b, c], keys: [1], opt: { keys: [1], rows: [a, b, c] }, ...o })
                vo.rowDragChange = (...args) => {
                    acts.push([vo.rowsFrom.act.from, vo.rowsFrom.act.rows === vo.rows && vo.opt.rows === vo.rows, ...args])
                }
                vo.triggerRowDragChange(0, indTo, a, [b, c, a])
                return { vo, acts }
            }
            let { vo, acts } = run({})
            assert.deepEqual(acts, [['rowDrag', true, 0, 2, a, [{ 1: 'b' }, { 1: 'c' }, { 1: 'a' }]]])
            assert.ok([b, c, a].every((r, i) => vo.rows[i] === r))
            for (let r of [run({ hasFilterall: true }), run({}, 0)]) {
                assert.deepEqual([r.acts, r.vo.rowsFrom.act], [[], null])
            }
        })

        it('KW18 表格就緒: 只有狀態為 showing 者監看淡入; 就緒後以當時之數據判斷編輯', function() {
            for (let state of ['showing', 'shown', null]) {
                let rows = [{ a: 1 }]
                let vo = genVo({ state, rows, autoFitColumn: false }, ['bindHeaderScrollSync', 'fitColumns', 'syncRowsPinn', 'watchFade'])
                vo.agReady({})
                assert.deepEqual(vo.calls, [['bindHeaderScrollSync'], ['syncRowsPinn', true], ...(state === 'showing' ? [['watchFade']] : [])])
                assert.ok(vo.rowsFrom.rowsIn === rows)
                assert.deepEqual([vo.opacity, vo.isReady], [1, true])
            }
        })

    })

    it('KW19 置頂置底之兩個方法各以自己之產生函數與選項名套用(R29)', function() {
        let rows = [{ a: 1 }, { a: 2 }]
        let vo = genVo({ api: genApi([], []), rows, genRowsPinnTop: (rs) => [{ top: rs.length }], genRowsPinnBottom: (rs) => [{ bottom: rs.length }] })
        vo.setRowsPinnTop(rows)
        assert.deepEqual(vo.api.options, { pinnedTopRowData: [{ top: 2 }] })
        vo.setRowsPinnBottom(rows)
        assert.deepEqual(vo.api.options, { pinnedTopRowData: [{ top: 2 }], pinnedBottomRowData: [{ bottom: 2 }] })
        assert.ok(vo.pinnSnap.top === vo.genRowsPinnTop && vo.pinnSnap.bottom === vo.genRowsPinnBottom)
    })

    it('KW20 下載之掛鉤誤給 async 函數而失敗者: 同步拋錯, 不成為未處理之 rejection(R15)', async function() {
        let bads = []
        let onBad = (err) => bads.push(err)
        process.on('unhandledRejection', onBad)
        try {
            let n = 0
            for (let name of ['funGetKeysHook', 'funGetLtdtHook', 'funGetMatHook']) {
                let vo = genVo({ opt: { keys: ['a'], rows: [{ a: 1 }] }, keys: ['a'], rows: [{ a: 1 }], kpHead: { a: 'a' } })
                assert.throws(() => vo.downloadData({
                    [name]: async () => {
                        n++
                        throw new Error('CANARY')
                    },
                }), { message: `[w-aggrid-vue] downloadData: ${name} must return synchronously, Promise is not supported` })
            }
            await new Promise((resolve) => setTimeout(resolve, 20))
            assert.equal(n, 3)
            assert.deepEqual(bads, [])
        }
        finally {
            process.removeListener('unhandledRejection', onBad)
        }
    })

})
