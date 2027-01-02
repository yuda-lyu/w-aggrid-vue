//以欄位 key 為鍵之對照表, 某鍵之值為 null、undefined 時之處置(規則帳本 R32 規則 5): 逐一對照表 × {未給, null, undefined, 有效值}
//  kpHead、kpHeadAlignH、kpCellAlignH、kpHeadSort、kpConvertKeysWhenUploadData 等同未給; 其餘對照表維持各自之判準(例如 kpHeadFilter 以 null 關閉該欄之過濾)
//  各案之 def* 取非內建預設之值, 使[用預設]與[沒有設定]可分辨
//使用者路徑: ①開宿主頁 mount.html, 每一對照表各一個表格, 依各狀態各開一頁 ②看表頭、儲存格、過濾框、勾選框、拖曳把手 ③真滑鼠點表頭排序、雙擊儲存格編輯; 上傳經選檔視窗, 下載讀回檔案
//受測之元件由 before 自現行 src 打包(test/tools/srcDist.mjs), 不依賴 dist/ 已重建
import assert from 'assert/strict'
import { useTmpDir, writeXlsx, readDownload, assertNoErrors } from './tools/e2e-setup.mjs'
import { waitUntilExist } from './tools/e2eLib.mjs'
import { buildSrcDist, BUILD_TIMEOUT } from './tools/srcDist.mjs'
import { openMount, gridCells, gridHeads, cellAt, waitCells, frames } from './tools/mountLib.mjs'

let tmp = useTmpDir('e2e-kpEmpty')

//STATES, a 欄之值之四種狀態
let STATES = ['none', 'null', 'undef', 'valid']

//TABLES, 對照表名 → 四種狀態(依 STATES 之順序)所觀察到之結果
let TABLES = {
    kpHead: ['a', 'a', 'a', 'HA'],
    kpHeadAlignH: ['flex-start', 'flex-start', 'flex-start', 'flex-end'],
    kpHeadSort: ['可排序', '可排序', '可排序', '不可排序'],
    kpHeadSortMethod: ['2,9,10', '10,2,9', '10,2,9', '10,9,2'], //未給為 defHeadSortMethod 之 auto, 空值為 ag-grid 內建之比較
    kpHeadFixLeft: ['不固定', '不固定', '不固定', '固定'],
    kpHeadFilter: ['有', '無', '無', '無'],
    kpHeadFilterType: ['text', 'text', 'text', 'number'],
    kpHeadDrag: ['可拖曳', '不可拖曳', '不可拖曳', '不可拖曳'],
    kpHeadCheckBox: ['無', '無', '無', '有'],
    kpHeadFocusHighlight: ['有', '無', '無', '無'],
    kpHeadHide: ['顯示', '顯示', '顯示', '隱藏'],
    kpHeadWidth: ['預設', '預設', '預設', '321'],
    kpRowStyle: ['', '', '', 'rgb(1, 2, 3)'],
    kpRowDrag: ['無', '無', '無', '有'],
    kpColStyle: ['', '', '', 'rgb(1, 2, 3)'],
    kpColSpan: ['1', '1', '1', '2'],
    kpCellAlignH: ['right', 'right', 'right', 'left'],
    kpCellEditable: ['可編輯', '不可編輯', '不可編輯', '不可編輯'],
    kpCellFormat: ['10', '10', '10', '[10]'],
}

//CFG, 某一狀態之各表格: 表格 id 即對照表名
let CFG = (state) => {
    let c = { state: JSON.stringify(state) }
    return `() => {
        let state = ${c.state}
        let valid = {
            kpHead: 'HA',
            kpHeadAlignH: 'right',
            kpHeadSort: false,
            kpHeadSortMethod: (a, b) => (a === b ? 0 : (a === '10' || b === '2' ? -1 : 1)),
            kpHeadFixLeft: true,
            kpHeadFilter: false,
            kpHeadFilterType: 'num',
            kpHeadDrag: false,
            kpHeadCheckBox: true,
            kpHeadFocusHighlight: false,
            kpHeadHide: true,
            kpHeadWidth: 321,
            kpRowStyle: () => ({ color: 'rgb(1, 2, 3)' }),
            kpRowDrag: true,
            kpColStyle: () => ({ color: 'rgb(1, 2, 3)' }),
            kpColSpan: () => 2,
            kpCellAlignH: 'left',
            kpCellEditable: false,
            kpCellFormat: (v) => '[' + v + ']',
        }
        return Object.keys(valid).map((name) => {
            let kp = { b: undefined }
            if (state !== 'none') {
                kp.a = { null: null, undef: undefined, valid: valid[name] }[state]
            }
            let isFix = name === 'kpHeadSortMethod'
            return {
                id: name,
                width: 900,
                opt: {
                    keys: ['a', 'b', 'c'],
                    height: 180,
                    defHeadAlignH: 'left',
                    defCellAlignH: 'right',
                    defHeadFilterType: 'text',
                    defCellEditable: true,
                    defHeadSortMethod: isFix ? 'auto' : null,
                    [name]: kp,
                    rows: [{ a: '10', b: 'b0', c: 'c0' }, { a: '9', b: 'b1', c: 'c1' }, { a: '2', b: 'b2', c: 'c2' }],
                },
            }
        })
    }`
}

describe('e2e-kpEmpty:對照表之空值(R32)', function() {
    let ctx = null
    let fpDist = null

    before(async function() {
        this.timeout(BUILD_TIMEOUT)
        tmp.make()
        fpDist = await buildSrcDist(tmp.file('dist'))
    })

    after(function() {
        tmp.clean()
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
        }
        ctx = null
    })

    //head, 表格 id 之 a 欄表頭(欄 id 為 a)
    let head = (page, id) => page.locator(`#${id} .ag-header-cell[col-id="a"]`).first()

    //asc, 點 a 欄表頭一次後各列 a 欄之文字; 沒有排序者為原順序
    let asc = async (page, id) => {
        await head(page, id).click()
        await frames(page, 3)
        return (await gridCells(page, id)).map((r) => r[0]).join(',')
    }

    //OBS, 各對照表之觀察
    let OBS = {
        kpHead: async (page, id) => (await gridHeads(page, id))[0],
        kpHeadAlignH: (page, id) => page.evaluate((id) => document.querySelector(`#${id} .ag-header-cell-label`).style.justifyContent, id),
        kpHeadSort: async (page, id) => (await asc(page, id) === '10,9,2' ? '不可排序' : '可排序'),
        kpHeadSortMethod: asc,
        kpHeadFixLeft: async (page, id) => (await page.locator(`#${id} .ag-pinned-left-header .ag-header-cell`).count() > 0 ? '固定' : '不固定'),
        kpHeadFilter: async (page, id) => (await page.locator(`#${id} .ag-floating-filter`).first().locator('input').count() > 0 ? '有' : '無'),
        kpHeadFilterType: async (page, id) => {
            //數值過濾之輸入框不收英文字母
            await page.locator(`#${id} .ag-floating-filter input:visible`).first().click()
            await page.keyboard.type('x9')
            return page.evaluate((id) => (document.querySelector(`#${id} .ag-floating-filter input`).value === 'x9' ? 'text' : 'number'), id)
        },
        kpHeadDrag: (page, id) => page.evaluate((id) => (window.__g(id).getApi().getColumns()[0].getColDef().suppressMovable ? '不可拖曳' : '可拖曳'), id),
        kpHeadCheckBox: async (page, id) => (await page.locator(`#${id} .ag-selection-checkbox`).count() > 0 ? '有' : '無'),
        kpHeadFocusHighlight: (page, id) => page.evaluate((id) => (document.querySelector(`#${id} .ag-center-cols-container .ag-cell`).classList.contains('no-border') ? '無' : '有'), id),
        kpHeadHide: async (page, id) => ((await gridHeads(page, id)).length === 2 ? '隱藏' : '顯示'),
        kpHeadWidth: (page, id) => page.evaluate((id) => {
            let w = document.querySelector(`#${id} .ag-header-cell`).getBoundingClientRect().width
            return w === 321 ? '321' : '預設'
        }, id),
        kpRowStyle: (page, id) => page.evaluate((id) => document.querySelector(`#${id} .ag-center-cols-container .ag-row`).style.color, id),
        kpRowDrag: async (page, id) => (await page.locator(`#${id} .ag-row-drag`).count() > 0 ? '有' : '無'),
        kpColStyle: (page, id) => page.evaluate((id) => document.querySelector(`#${id} .ag-center-cols-container .ag-cell`).style.color, id),
        kpColSpan: async (page, id) => `${4 - (await gridCells(page, id))[0].length}`,
        kpCellAlignH: (page, id) => page.evaluate((id) => document.querySelector(`#${id} .ag-center-cols-container .ag-cell`).style.textAlign, id),
        kpCellEditable: async (page, id) => {
            await cellAt(page, id, 0, 0).dblclick()
            await frames(page, 3)
            let b = await page.locator(`#${id} .ag-cell-inline-editing`).count() > 0
            await page.keyboard.press('Escape')
            return b ? '可編輯' : '不可編輯'
        },
        kpCellFormat: async (page, id) => (await gridCells(page, id))[0][0],
    }

    for (let [i, state] of STATES.entries()) {
        it(`KE1 各對照表之 a 欄為 ${state}`, async function() {
            let cfg = CFG(state)
            ctx = await openMount({ toString: () => cfg }, { fpDist, minCells: 9 * 15 })
            let { page } = ctx
            let now = {}
            for (let name of Object.keys(TABLES)) {
                now[name] = await OBS[name](page, name)
            }
            assert.deepEqual(now, Object.fromEntries(Object.entries(TABLES).map(([k, v]) => [k, v[i]])))
            assertNoErrors(ctx)
        })
    }

    it('KE2 下載之表頭與畫面相同: 值為 null、undefined 者為該 key', async function() {
        ctx = await openMount(() => [{
            id: 'g1',
            opt: { keys: ['a', 'b', 'c', 1], defHeadFilterType: 'text', kpHead: { a: null, b: undefined, c: 'HC', 1: null }, rows: [{ a: 'p', b: 'q', c: 'r', 1: 's' }] },
        }], { fpDist, downloadsPath: tmp.dir })
        let { page } = ctx
        assert.deepEqual(await gridHeads(page, 'g1'), ['a', 'b', 'HC', '1'])
        for (let name of ['downloadData', 'downloadDisplayData']) {
            let [dl, data] = await Promise.all([page.waitForEvent('download'), page.evaluate((name) => window.__g('g1')[name]({ fileName: 'ke2.xlsx', useHead: true }), name)])
            assert.deepEqual(data, [['a', 'b', 'HC', '1'], ['p', 'q', 'r', 's']], name)
            assert.deepEqual((await readDownload(dl, tmp.dir)).data, data, name)
        }
        assertNoErrors(ctx)
    })

    it('KE3 kpConvertKeysWhenUploadData 之值為 null、undefined 者該表頭不轉換', async function() {
        ctx = await openMount(() => [{
            id: 'g1',
            opt: { keys: ['a', 'b', 'c', 'd'], defHeadFilterType: 'text', kpConvertKeysWhenUploadData: { a: null, b: undefined, 名稱: 'c' }, rows: [{ a: 'old' }] },
        }], { fpDist })
        let { page } = ctx
        let fp = await writeXlsx(tmp.file('ke3.xlsx'), [['a', 'b', '名稱', 'd'], ['u1', 'u2', 'u3', 'u4']])
        let [fc] = await Promise.all([page.waitForEvent('filechooser'), page.evaluate(() => {
            window.__done = null
            window.__g('g1').uploadData().then(() => {
                window.__done = 'ok'
            }, (err) => {
                window.__done = JSON.stringify(err)
            })
        })])
        await fc.setFiles(fp)
        await waitUntilExist(page, '上傳完成', () => window.__done !== null, { timeout: 20000 })
        assert.equal(await page.evaluate(() => window.__done), 'ok')
        await waitCells(page, 'g1', [['u1', 'u2', 'u3', 'u4']])
        assert.deepEqual(await page.evaluate(() => Object.keys(window.__vm.gs[0].opt.rows[0])), ['a', 'b', 'c', 'd'])
        assertNoErrors(ctx)
    })

    it('KE4 kpColumnFormat 之值為 null、undefined 者為通用格式且不提示', async function() {
        ctx = await openMount(() => [{
            id: 'g1',
            opt: { keys: ['a', 'b', 'c', 'd'], defHeadFilterType: 'text', rows: [{ a: 'p', b: 'q', c: 'r', d: 's' }] },
        }], { fpDist, downloadsPath: tmp.dir })
        let { page } = ctx
        let [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => {
            window.__g('g1').downloadData({ fileName: 'ke4.xlsx', debug: true, kpColumnFormat: { a: null, b: undefined, c: '@' } })
        })])
        let f = await readDownload(dl, tmp.dir)
        assert.deepEqual([0, 1, 2, 3].map((j) => f.fmts.cols[j] || ''), ['', '', '@', ''])
        assert.deepEqual(ctx.logs.filter((l) => /invalid/.test(l.text)), [])
        assertNoErrors(ctx)
    })

})
