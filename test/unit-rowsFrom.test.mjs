//opt.rowsChange 第 2 引數 from 之判定(規則帳本 R38)與上傳寫入之單元測試
//層級 unit-: 以 test/tools/vueScript.mjs 於 node 執行元件碼之 <script>, 以假實例與假表格(ag-grid api)呼叫, 不起瀏覽器; 真瀏覽器之觸發次數與次序由 e2e-rowsFrom 驗證
import assert from 'assert/strict'
import { loadVueScript } from './tools/vueScript.mjs'


//genApi, 假表格: dispatch 取當下已掛上之監聽函數(ag-grid 於發出當下排定接收者), 回傳於其後送達之函數
let genApi = () => {
    let fns = []
    let api = {
        destroyed: false,
        nAdd: 0,
        nRemove: 0,
        isDestroyed: () => api.destroyed,
        addEventListener: (type, f) => {
            assert.equal(type, 'rowDataUpdated')
            api.nAdd++
            fns.push(f)
        },
        removeEventListener: (type, f) => {
            assert.equal(type, 'rowDataUpdated')
            api.nRemove++
            fns = fns.filter((v) => v !== f)
        },
        size: () => fns.length,
        dispatch: () => {
            let arr = fns.slice()
            return () => arr.forEach((f) => f())
        },
    }
    return api
}

//genVo, 假實例: $nextTick 之函數集中於 flush 時執行(一次 Vue 更新之結束)
let genVo = (o = {}) => {
    let ticks = []
    let vo = {
        api: genApi(),
        getApi: () => vo.api,
        rows: [{ a: 1 }],
        hasFilterall: false,
        rowsMark: null,
        $nextTick: (f) => {
            ticks.push(f)
        },
        flush: () => ticks.splice(0).forEach((f) => f()),
        ...o,
    }
    return vo
}

describe('unit-rowsFrom:列變更來源之判定(R38)與上傳寫入(R17)', function() {
    let F = null
    let picks = null
    let sheets = null

    before(async function() {
        F = await loadVueScript(['initRowsFrom', 'bindRowsLoad', 'setRowsAct', 'watchRowsLoad', 'takeRowsLoad', 'takeCellEdit'], {
            domShowInputAndGetFilesU8Arrs: async () => picks,
            getDataFromExcelFileU8Arr: async () => sheets,
        })
    })

    //load, 於本次更新內經一次載入之完整流程: 監看、表格發出事件、更新結束、送達, 回傳 from
    let load = (vo) => {
        F.watchRowsLoad(vo)
        let fire = vo.api.dispatch()
        vo.flush()
        fire()
        return F.takeRowsLoad(vo)
    }

    it('RU1 使用端換入為 load; 表格方法換入者為其名稱, 且只作用於該次更新', function() {
        let vo = genVo()
        F.initRowsFrom(vo)
        assert.equal(load(vo), 'load')
        for (let from of ['paste', 'upload', 'rowDrag']) {
            vo.rows = [{ a: from }]
            F.setRowsAct(vo, vo.rows, from)
            assert.equal(load(vo), from)
            assert.equal(load(vo), 'load', '其後之載入')
        }
        assert.deepEqual([vo.api.size(), vo.api.nAdd, vo.api.nRemove], [0, 7, 7], '監聽函數於更新後解除')
    })

    it('RU2 同一次更新內先有表格方法後由使用端換入另一陣列者為 load; 同一陣列已有紀錄者沿用先者, 換成另一陣列者以後者為準', function() {
        let vo = genVo()
        F.initRowsFrom(vo)
        F.setRowsAct(vo, vo.rows, 'upload')
        vo.rows = [{ a: 2 }]
        assert.equal(load(vo), 'load')
        F.setRowsAct(vo, vo.rows, 'rowDrag')
        F.setRowsAct(vo, vo.rows, 'paste')
        assert.equal(load(vo), 'rowDrag')
        F.setRowsAct(vo, vo.rows, 'rowDrag')
        vo.rows = [{ a: 3 }]
        F.setRowsAct(vo, vo.rows, 'paste')
        assert.equal(load(vo), 'paste')
    })

    it('RU3 紀錄於更新後清除, 但不清除其後才設之紀錄', function() {
        let vo = genVo()
        F.initRowsFrom(vo)
        F.setRowsAct(vo, vo.rows, 'paste')
        vo.flush()
        assert.equal(load(vo), 'load', '該次更新已結束')
        let first = [{ a: 2 }]
        F.setRowsAct(vo, first, 'paste')
        let old = []
        let tick = vo.$nextTick
        vo.$nextTick = (f) => old.push(f)
        vo.rows = [{ a: 3 }]
        F.setRowsAct(vo, vo.rows, 'upload')
        vo.$nextTick = tick
        vo.flush() //只執行第一筆之清除
        assert.equal(load(vo), 'upload')
        old.forEach((f) => f())
        assert.equal(load(vo), 'load')
    })

    it('RU4 沒有成因之載入事件(使用端經 getApi 更新數據)為 load; 成因只取用一次', function() {
        let vo = genVo()
        F.initRowsFrom(vo)
        assert.equal(F.takeRowsLoad(vo), 'load')
        F.setRowsAct(vo, vo.rows, 'paste')
        assert.deepEqual([load(vo), F.takeRowsLoad(vo)], ['paste', 'load'])
    })

    it('RU5 表格不可用者不掛監聽; 更新前已銷毀者不呼叫解除', function() {
        for (let api of [null, undefined]) {
            let vo = genVo({ api })
            F.initRowsFrom(vo)
            F.watchRowsLoad(vo)
            vo.flush()
            assert.equal(F.takeRowsLoad(vo), 'load')
        }
        let vo = genVo()
        F.initRowsFrom(vo)
        vo.api.destroyed = true
        F.watchRowsLoad(vo)
        vo.flush()
        assert.deepEqual([vo.api.nAdd, vo.api.nRemove], [0, 0])
        vo.api.destroyed = false
        F.watchRowsLoad(vo)
        vo.api.destroyed = true
        vo.flush()
        assert.deepEqual([vo.api.nAdd, vo.api.nRemove], [1, 0])
    })

    it('RU6 filterall 生效中: 編輯使同一陣列之內容改變而重新載入者為 edit, 每次編輯只用一次; 沒有新編輯者為 load', function() {
        let vo = genVo({ hasFilterall: true, rowsMark: {} })
        F.initRowsFrom(vo)
        assert.equal(load(vo), 'load')
        //edit, 編輯儲存格: 內容標記改變, 編輯事件先於載入事件送達
        let edit = (n) => {
            vo.rowsMark = {}
            F.watchRowsLoad(vo)
            let fire = vo.api.dispatch()
            vo.flush()
            for (let i = 0; i < n; i++) {
                assert.equal(F.takeCellEdit(vo, {}, vo.rows[0]), 'edit')
            }
            fire()
            return F.takeRowsLoad(vo)
        }
        assert.deepEqual([edit(1), edit(1), edit(2), edit(0)], ['edit', 'edit', 'edit', 'load'])
        //內容標記未變(filterall 改變)者, 其間之編輯不使載入成為 edit
        F.watchRowsLoad(vo)
        let fire = vo.api.dispatch()
        F.takeCellEdit(vo, {}, vo.rows[0])
        fire()
        assert.equal(F.takeRowsLoad(vo), 'load')
        //換入另一陣列者亦然
        vo.rows = [{ a: 9 }]
        vo.rowsMark = {}
        F.watchRowsLoad(vo)
        fire = vo.api.dispatch()
        vo.flush()
        vo.rowsFrom.nEdit++
        fire()
        assert.equal(F.takeRowsLoad(vo), 'load')
    })

    it('RU7 filterall 生效中: 監看之後至送達之間已用過之編輯不再算; 剛開始或剛結束 filterall 者為 load', function() {
        let vo = genVo({ hasFilterall: true, rowsMark: {} })
        F.initRowsFrom(vo)
        load(vo)
        //兩次監看皆於編輯之前, 編輯只有一次: 第一次載入用掉
        let fires = []
        for (let i = 0; i < 2; i++) {
            vo.rowsMark = {}
            F.watchRowsLoad(vo)
            fires.push(vo.api.dispatch())
            vo.flush()
        }
        F.takeCellEdit(vo, {}, vo.rows[0])
        assert.deepEqual(fires.map((fire) => {
            fire()
            return F.takeRowsLoad(vo)
        }), ['edit', 'load'])
        //hasFilterall 為 false 時沒有內容標記
        for (let b of [false, true]) {
            vo.hasFilterall = b
            vo.rowsMark = {}
            F.watchRowsLoad(vo)
            let fire = vo.api.dispatch()
            vo.flush()
            F.takeCellEdit(vo, {}, vo.rows[0])
            fire()
            assert.equal(F.takeRowsLoad(vo), 'load', String(b))
        }
    })

    it('RU8 編輯: 被改之列仍在表格內或為置頂置底列者為 edit; 已換掉之列為 load, 以最近一次已送達之載入為準', function() {
        let vo = genVo()
        F.initRowsFrom(vo)
        let old = vo.rows[0]
        assert.equal(F.takeCellEdit(vo, {}, old), 'edit', '尚無載入紀錄者以 vo.rows 判斷')
        assert.equal(F.takeCellEdit(vo, {}, { a: 1 }), 'load')
        load(vo)
        vo.rows = [{ a: 2 }]
        assert.equal(F.takeCellEdit(vo, {}, old), 'edit', '換入之數據尚未送達')
        load(vo)
        assert.equal(F.takeCellEdit(vo, {}, old), 'load')
        assert.equal(F.takeCellEdit(vo, null, vo.rows[0]), 'edit')
        for (let rowPinned of ['top', 'bottom']) {
            assert.equal(F.takeCellEdit(vo, { rowPinned }, { a: 'sum' }), 'edit')
        }
        assert.equal(F.takeCellEdit(vo, { rowPinned: null }, { a: 'sum' }), 'load')
    })

    describe('uploadData 寫入之列', function() {

        //up, 以讀檔結果 rows 執行 uploadData, 回傳將寫入之列或 reject 之值
        let up = async (rows, opt = {}, o = {}) => {
            picks = [{ u8a: new Uint8Array() }]
            sheets = [{ data: rows }]
            let got = null
            let vo = genVo({ opt: {}, keys: ['a', 'b'], ...o })
            F.initRowsFrom(vo)
            vo.$nextTick = async () => {}
            Object.defineProperty(vo.opt, 'rows', {
                get: () => [{ a: 'old', b: '' }],
                set: (rs) => {
                    got = rs
                },
                enumerable: true,
            })
            let err = null
            await F.component.methods.uploadData.call(vo, opt).catch((e) => {
                err = e
            })
            return { got, err, vo }
        }

        it('RU9 寫入之成因為 upload', async function() {
            let { got, vo } = await up([{ a: 1, b: 2 }])
            assert.deepEqual(got, [{ a: 1, b: 2 }])
            assert.equal(vo.rowsFrom.act.from, 'upload')
            assert.ok(vo.rowsFrom.act.rows === vo.rows)
        })

        it('RU10 kpConvertKeysWhenUploadData: 值為 null、undefined 者該表頭不轉換, 數值者轉為其文字; 鍵為內建成員名者只認自有鍵', async function() {
            let { got } = await up([{ a: 1, 乙: 2, 丙: 3, constructor: 4 }], {}, {
                keys: ['a', 'b', 7, 'constructor'],
                kpConvertKeysWhenUploadData: { a: null, b: undefined, 乙: 'b', 丙: 7 },
            })
            assert.deepEqual(got.map((r) => ['a', 'b', '7', 'constructor'].map((k) => r[k])), [[1, 2, 3, 4]])
        })

        it('RU11 beforeUpload 所回傳之列, 讀取欄位值拋錯者以原錯誤 reject 而不寫入空字串', async function() {
            let e = new Error('CANARY')
            let row = { a: 1 }
            Object.defineProperty(row, 'b', {
                get: () => {
                    throw e
                },
                enumerable: true,
            })
            let { got, err } = await up([{ a: 1 }], { beforeUpload: () => [row] })
            assert.equal(got, null)
            assert.ok(err === e)
        })

    })

})
