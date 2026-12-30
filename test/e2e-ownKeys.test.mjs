//欄位 key 一律為字面鍵名且只認自有鍵(規則帳本 R32): key 與物件內建成員同名(constructor、toString、hasOwnProperty、__proto__)、含「.」、重複時, 顯示、編輯、貼上、上傳、下載、過濾、showKeys 皆同一般欄位
//使用者路徑: ①開宿主頁 mount.html(設定由各案注入) ②看表頭與儲存格文字 ③真滑鼠雙擊、真鍵盤輸入與 Ctrl+V、經選檔視窗上傳 ④看畫面文字、宿主 opt.rows、下載檔
//受測之元件由 before 自現行 src 打包(test/tools/srcDist.mjs), 不依賴 dist/ 已重建
import assert from 'assert/strict'
import { useTmpDir, writeXlsx, readDownload, assertNoErrors, typeIntoFloatingFilter } from './tools/e2e-setup.mjs'
import { waitUntilExist } from './tools/e2eLib.mjs'
import { buildSrcDist, BUILD_TIMEOUT } from './tools/srcDist.mjs'
import { openMount, gridCells, waitCells, waitHeads, editCell, clickCell, setClipboard } from './tools/mountLib.mjs'

let tmp = useTmpDir('e2e-ownKeys')

//KS, 本檔所用之特殊欄位 key(第 1 欄為一般欄位, 供對照)
let KS = ['a', 'constructor', 'toString', 'hasOwnProperty', '__proto__']

//before, 於頁面內提供建列與讀列之函數: 以自有鍵讀寫, 使測試自身不受內建成員影響
let before0 = () => {
    window.__row = (pairs) => {
        let r = {}
        pairs.forEach(([k, v]) => Object.defineProperty(r, k, { value: v, enumerable: true, configurable: true, writable: true }))
        return r
    }
    //__pairs, 列之自有鍵與值, 另附原型是否仍為 Object.prototype
    window.__pairs = (r) => ({
        kvs: Object.keys(r).map((k) => [k, Object.getOwnPropertyDescriptor(r, k).get ? r[k] : Object.getOwnPropertyDescriptor(r, k).value]),
        plain: Object.getPrototypeOf(r) === Object.prototype,
    })
}

describe('e2e-ownKeys:欄位 key 為字面鍵名且只認自有鍵(R32)', function() {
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
        ctx = await openMount(cfg, { fpDist, before: before0, downloadsPath: tmp.dir })
        return ctx.page
    }

    //cfg2, g1 之列各欄皆有值, g2 之列只有 a 欄有值
    let cfg2 = () => {
        let keys = ['a', 'constructor', 'toString', 'hasOwnProperty', '__proto__']
        let opt = (rows) => ({ keys, defHeadFilterType: 'text', defCellEditable: true, rows })
        return [
            { id: 'g1', opt: opt([window.__row([['a', 'A'], ['constructor', 'C'], ['toString', 'T'], ['hasOwnProperty', 'H'], ['__proto__', 'P']])]) },
            { id: 'g2', opt: opt([window.__row([['a', 'B']])]) },
        ]
    }

    it('OK1 表頭顯示 key, 儲存格顯示該列自有鍵之值, 該列沒有之鍵為空白', async function() {
        let page = await open(cfg2)
        await waitHeads(page, 'g1', KS)
        await waitCells(page, 'g1', [['A', 'C', 'T', 'H', 'P']])
        await waitCells(page, 'g2', [['B', '', '', '', '']])
        assertNoErrors(ctx)
    })

    it('OK2 getDisplayDataKeys、getNowData、下載之二維陣列與實際檔案皆含全部欄位; 該列沒有之鍵下載為空白', async function() {
        let page = await open(cfg2)
        let r = await page.evaluate(() => {
            let g1 = window.__g('g1')
            return {
                keys: g1.getDisplayDataKeys(),
                now: g1.getNowData().map(window.__pairs),
                data: g1.downloadData({ fileName: 'a.xlsx' }),
                empty: window.__g('g2').downloadData({ fileName: 'b.xlsx' }),
            }
        })
        assert.deepEqual(r.keys, KS)
        assert.deepEqual(r.now, [{ kvs: [['a', 'A'], ['constructor', 'C'], ['toString', 'T'], ['hasOwnProperty', 'H'], ['__proto__', 'P']], plain: true }])
        assert.deepEqual(r.data, [KS, ['A', 'C', 'T', 'H', 'P']])
        assert.deepEqual(r.empty, [KS, ['B', '', '', '', '']])
        let dlP = page.waitForEvent('download')
        let shown = await page.evaluate(() => window.__g('g1').downloadDisplayData({ fileName: 'c.xlsx', useHead: true }))
        assert.deepEqual(shown, [KS, ['A', 'C', 'T', 'H', 'P']])
        let f = null
        for (let dl of [await dlP]) {
            f = await readDownload(dl, tmp.dir)
        }
        assert.deepEqual(f.data[0], KS)
        assertNoErrors(ctx)
    })

    it('OK3 雙擊編輯該列沒有之欄位, 寫入該列之自有鍵, 列之原型不變', async function() {
        let page = await open(cfg2)
        for (let i = 1; i < KS.length; i++) {
            await editCell(page, 'g2', 0, i, `n${i}`)
        }
        await waitCells(page, 'g2', [['B', 'n1', 'n2', 'n3', 'n4']])
        let row = await page.evaluate(() => window.__pairs(window.__vm.gs[1].opt.rows[0]))
        assert.deepEqual(row, { kvs: KS.map((k, i) => [k, i === 0 ? 'B' : `n${i}`]), plain: true })
        assertNoErrors(ctx)
    })

    it('OK4 Ctrl+V 貼上五欄, 依序寫入各欄', async function() {
        let page = await open(cfg2)
        await setClipboard(page, '1\t2\t3\t4\t5')
        await clickCell(page, 'g2', 0, 0)
        await page.keyboard.press('Control+V')
        await waitCells(page, 'g2', [['1', '2', '3', '4', '5']])
        let row = await page.evaluate(() => window.__pairs(window.__vm.gs[1].opt.rows[0]))
        assert.deepEqual(row, { kvs: KS.map((k, i) => [k, `${i + 1}`]), plain: true })
        assertNoErrors(ctx)
    })

    it('OK5 上傳之表頭與內建成員同名者依表頭原名寫入對應欄; 給空物件之鍵名對照不改變表頭', async function() {
        let page = await open(() => {
            let keys = ['a', 'constructor', 'toString', 'hasOwnProperty']
            return [
                { id: 'g1', opt: { keys, defHeadFilterType: 'text', kpConvertKeysWhenUploadData: { x: 'a' }, rows: [{ a: 'old' }] } },
            ]
        })
        let fp = await writeXlsx(tmp.file('ok5.xlsx'), [['x', 'constructor', 'toString', 'hasOwnProperty'], ['u1', 'u2', 'u3', 'u4'], ['v1', null, null, null]])
        let [fc] = await Promise.all([page.waitForEvent('filechooser'), page.evaluate(() => {
            window.__done = null
            window.__g('g1').uploadData().then((rows) => {
                window.__done = rows.map(window.__pairs)
            }, (err) => {
                window.__done = JSON.stringify(err)
            })
        })])
        await fc.setFiles(fp)
        await waitUntilExist(page, '上傳完成', () => window.__done !== null, { timeout: 20000 })
        let kvs = (vs) => ['a', 'constructor', 'toString', 'hasOwnProperty'].map((k, i) => [k, vs[i]])
        assert.deepEqual(await page.evaluate(() => window.__done), [
            { kvs: kvs(['u1', 'u2', 'u3', 'u4']), plain: true },
            { kvs: kvs(['v1', '', '', '']), plain: true },
        ])
        await waitCells(page, 'g1', [['u1', 'u2', 'u3', 'u4'], ['v1', '', '', '']])
        assertNoErrors(ctx)
    })

    it('OK6 各欄表頭過濾: 鍵盤輸入、setHeadFilter、getFilters、clearHeadFilter 皆以 key 指定', async function() {
        let page = await open(() => {
            let keys = ['a', 'constructor', 'toString', 'hasOwnProperty', '__proto__']
            let row = (s) => window.__row(keys.map((k, i) => [k, `${s}${i}`]))
            return [{ id: 'g1', opt: { keys, defHeadFilterType: 'text', rows: [row('p'), row('q')] } }]
        })
        let p = ['p0', 'p1', 'p2', 'p3', 'p4']
        let q = ['q0', 'q1', 'q2', 'q3', 'q4']
        for (let i = 1; i < KS.length; i++) {
            await typeIntoFloatingFilter(page, '#g1', i, `q${i}`)
            await waitCells(page, 'g1', [q])
            let fs = await page.evaluate(() => window.__g('g1').getFilters())
            assert.deepEqual(fs.map((f) => f.filter), [`q${i}`], KS[i])
            await page.evaluate((k) => window.__g('g1').clearHeadFilter(k), KS[i])
            await waitCells(page, 'g1', [p, q])
            await page.evaluate(({ k, t }) => window.__g('g1').setHeadFilter(k, t), { k: KS[i], t: `p${i}` })
            await waitCells(page, 'g1', [p])
            await page.evaluate(() => window.__g('g1').clearHeadFilterAll())
            await waitCells(page, 'g1', [p, q])
        }
        assertNoErrors(ctx)
    })

    it('OK7 showKeys 可指定、可隱藏與內建成員同名之欄', async function() {
        let page = await open(cfg2)
        await page.evaluate(() => window.__g('g1').showKeys(['__proto__', 'constructor']))
        await waitHeads(page, 'g1', ['__proto__', 'constructor'])
        await waitCells(page, 'g1', [['P', 'C']])
        assert.deepEqual(await page.evaluate(() => window.__g('g1').getDisplayDataKeys()), ['__proto__', 'constructor'])
        await page.evaluate(() => window.__g('g1').showKeys(['a', 'toString', 'hasOwnProperty']))
        await waitHeads(page, 'g1', ['a', 'toString', 'hasOwnProperty'])
        await waitCells(page, 'g1', [['A', 'T', 'H']])
        assertNoErrors(ctx)
    })

    it('OK8 各對照表給空物件時與內建成員同名之欄採預設; 有給該鍵者照所給', async function() {
        let page = await open(() => {
            let keys = ['a', 'constructor', 'toString']
            let names = ['kpHead', 'kpHeadWidth', 'kpHeadAlignH', 'kpHeadSort', 'kpHeadSortMethod', 'kpHeadFixLeft', 'kpHeadFilter', 'kpHeadFilterType', 'kpHeadDrag', 'kpHeadCheckBox', 'kpHeadFocusHighlight', 'kpHeadHide', 'kpRowStyle', 'kpRowDrag', 'kpColStyle', 'kpColSpan', 'kpCellAlignH', 'kpCellEditable', 'kpCellFormat', 'kpConvertKeysWhenUploadData']
            let empty = {}
            names.forEach((n) => {
                empty[n] = {}
            })
            let rows = [{ a: '1', constructor: '2', toString: '3' }]
            return [
                { id: 'g1', opt: { keys, defHeadFilterType: 'text', rows, ...empty } },
                {
                    id: 'g2',
                    opt: {
                        keys,
                        defHeadFilterType: 'text',
                        rows,
                        kpHead: { constructor: 'HC' },
                        kpHeadWidth: { constructor: 333 },
                        kpCellFormat: { constructor: (v) => `F${v}` },
                        kpCellEditable: { constructor: true },
                        kpColStyle: { constructor: () => ({ color: 'rgb(1, 2, 3)' }) },
                    },
                },
            ]
        })
        await waitHeads(page, 'g1', ['a', 'constructor', 'toString'])
        await waitCells(page, 'g1', [['1', '2', '3']])
        await waitHeads(page, 'g2', ['a', 'HC', 'toString'])
        await waitCells(page, 'g2', [['1', 'F2', '3']])
        let look = (id) => page.evaluate((id) => {
            let api = window.__g(id).getApi()
            return api.getColumns().map((c) => {
                let e = document.querySelector(`#${id} .ag-center-cols-container .ag-cell[col-id="${c.getColId()}"]`)
                return [c.getActualWidth() === 333, c.isCellEditable(api.getDisplayedRowAtIndex(0)), getComputedStyle(e).color === 'rgb(1, 2, 3)']
            })
        }, id)
        assert.deepEqual(await look('g1'), [[false, false, false], [false, false, false], [false, false, false]])
        assert.deepEqual(await look('g2'), [[false, false, false], [true, true, true], [false, false, false]])
        assertNoErrors(ctx)
    })

    it('OK9 含「.」之 key 為字面鍵名: 顯示、排序、過濾、編輯、下載皆讀寫同一鍵, 巢狀值不顯示', async function() {
        let page = await open(() => [
            { id: 'g1', opt: { keys: ['a.b', 'c'], defHeadFilterType: 'text', defCellEditable: true, rows: [{ 'a.b': 'y', 'c': '1' }, { 'a.b': 'x', 'c': '2' }] } },
            { id: 'g2', opt: { keys: ['a.b', 'c'], defHeadFilterType: 'text', rows: [{ a: { b: 'nested' }, c: '3' }] } },
        ])
        await waitCells(page, 'g1', [['y', '1'], ['x', '2']])
        await waitCells(page, 'g2', [['', '3']])
        assert.deepEqual(await page.evaluate(() => window.__g('g2').downloadData({ fileName: 'd.xlsx' })), [['a.b', 'c'], ['', '3']])
        await page.locator('#g1 .ag-header-row-column .ag-header-cell').first().click()
        await waitCells(page, 'g1', [['x', '2'], ['y', '1']])
        await typeIntoFloatingFilter(page, '#g1', 0, 'x')
        await waitCells(page, 'g1', [['x', '2']])
        await page.evaluate(() => window.__g('g1').clearHeadFilterAll())
        await waitCells(page, 'g1', [['x', '2'], ['y', '1']])
        await editCell(page, 'g1', 1, 0, 'z')
        await waitCells(page, 'g1', [['x', '2'], ['z', '1']])
        assert.deepEqual(await page.evaluate(() => JSON.parse(JSON.stringify(window.__vm.gs[0].opt.rows)).map((r) => [Object.keys(r).join(), r['a.b']]).sort()), [['a.b,c', 'x'], ['a.b,c', 'z']])
        assertNoErrors(ctx)
    })

    it('OK10 key 重複時兩欄之表頭 slot 皆收到原 key, 欄位清單與下載亦為原 key 且兩欄皆有值', async function() {
        let page = await open(() => [{ id: 'g1', opt: { keys: ['a', 'a', 'b'], defHeadFilterType: 'text', rows: [{ a: '1', b: '2' }] }, slots: { 'head-render': (p) => `H-${p.key}` } }])
        await waitHeads(page, 'g1', ['H-a', 'H-a', 'H-b'])
        await waitCells(page, 'g1', [['1', '1', '2']])
        let r = await page.evaluate(() => [window.__g('g1').getDisplayDataKeys(), window.__g('g1').downloadDisplayData({ fileName: 'e.xlsx' })])
        assert.deepEqual(r[0], ['a', 'a', 'b'])
        assert.deepEqual(r[1], [['a', 'a', 'b'], ['1', '1', '2']])
        assertNoErrors(ctx)
    })

    it('OK11 列數據於宿主就地增加與內建成員同名之鍵後, 重給列數據即顯示', async function() {
        let page = await open(cfg2)
        await page.evaluate(() => {
            window.__vm.gs[1].opt.rows = [window.__row([['a', 'B2'], ['constructor', 'C2'], ['__proto__', 'P2']])]
        })
        await waitCells(page, 'g2', [['B2', 'C2', '', '', 'P2']])
        assert.deepEqual(await gridCells(page, 'g1'), [['A', 'C', 'T', 'H', 'P']])
        assertNoErrors(ctx)
    })

    it('OK12 經 getApi 之列節點寫入與原值相同之值者回報未變更, 寫入不同之值者回報變更並觸發 cellChange, 皆與一般欄相同', async function() {
        let page = await open(() => {
            window.__chg = []
            let cellChange = (key) => {
                window.__chg.push(key)
            }
            return [{ id: 'g1', opt: { keys: ['a', 'constructor'], defHeadFilterType: 'text', cellChange, rows: [window.__row([['a', '1'], ['constructor', '2']])] } }]
        })
        await waitCells(page, 'g1', [['1', '2']])
        let write = (a, c) => page.evaluate(([v1, v2]) => {
            let api = window.__g('g1').getApi()
            let node = api.getDisplayedRowAtIndex(0)
            let [ca, cc] = api.getColumns()
            return [node.setDataValue(ca, v1), node.setDataValue(cc, v2)]
        }, [a, c])
        assert.deepEqual(await write('1', '2'), [false, false])
        assert.deepEqual(await write('3', '4'), [true, true])
        await waitCells(page, 'g1', [['3', '4']])
        await waitUntilExist(page, 'cellChange 觸發', () => window.__chg.length >= 2, { timeout: 5000 })
        assert.deepEqual(await page.evaluate(() => window.__chg), ['a', 'constructor'])
        assertNoErrors(ctx)
    })

})
