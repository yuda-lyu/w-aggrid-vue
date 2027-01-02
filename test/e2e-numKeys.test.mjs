//欄位 key 為有限數值(規則帳本 R32): 顯示、排序、過濾、編輯、貼上、上傳、下載同一般欄位; 數值與其文字為同一欄, 故對照表、showKeys、setHeadFilter 等以兩者之一給予皆對得上; 交給使用端之 key 為 opt.keys 所給之原值
//使用者路徑: ①開宿主頁 mount.html(設定由各案注入) ②看表頭與儲存格文字 ③真滑鼠點表頭與儲存格、真鍵盤輸入與 Ctrl+V、經選檔視窗上傳 ④看畫面文字、宿主 opt.rows、各回呼收到之 key、下載檔
//受測之元件由 before 自現行 src 打包(test/tools/srcDist.mjs), 不依賴 dist/ 已重建
import assert from 'assert/strict'
import { useTmpDir, writeXlsx, readDownload, assertNoErrors, typeIntoFloatingFilter } from './tools/e2e-setup.mjs'
import { waitUntilExist, pollUntil } from './tools/e2eLib.mjs'
import { buildSrcDist, BUILD_TIMEOUT } from './tools/srcDist.mjs'
import { openMount, gridHeads, waitCells, waitHeads, cellAt, editCell, clickCell, setClipboard, frames } from './tools/mountLib.mjs'

let tmp = useTmpDir('e2e-numKeys')

//CFG, 表格 g1: 整數、小數、負數與一般之欄位 key
let CFG = () => [{
    id: 'g1',
    opt: {
        keys: [1, 2.5, -3, 'a'],
        defHeadFilterType: 'text',
        defCellEditable: true,
        rows: [{ '1': 'p1', '2.5': 'q1', '-3': 'r1', 'a': 's1' }, { '1': 'p2', '2.5': 'q2', '-3': 'r2', 'a': 's2' }],
    },
}]

describe('e2e-numKeys:數值欄位鍵(R32)', function() {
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

    let open = async (cfg) => {
        ctx = await openMount(cfg, { fpDist, downloadsPath: tmp.dir })
        return ctx.page
    }

    //assertClean, 無錯誤, 亦無 ag-grid 之警告(例如不合法之欄位定義)
    let assertClean = () => {
        assertNoErrors(ctx)
        assert.deepEqual(ctx.logs.filter((l) => /AG Grid/i.test(l.text)).map((l) => l.text), [])
    }
    let rows = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__vm.gs[0].opt.rows)))

    it('NK1 表頭為 key 之文字, 儲存格顯示該欄之值', async function() {
        let page = await open(CFG)
        await waitHeads(page, 'g1', ['1', '2.5', '-3', 'a'])
        await waitCells(page, 'g1', [['p1', 'q1', 'r1', 's1'], ['p2', 'q2', 'r2', 's2']])
        assertClean()
    })

    it('NK2 點表頭排序、浮動過濾框輸入、filterall 皆依該欄之值', async function() {
        let page = await open(CFG)
        let head = page.locator('#g1 .ag-header-row-column .ag-header-cell').first()
        await head.click()
        await head.click()
        let r1 = ['p1', 'q1', 'r1', 's1']
        let r2 = ['p2', 'q2', 'r2', 's2']
        await waitCells(page, 'g1', [r2, r1])
        await typeIntoFloatingFilter(page, '#g1', 0, 'p1')
        await waitCells(page, 'g1', [r1])
        await page.evaluate(() => window.__g('g1').clearHeadFilterAll())
        await waitCells(page, 'g1', [r2, r1])
        await page.evaluate(() => {
            window.__vm.$set(window.__vm.gs[0], 'filterall', 'q2')
        })
        await waitCells(page, 'g1', [r2])
        assertClean()
    })

    it('NK3 setHeadFilter、clearHeadFilter 以數值或其文字指定同一欄', async function() {
        let page = await open(CFG)
        let all = [['p1', 'q1', 'r1', 's1'], ['p2', 'q2', 'r2', 's2']]
        for (let [k1, k2] of [[1, '1'], ['1', 1], [2.5, '2.5'], ['-3', -3]]) {
            await page.evaluate((k) => window.__g('g1').setHeadFilter(k, '2'), k1)
            await waitCells(page, 'g1', [all[1]])
            assert.deepEqual((await page.evaluate(() => window.__g('g1').getFilters())).map((f) => f.filter), ['2'], String(k1))
            await page.evaluate((k) => window.__g('g1').clearHeadFilter(k), k2)
            await waitCells(page, 'g1', all)
        }
        assertClean()
    })

    it('NK4 雙擊編輯寫入該列之同名鍵', async function() {
        let page = await open(CFG)
        await editCell(page, 'g1', 0, 0, 'n1')
        await editCell(page, 'g1', 1, 2, 'n2')
        await waitCells(page, 'g1', [['n1', 'q1', 'r1', 's1'], ['p2', 'q2', 'n2', 's2']])
        assert.deepEqual(await rows(page), [{ '1': 'n1', '2.5': 'q1', '-3': 'r1', 'a': 's1' }, { '1': 'p2', '2.5': 'q2', '-3': 'n2', 'a': 's2' }])
        assertClean()
    })

    it('NK5 Ctrl+V 貼上; pasteText 之起點欄以數值或其文字給予皆可', async function() {
        let page = await open(CFG)
        await setClipboard(page, '1\t2\t3\t4')
        await clickCell(page, 'g1', 0, 0)
        await page.keyboard.press('Control+V')
        await waitCells(page, 'g1', [['1', '2', '3', '4'], ['p2', 'q2', 'r2', 's2']])
        await page.evaluate(() => window.__g('g1').pasteText('x', 1, 2.5))
        await waitCells(page, 'g1', [['1', '2', '3', '4'], ['p2', 'x', 'r2', 's2']])
        await page.evaluate(() => window.__g('g1').pasteText('y', 1, '-3'))
        await waitCells(page, 'g1', [['1', '2', '3', '4'], ['p2', 'x', 'y', 's2']])
        assert.deepEqual(await rows(page), [{ '1': '1', '2.5': '2', '-3': '3', 'a': '4' }, { '1': 'p2', '2.5': 'x', '-3': 'y', 'a': 's2' }])
        assertClean()
    })

    it('NK6 上傳之表頭為數值儲存格或其文字者寫入對應欄; 依對照轉換亦同', async function() {
        let page = await open(() => [{
            id: 'g1',
            opt: { keys: [1, 2.5, 'a'], defHeadFilterType: 'text', kpConvertKeysWhenUploadData: { 名稱: 2.5 }, rows: [{ 1: 'old' }] },
        }])
        let fp = await writeXlsx(tmp.file('nk6.xlsx'), [[1, '名稱', 'a'], ['u1', 'u2', 'u3'], ['v1', 'v2', 'v3']])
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
        await waitCells(page, 'g1', [['u1', 'u2', 'u3'], ['v1', 'v2', 'v3']])
        assert.deepEqual(await rows(page), [{ 1: 'u1', 2.5: 'u2', a: 'u3' }, { 1: 'v1', 2.5: 'v2', a: 'v3' }])
        assertClean()
    })

    it('NK7 下載之二維陣列與實際檔案含全部欄位; 顯示數據之下載依畫面', async function() {
        let page = await open(CFG)
        let mat = [['1', '2.5', '-3', 'a'], ['p1', 'q1', 'r1', 's1'], ['p2', 'q2', 'r2', 's2']]
        for (let name of ['downloadData', 'downloadDisplayData']) {
            let [dl, data] = await Promise.all([page.waitForEvent('download'), page.evaluate((name) => window.__g('g1')[name]({ fileName: 'nk7.xlsx', useHead: true, kpColumnFormat: { 1: '@' } }), name)])
            let f = await readDownload(dl, tmp.dir)
            assert.deepEqual(data, mat, name)
            assert.deepEqual(f.data, mat, name)
            assert.equal(f.fmts.cols[0], '@', `${name}: 格式以文字鍵名對上`)
        }
        assertClean()
    })

    it('NK8 showKeys 以數值或其文字指定; 其後換 opt 仍維持所切換之顯示', async function() {
        let page = await open(CFG)
        await page.evaluate(() => window.__g('g1').showKeys(['a', '1']))
        await waitHeads(page, 'g1', ['a', '1'])
        await page.evaluate(() => window.__g('g1').showKeys([-3, 1]))
        await waitHeads(page, 'g1', ['-3', '1'])
        assert.deepEqual(await page.evaluate(() => window.__g('g1').getDisplayDataKeys()), [-3, 1])
        await page.evaluate(() => {
            let g = window.__vm.gs[0]
            g.opt = { ...g.opt, rows: [{ '1': 'z1', '-3': 'z3' }] }
        })
        await waitCells(page, 'g1', [['z3', 'z1']])
        assert.deepEqual(await gridHeads(page, 'g1'), ['-3', '1'])
        assertClean()
    })

    it('NK9 各回呼、slot props 所交出之 key 為 opt.keys 所給之原值', async function() {
        let page = await open(() => {
            window.__ks = {}
            let rec = (name) => (k) => {
                window.__ks[name] = k
            }
            let recAt = (name, i) => (...args) => {
                window.__ks[name] = args[i]
            }
            let f = (name, r) => (v, key) => {
                window.__ks[name] = key
                return r
            }
            return [{
                id: 'g1',
                slots: {
                    'cell-render': (p) => {
                        window.__ks.cellRender = p.key
                        return p.value
                    },
                    'head-render': (p) => {
                        window.__ks.headRender = p.key
                        return p.key
                    },
                    'cell-tooltip': (p) => {
                        window.__ks.cellTooltip = p.key
                        return ''
                    },
                    'head-tooltip': (p) => {
                        window.__ks.headTooltip = p.key
                        return ''
                    },
                },
                opt: {
                    keys: [1],
                    defHeadFilterType: 'text',
                    defCellEditable: true,
                    kpCellFormat: { 1: f('kpCellFormat', null) },
                    kpColSpan: { 1: f('kpColSpan', 1) },
                    kpRowStyle: { 1: f('kpRowStyle', {}) },
                    rowClick: rec('rowClick'),
                    rowDbClick: rec('rowDbClick'),
                    rowChange: rec('rowChange'),
                    cellClick: rec('cellClick'),
                    cellDbClick: rec('cellDbClick'),
                    cellChange: rec('cellChange'),
                    cellMouseEnter: rec('cellMouseEnter'),
                    cellMouseLeave: rec('cellMouseLeave'),
                    rowMouseEnter: recAt('rowMouseEnter', 0),
                    rowMouseLeave: recAt('rowMouseLeave', 0),
                    rows: [{ 1: 'p1' }, { 1: 'p2' }],
                },
            }]
        })
        await cellAt(page, 'g1', 1, 0).hover()
        await cellAt(page, 'g1', 0, 0).hover()
        await page.locator('#g1 .ag-header-cell').first().hover()
        await editCell(page, 'g1', 0, 0, 'n1')
        await page.locator('#outside').hover()
        let names = ['cellRender', 'headRender', 'kpCellFormat', 'kpColSpan', 'rowClick', 'rowDbClick', 'rowChange', 'cellClick', 'cellDbClick', 'cellChange', 'cellMouseEnter', 'cellMouseLeave', 'rowMouseEnter', 'rowMouseLeave', 'cellTooltip', 'headTooltip']
        await pollUntil('各回呼皆已觸發', async () => {
            let ks = await page.evaluate(() => Object.keys(window.__ks))
            return names.every((n) => ks.includes(n))
        }, { timeout: 10000, interval: 50 }).catch(() => null)
        let ks = await page.evaluate(() => window.__ks)
        for (let n of names) {
            assert.equal(ks[n], 1, `${n}: ${JSON.stringify(ks)}`)
        }
        assertClean()
    })

    it('NK10 同時給數值與其文字者為重複之欄: 各顯示一欄, 貼上只寫第一欄', async function() {
        let page = await open(() => [{
            id: 'g1',
            opt: { keys: [1, '1', 'a'], defHeadFilterType: 'text', defCellEditable: true, rows: [{ 1: 'p', a: 's' }] },
        }])
        await waitHeads(page, 'g1', ['1', '1', 'a'])
        await waitCells(page, 'g1', [['p', 'p', 's']])
        assert.deepEqual(await page.evaluate(() => window.__g('g1').getDisplayDataKeys()), [1, '1', 'a'])
        await page.evaluate(() => window.__g('g1').pasteText('x\ty\tz', 0, 1))
        await waitCells(page, 'g1', [['x', 'x', 'z']])
        assert.deepEqual(await rows(page), [{ 1: 'x', a: 'z' }])
        assertClean()
    })

    it('NK11 各對照表之鍵為數值之文字者對得上數值 key', async function() {
        let page = await open(() => [{
            id: 'g1',
            opt: {
                keys: [1, 2, 3],
                defHeadFilterType: 'text',
                kpHead: { 1: 'H1' },
                kpHeadHide: { 2: true },
                kpHeadWidth: { 1: 333 },
                kpHeadFilter: { 3: false },
                kpColStyle: { 1: () => ({ color: 'rgb(1, 2, 3)' }) },
                kpCellAlignH: { 3: 'right' },
                kpCellFormat: { 3: (v) => `[${v}]` },
                rows: [{ 1: 'p', 2: 'q', 3: 'r' }],
            },
        }])
        await waitHeads(page, 'g1', ['H1', '3'])
        await waitCells(page, 'g1', [['p', '[r]']])
        await frames(page)
        let st = await page.evaluate(() => {
            let cs = Array.from(document.querySelectorAll('#g1 .ag-center-cols-container .ag-cell'))
            let hs = Array.from(document.querySelectorAll('#g1 .ag-header-row-column .ag-header-cell'))
            return {
                width: hs[0].getBoundingClientRect().width,
                color: cs[0].style.color,
                align: cs[1].style.textAlign,
                filters: document.querySelectorAll('#g1 .ag-floating-filter input').length,
            }
        })
        assert.deepEqual(st, { width: 333, color: 'rgb(1, 2, 3)', align: 'right', filters: 1 })
        assertClean()
    })

})
