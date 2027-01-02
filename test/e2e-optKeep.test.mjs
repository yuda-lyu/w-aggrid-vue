//opt 變更與各選項之有效值(規則帳本 R35、R36): showKeys 之結果於無關設定變更時保留; 過濾器種類、欄寬、欄合併之無效值採預設; 編輯完成時該列不出現空白畫面; 銷毀後不再操作表格
//使用者路徑: ①開宿主頁 mount.html ②宿主改變設定, 或真滑鼠雙擊儲存格、真鍵盤輸入 ③看表頭欄序、儲存格文字與寬度
//受測之元件由 before 自現行 src 打包(test/tools/srcDist.mjs), 不依賴 dist/ 已重建
import assert from 'assert/strict'
import { useTmpDir, assertNoErrors, typeIntoFloatingFilter } from './tools/e2e-setup.mjs'
import { buildSrcDist, BUILD_TIMEOUT } from './tools/srcDist.mjs'
import { pollUntil } from './tools/e2eLib.mjs'
import { openMount, gridHeads, gridCells, waitHeads, waitCells, cellAt, waitEditor, frames } from './tools/mountLib.mjs'

let tmp = useTmpDir('e2e-optKeep')

describe('e2e-optKeep:opt 變更與選項有效值(R35、R36)', function() {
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

    let open = async (cfg, opt = {}) => {
        ctx = await openMount(cfg, { fpDist, ...opt })
        return ctx.page
    }

    let cfgAbc = () => [{ id: 'g1', opt: { keys: ['a', 'b', 'c'], defHeadFilterType: 'text', rows: [{ a: 1, b: 2, c: 3 }] } }]

    //settle, 等宿主之變更套用完(負向斷言前)
    let settle = async (page) => {
        await frames(page, 4)
        await page.waitForTimeout(150)
    }

    //chgs, 與欄位顯示無關之設定變更
    let chgs = {
        '整個換新 opt 並給新列': () => {
            let g = window.__vm.gs[0]
            g.opt = { ...g.opt, rows: [{ a: 4, b: 5, c: 6 }] }
        },
        '只換 opt.rows': () => {
            window.__vm.gs[0].opt.rows = [{ a: 7, b: 8, c: 9 }]
        },
        '換 language': () => {
            let g = window.__vm.gs[0]
            g.opt = { ...g.opt, language: 'zh-tw' }
        },
        '換 localeText': () => {
            let g = window.__vm.gs[0]
            g.opt = { ...g.opt, localeText: { noRowsToShow: 'none' } }
        },
        '給內容相同之新 keys 與新 kpHeadHide': () => {
            let g = window.__vm.gs[0]
            g.opt = { ...g.opt, keys: ['a', 'b', 'c'], kpHeadHide: {} }
        },
        '換 defCellEditable 與 kpHead': () => {
            let g = window.__vm.gs[0]
            g.opt = { ...g.opt, defCellEditable: true, kpHead: { b: 'B' } }
        },
    }

    it('KP1 showKeys 後改變與欄位顯示無關之設定, 顯示之欄與欄序保留', async function() {
        let page = await open(cfgAbc)
        await page.evaluate(() => window.__g('g1').showKeys(['c', 'a']))
        await waitHeads(page, 'g1', ['c', 'a'])
        for (let [name, chg] of Object.entries(chgs)) {
            await page.evaluate(chg)
            await settle(page)
            assert.deepEqual(await gridHeads(page, 'g1'), ['c', 'a'], name)
        }
        await waitCells(page, 'g1', [['9', '7']])
        assertNoErrors(ctx)
    })

    it('KP2 keys 或 kpHeadHide 之內容改變時以新設定為準, 含就地改動', async function() {
        let cases = [
            ['kpHeadHide 換內容', () => {
                let g = window.__vm.gs[0]
                g.opt = { ...g.opt, kpHeadHide: { a: true } }
            }, ['b', 'c']],
            ['keys 換內容', () => {
                let g = window.__vm.gs[0]
                g.opt = { ...g.opt, keys: ['b', 'c', 'a'] }
            }, ['b', 'c', 'a']],
            ['就地增加 keys', () => {
                window.__vm.gs[0].opt.keys.push('d')
            }, ['a', 'b', 'c', 'd']],
        ]
        for (let [name, chg, exp] of cases) {
            let page = await open(cfgAbc)
            await page.evaluate(() => window.__g('g1').showKeys(['c', 'a']))
            await waitHeads(page, 'g1', ['c', 'a'])
            await page.evaluate(chg)
            await settle(page)
            assert.deepEqual(await gridHeads(page, 'g1'), exp, name)
            await ctx.close()
        }
        ctx = null
    })

    //R35: 同一更新週期內 showKeys 與 keys、kpHeadHide 之變更並存者, 後做者為準
    it('KP10 同一週期內先改 keys 或 kpHeadHide 再呼叫 showKeys 者, 其結果保留; 先呼叫 showKeys 再改者, 以新設定為準', async function() {
        let cases = [
            ['先改 keys 再 showKeys', () => {
                window.__vm.gs[0].opt.keys = ['b', 'c', 'a']
                window.__g('g1').showKeys(['a', 'b'])
            }, ['a', 'b']],
            ['先改 kpHeadHide 再 showKeys', () => {
                window.__vm.$set(window.__vm.gs[0].opt, 'kpHeadHide', { a: true })
                window.__g('g1').showKeys(['c', 'a'])
            }, ['c', 'a']],
            ['先 showKeys 再改 keys', () => {
                window.__g('g1').showKeys(['a', 'b'])
                window.__vm.gs[0].opt.keys = ['b', 'c', 'a']
            }, ['b', 'c', 'a']],
            ['先 showKeys 再改 kpHeadHide', () => {
                window.__g('g1').showKeys(['c', 'a'])
                window.__vm.$set(window.__vm.gs[0].opt, 'kpHeadHide', { a: true })
            }, ['b', 'c']],
        ]
        for (let [name, act, exp] of cases) {
            let page = await open(cfgAbc)
            await waitHeads(page, 'g1', ['a', 'b', 'c'])
            await page.evaluate(act)
            await settle(page)
            assert.deepEqual(await gridHeads(page, 'g1'), exp, name)
            //其後之無關變更不改變結果
            await page.evaluate(chgs['只換 opt.rows'])
            await settle(page)
            assert.deepEqual(await gridHeads(page, 'g1'), exp, `${name}, 其後只換 opt.rows`)
            await ctx.close()
        }
        ctx = null
    })

    it('KP11 整個 opt 換成新物件者, 於 $nextTick 後呼叫 showKeys 之結果保留; applyOrder 為 false 時欄序依新 keys', async function() {
        let cases = [
            ['依給予之順序', {}, ['d', 'a']],
            ['applyOrder 為 false', { applyOrder: false }, ['a', 'd']],
        ]
        for (let [name, o, exp] of cases) {
            let page = await open(cfgAbc)
            await waitHeads(page, 'g1', ['a', 'b', 'c'])
            await page.evaluate(async (o) => {
                let g = window.__vm.gs[0]
                g.opt = { ...g.opt, keys: ['a', 'b', 'c', 'd'] }
                await window.__vm.$nextTick()
                window.__g('g1').showKeys(['d', 'a'], o)
            }, o)
            await settle(page)
            assert.deepEqual(await gridHeads(page, 'g1'), exp, name)
            await ctx.close()
        }
        ctx = null
    })

    it('KP3 給予之 keys 陣列不被元件改動, 元件所持者為副本', async function() {
        let page = await open(cfgAbc)
        let r = await page.evaluate(() => {
            let keys = window.__vm.gs[0].opt.keys
            let g = window.__g('g1')
            g.showKeys(['c'])
            g.downloadData({ fileName: 'a.xlsx', funGetKeysHook: (ks) => ks.reverse() })
            return [g.keys === keys, keys.slice()]
        })
        assert.deepEqual(r, [false, ['a', 'b', 'c']])
    })

    //R36: 過濾器種類只有 num、text、time
    //提示只於 opt.debug 為 true 時輸出(R01), 採用之值不因 debug 而異
    it('KP4 過濾器種類為無效值者採預設, 仍有可輸入之過濾框; 只於 opt.debug 為 true 時提示', async function() {
        let cases = [
            ['defHeadFilterType 無效時為 num', () => [{ id: 'g1', opt: { keys: ['n', 't'], debug: true, defHeadFilterType: 'set', rows: [{ n: 1, t: 'x' }, { n: 2, t: 'y' }] } }], 0, '2', [['2', 'y']], '[w-aggrid-vue] invalid opt.defHeadFilterType: '],
            ['kpHeadFilterType 無效時採 defHeadFilterType', () => [{ id: 'g1', opt: { keys: ['n', 't'], debug: true, defHeadFilterType: 'text', kpHeadFilterType: { n: 'num', t: 'set' }, rows: [{ n: 1, t: 'x' }, { n: 2, t: 'y' }] } }], 1, 'y', [['2', 'y']], '[w-aggrid-vue] invalid opt.kpHeadFilterType[<key>]: '],
            ['未給 debug 而兩者皆無效', () => [{ id: 'g1', opt: { keys: ['n', 't'], defHeadFilterType: 'set', kpHeadFilterType: { n: 'set' }, rows: [{ n: 1, t: 'x' }, { n: 2, t: 'y' }] } }], 0, '2', [['2', 'y']], null],
            ['kpHeadFilterType 未指定時採 defHeadFilterType', () => [{ id: 'g1', opt: { keys: ['n', 't'], debug: true, defHeadFilterType: 'text', kpHeadFilterType: { n: 'num' }, rows: [{ n: 1, t: 'x' }, { n: 2, t: 'y' }] } }], 1, 'y', [['2', 'y']], null],
        ]
        for (let [name, cfg, n, text, exp, msg] of cases) {
            let page = await open(cfg)
            await typeIntoFloatingFilter(page, '#g1', n, text)
            await waitCells(page, 'g1', exp)
            let hits = ctx.logs.filter((l) => l.text.includes('FilterType'))
            if (msg) {
                assert.ok(hits.length === 1 && hits[0].text.startsWith(msg), `${name}: ${JSON.stringify(hits)}`)
            }
            else {
                assert.deepEqual(hits, [], name)
            }
            await ctx.close()
        }
        ctx = null
    })

    //R36: 欄寬為 0 以上之有限數值或數字字串
    it('KP5 欄寬、最小與最大欄寬: 數字字串有效, 負值、Infinity、NaN 採預設', async function() {
        let page = await open(() => {
            let g = (id, o) => ({ id, opt: { keys: ['a', 'b'], defHeadFilterType: 'text', rows: [{ a: 1, b: 2 }], ...o } })
            return [
                g('def', {}),
                g('w1', { kpHeadWidth: { a: '150', b: 170 } }),
                g('w2', { kpHeadWidth: { a: -5, b: Infinity } }),
                g('w3', { kpHeadWidth: { a: NaN, b: 'x' } }),
                g('min1', { defHeadMinWidth: '320' }),
                g('min2', { defHeadMinWidth: -1 }),
                g('min3', { defHeadMinWidth: Infinity }),
                g('max1', { defHeadMaxWidth: '90' }),
                g('max2', { defHeadMaxWidth: -1 }),
                g('max3', { defHeadMaxWidth: NaN }),
            ]
        })
        let ws = await page.evaluate(() => {
            let r = {}
            window.__vm.gs.forEach((g) => {
                r[g.id] = window.__g(g.id).getApi().getColumns().map((c) => c.getActualWidth())
            })
            return r
        })
        let d = ws.def
        assert.deepEqual(ws, { def: d, w1: [150, 170], w2: d, w3: d, min1: [320, 320], min2: d, min3: d, max1: [90, 90], max2: d, max3: d })
        assert.ok(d[0] > 90 && d[0] < 320, JSON.stringify(d))
        assertNoErrors(ctx)
    })

    //R36: 欄合併數為 1 以上之整數(含整數字串)
    it('KP6 kpColSpan 回傳 1 以上整數者合併該數之欄, 其餘視為 1', async function() {
        let page = await open(() => [{
            id: 'g1',
            opt: {
                keys: ['a', 'b', 'c'],
                defHeadFilterType: 'text',
                kpHeadWidth: { a: 100, b: 100, c: 100 },
                kpColSpan: { a: (v, k, row) => row.s },
                rows: [1, 2, 3, '2', 2.5, '2.5', 0, -1, NaN, Infinity, null, undefined, true, {}].map((s) => ({ a: 'x', b: 'y', c: 'z', s })),
            },
        }])
        let ws = await page.evaluate(() => Array.from(document.querySelectorAll('#g1 .ag-center-cols-container .ag-row'))
            .sort((a, b) => a.getAttribute('row-index') - b.getAttribute('row-index'))
            .map((r) => parseInt(r.querySelector('.ag-cell').style.width)))
        assert.deepEqual(ws.slice(0, 9), [100, 200, 300, 200, 100, 100, 100, 100, 100])
        assert.ok(ws.slice(9).every((w) => w === 100), JSON.stringify(ws))
        assertNoErrors(ctx)
    })

    it('KP7 編輯完成後逐幀記錄該列文字, 沒有任何一幀為空白', async function() {
        let cases = {
            '無 slot': () => [{ id: 'g1', opt: { keys: ['t', 'f'], defHeadFilterType: 'text', defCellEditable: true, rows: [{ t: 'a', f: 'x' }, { t: 'b', f: 'y' }] } }],
            '有列樣式': () => [{ id: 'g1', opt: { keys: ['t', 'f'], defHeadFilterType: 'text', defCellEditable: true, kpRowStyle: { t: (v) => ({ background: v === 'new' ? 'rgb(255, 0, 0)' : 'rgb(0, 255, 0)' }) }, rows: [{ t: 'a', f: 'x' }, { t: 'b', f: 'y' }] } }],
            '有儲存格 slot': () => [{ id: 'g1', opt: { keys: ['t', 'f'], defHeadFilterType: 'text', defCellEditable: true, rows: [{ t: 'a', f: 'x' }, { t: 'b', f: 'y' }] }, slots: { 'cell-render': (p) => `${p.value}` } }],
        }
        for (let [name, cfg] of Object.entries(cases)) {
            let page = await open(cfg)
            await page.evaluate(() => {
                window.__log = []
                let last = null
                let f = () => {
                    let rows = Array.from(document.querySelectorAll('#g1 .ag-center-cols-container .ag-row'))
                        .sort((a, b) => a.getAttribute('row-index') - b.getAttribute('row-index'))
                        .map((r) => Array.from(r.querySelectorAll('.ag-cell')).map((c) => (c.querySelector('input') ? '[input]' : c.innerText)).join('/'))
                        .join(' ')
                    if (rows !== last) {
                        window.__log.push(rows)
                        last = rows
                    }
                    requestAnimationFrame(f)
                }
                f()
            })
            await cellAt(page, 'g1', 0, 0).dblclick()
            await waitEditor(page, 'g1')
            await page.keyboard.press('Control+A')
            await page.keyboard.type('new')
            await page.keyboard.press('Enter')
            await waitCells(page, 'g1', [['new', 'x'], ['b', 'y']])
            await page.waitForTimeout(500)
            assert.deepEqual(await page.evaluate(() => window.__log), ['a/x b/y', '[input]/x b/y', 'new/x b/y'], name)
            await ctx.close()
        }
        ctx = null
    })

    it('KP8 已排定之欄寬調整於元件銷毀後不執行', async function() {
        let page = await open(() => [{ id: 'g1', opt: { keys: ['a'], defHeadFilterType: 'text', autoFitColumn: true, rows: [{ a: 1 }] } }])
        let count = (destroy) => page.evaluate(async (destroy) => {
            let g = window.__g('g1')
            let n = 0
            let getApi = g.getApi
            g.getApi = function() {
                n += 1
                return getApi.call(g)
            }
            g.fitColumns()
            if (destroy) {
                window.__vm.gs = []
                await window.__vm.$nextTick()
                n = 0
            }
            await new Promise((resolve) => setTimeout(resolve, 800))
            g.getApi = getApi
            return n
        }, destroy)
        assert.ok(await count(false) > 0, '未銷毀時會執行')
        assert.equal(await count(true), 0)
        assertNoErrors(ctx)
    })

    //R36 規則 4: 排序方法 'auto' 之次序為空值、數值與數字字串(依數值)、其餘字串(先比長度); 遞減為其反序
    it('KP9 點擊表頭排序: 排序方法為 auto 之欄, 空值在前, 數字與數字字串依數值, 其餘字串在後', async function() {
        let page = await open(() => {
            let vs = ['b', '10', null, 'ab', 9, '2', 'a']
            return [{ id: 'g1', opt: { keys: ['a', 'b'], defHeadFilterType: 'text', kpHeadSortMethod: { a: 'auto' }, rows: vs.map((v, i) => ({ a: v, b: `r${i}` })) } }]
        })
        let colA = async () => (await gridCells(page, 'g1')).map((r) => r[0])
        let head = page.locator('#g1 .ag-header-cell .ag-header-cell-label').first()
        await waitCells(page, 'g1', [['b', 'r0'], ['10', 'r1'], ['', 'r2'], ['ab', 'r3'], ['9', 'r4'], ['2', 'r5'], ['a', 'r6']])
        await head.click()
        await pollUntil('遞增', async () => (await colA())[0] === '').catch(() => null)
        assert.deepEqual(await colA(), ['', '2', '9', '10', 'a', 'b', 'ab'])
        await head.click()
        await pollUntil('遞減', async () => (await colA())[0] === 'ab').catch(() => null)
        assert.deepEqual(await colA(), ['ab', 'b', 'a', '10', '9', '2', ''])
        assertNoErrors(ctx)
    })

})
