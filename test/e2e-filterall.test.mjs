//filterall 之比對規則(規則帳本 R33): 逐欄比對 opt.keys 各欄之顯示文字, 任一欄含關鍵字即保留該列
//使用者路徑: ①開宿主頁 mount.html ②宿主改變 filterall(同使用端以輸入框綁定) ③看留下之列; 拖曳是否可用以 ag-grid 之 suppressRowDrag 判斷
//受測之元件由 before 自現行 src 打包(test/tools/srcDist.mjs), 不依賴 dist/ 已重建
import assert from 'assert/strict'
import { useTmpDir, assertNoErrors } from './tools/e2e-setup.mjs'
import { buildSrcDist, BUILD_TIMEOUT } from './tools/srcDist.mjs'
import { openMount, gridCells, waitCells, editCell, frames } from './tools/mountLib.mjs'

let tmp = useTmpDir('e2e-filterall')

describe('e2e-filterall:全表過濾逐欄比對顯示文字(R33)', function() {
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

    //setFilterall, 宿主改變 filterall; NaN 無法經 JSON 傳入頁面, 以字串 '@nan' 代
    let setFilterall = async (page, f, n = 0) => {
        await page.evaluate(({ f, n }) => {
            window.__vm.$set(window.__vm.gs[n], 'filterall', f === '@nan' ? NaN : f)
        }, { f, n })
        await frames(page)
    }

    //cfg, z 不在 keys 內; b 有格式化函數; h 為隱藏欄
    let cfg = () => [{
        id: 'g1',
        filterall: '',
        opt: {
            keys: ['a', 'b', 'h'],
            defHeadFilterType: 'text',
            kpCellFormat: { b: (v) => `F${v}` },
            kpHeadHide: { h: true },
            kpRowDrag: { a: true },
            defCellEditable: true,
            rows: [{ a: 'xy', b: 12, h: 'k1', z: 'hid' }, { a: 'xx', b: 34, h: 'k2', z: 'q' }],
        },
    }]
    let R1 = ['xy', 'F12']
    let R2 = ['xx', 'F34']

    it('FA1 逐欄比對: 兩欄相接才成立之字串不命中; 任一欄含關鍵字即保留; 區分大小寫', async function() {
        let page = await open(cfg)
        let cases = [['yF', []], ['y1', []], ['y', [R1]], ['x', [R1, R2]], ['XY', []], ['', [R1, R2]]]
        for (let [f, exp] of cases) {
            await setFilterall(page, f)
            await waitCells(page, 'g1', exp)
        }
        assertNoErrors(ctx)
    })

    it('FA2 比對格式化後之顯示文字; 隱藏欄參與比對; 不在 keys 內之欄位不參與', async function() {
        let page = await open(cfg)
        let cases = [['F1', [R1]], ['34', [R2]], ['k2', [R2]], ['hid', []]]
        for (let [f, exp] of cases) {
            await setFilterall(page, f)
            await waitCells(page, 'g1', exp)
        }
        assertNoErrors(ctx)
    })

    it('FA3 物件、布林欄依畫面之文字比對, 空值不命中 null 或 undefined 之字樣', async function() {
        let page = await open(() => [{ id: 'g1', filterall: '', opt: { keys: ['i', 'v'], defHeadFilterType: 'text', rows: [{ i: '1', v: { p: 'q' } }, { i: '2', v: null }, { i: '3', v: false }, { i: '4' }] } }])
        let cases = [['{"p":"q"}', ['1']], ['object', []], ['null', []], ['undefined', []], ['fal', ['3']]]
        for (let [f, exp] of cases) {
            await setFilterall(page, f)
            assert.deepEqual((await gridCells(page, 'g1')).map((r) => r[0]), exp, f)
        }
        assertNoErrors(ctx)
    })

    it('FA4 keys 之順序與列物件之鍵序皆不影響結果', async function() {
        let page = await open(() => {
            let rows = [{ a: 'pq', b: 'rs' }, { b: 'pq', a: 'rs' }, { b: 'xx', a: 'sp' }]
            return [
                { id: 'g1', filterall: '', opt: { keys: ['i', 'a', 'b'], defHeadFilterType: 'text', rows: rows.map((r, i) => ({ i: `${i}`, ...r })) } },
                { id: 'g2', filterall: '', opt: { keys: ['i', 'b', 'a'], defHeadFilterType: 'text', rows: rows.map((r, i) => ({ i: `${i}`, ...r })) } },
            ]
        })
        for (let [f, exp] of [['qr', []], ['sp', ['2']], ['pq', ['0', '1']], ['xxs', []]]) {
            for (let n of [0, 1]) {
                await setFilterall(page, f, n)
                assert.deepEqual((await gridCells(page, `g${n + 1}`)).map((r) => r[0]), exp, `${f} g${n + 1}`)
            }
        }
        assertNoErrors(ctx)
    })

    it('FA5 數字以其文字比對, 陣列為任一關鍵字命中即保留', async function() {
        let page = await open(cfg)
        for (let [f, exp] of [[12, [R1]], [34, [R2]], [0, []], [['y', '34'], [R1, R2]], [['zz', 34], [R2]], [['zz'], []]]) {
            await setFilterall(page, f)
            await waitCells(page, 'g1', exp)
            assert.equal(await page.evaluate(() => window.__g('g1').getApi().getGridOption('suppressRowDrag')), true, JSON.stringify(f))
        }
        assertNoErrors(ctx)
    })

    it('FA6 無效之關鍵字視同未給: 顯示全部列且列拖曳可用, filterChange 之 isFilter 為 false', async function() {
        let page = await open(cfg)
        await page.evaluate(() => {
            window.__f = []
            window.__vm.gs[0].opt = { ...window.__vm.gs[0].opt, filterChange: (m) => window.__f.push([m.from, m.isFilter]) }
        })
        for (let f of [null, undefined, '', '@nan', true, {}, [], [''], [null]]) {
            await setFilterall(page, 'y')
            await waitCells(page, 'g1', [R1])
            assert.equal(await page.evaluate(() => window.__g('g1').getApi().getGridOption('suppressRowDrag')), true)
            await setFilterall(page, f)
            await waitCells(page, 'g1', [R1, R2])
            assert.equal(await page.evaluate(() => window.__g('g1').getApi().getGridOption('suppressRowDrag')), false, JSON.stringify(f))
        }
        await page.waitForTimeout(300)
        let fs = await page.evaluate(() => window.__f)
        let bs = fs.filter((v) => v[0] === 'filterall').map((v) => v[1])
        assert.ok(bs.includes(true), JSON.stringify(fs))
        assert.equal(bs[bs.length - 1], false, JSON.stringify(fs))
    })

    it('FA7 過濾中編輯儲存格與宿主就地改值, 依新值重新過濾', async function() {
        let page = await open(cfg)
        await setFilterall(page, 'x')
        await waitCells(page, 'g1', [R1, R2])
        await editCell(page, 'g1', 0, 0, 'new')
        await waitCells(page, 'g1', [R2])
        await page.evaluate(() => {
            window.__vm.gs[0].opt.rows[0].a = 'x-again'
        })
        await waitCells(page, 'g1', [['x-again', 'F12'], R2])
        assertNoErrors(ctx)
    })

    it('FA8 宿主於 rowsChange 內重繪並每次給予新 opt 時不反覆重新載入列數據', async function() {
        let page = await open(cfg)
        await setFilterall(page, 'x')
        await waitCells(page, 'g1', [R1, R2])
        await page.evaluate(() => {
            window.__n = 0
            let g = window.__vm.gs[0]
            let renew = () => {
                window.__n += 1
                if (window.__n < 200) {
                    g.opt = { ...g.opt, keys: ['a', 'b', 'h'], kpCellFormat: { b: (v) => `F${v}` }, rowsChange: renew }
                }
            }
            g.opt = { ...g.opt, rowsChange: renew }
        })
        await page.evaluate(() => {
            window.__vm.gs[0].opt.rows = [{ a: 'x1', b: 1, h: '' }, { a: 'x2', b: 2, h: '' }]
        })
        await waitCells(page, 'g1', [['x1', 'F1'], ['x2', 'F2']])
        await page.waitForTimeout(500)
        let n = await page.evaluate(() => window.__n)
        assert.ok(n >= 1 && n <= 5, `rowsChange 觸發 ${n} 次`)
        assertNoErrors(ctx)
    })

    it('FA9 格式化函數對某列拋錯時該格以原值比對, 同一次過濾只提示一次', async function() {
        let page = await open(() => [{
            id: 'g1',
            filterall: '',
            opt: {
                keys: ['a'],
                defHeadFilterType: 'text',
                rows: [{ a: 'p1' }, { a: 'p2' }, { a: 'q3' }],
                kpCellFormat: {
                    a: (v) => {
                        if (window.__bad) {
                            throw new Error('fmt')
                        }
                        return v
                    },
                },
            },
        }])
        await page.evaluate(() => {
            window.__bad = true
        })
        let n0 = ctx.logs.length
        await page.evaluate(() => {
            window.__vm.$set(window.__vm.gs[0], 'filterall', 'p')
            //只讓過濾當下拋錯, 畫面仍可顯示
            window.__vm.$nextTick(() => {
                window.__bad = false
            })
        })
        await page.waitForTimeout(300)
        assert.equal(await page.evaluate(() => window.__g('g1').getApi().getDisplayedRowCount()), 2)
        let hits = ctx.logs.slice(n0).filter((l) => l.text.includes('filterall: kpCellFormat threw'))
        assert.equal(hits.length, 1, JSON.stringify(ctx.logs.slice(n0)))
    })

    it('FA10 格式化函數於過濾時收到之引數為 value、key、row, params 為 null', async function() {
        let page = await open(() => [{
            id: 'g1',
            filterall: '',
            opt: {
                keys: ['a', 'b'],
                defHeadFilterType: 'text',
                rows: [{ a: 'p', b: '1' }, { a: 'q', b: '2' }],
                kpCellFormat: {
                    a: (v, key, row, params) => {
                        window.__ps = (window.__ps || []).concat(params === null)
                        return `${key}=${v}+${row.b}`
                    },
                },
            },
        }])
        assert.equal(await page.evaluate(() => window.__ps.includes(true)), false) //顯示時 params 為 ag-grid 之引數物件
        await setFilterall(page, 'a=q+2')
        await waitCells(page, 'g1', [['a=q+2', '2']])
        assert.equal(await page.evaluate(() => window.__ps.includes(true)), true)
        assertNoErrors(ctx)
    })

    it('FA12 讀取某欄之值即拋錯者該欄視為空文字: 其餘欄照常比對, 表格照常顯示, 只說明一次且不含錯誤原文', async function() {
        //首列與未凍結之列之自有取值函數於建立表格時即由 ag-grid、Vue 讀取(與過濾無關), 故拋錯者置於第 2 列起, 自有取值函數者將列凍結
        let cfgs = {
            '取值函數在原型上': () => {
                class Row {
                    constructor(a) {
                        this.a = a
                    }

                    get x() {
                        throw new Error('secret-read')
                    }
                }
                return [{ id: 'g1', raw: true, filterall: 'k', opt: { keys: ['x', 'a'], kpHeadHide: { x: true }, defHeadFilterType: 'text', rows: [{ x: 'v', a: 'k1' }, new Row('q'), new Row('k2')] } }]
            },
            '取值函數為自有, 列已凍結': () => {
                let mk = (a) => Object.freeze(Object.defineProperty({ a }, 'x', {
                    enumerable: true,
                    get: () => {
                        throw new Error('secret-read')
                    }
                }))
                return [{ id: 'g1', raw: true, filterall: 'k', opt: { keys: ['x', 'a'], kpHeadHide: { x: true }, defHeadFilterType: 'text', rows: [{ x: 'v', a: 'k1' }, mk('q'), mk('k2')] } }]
            },
        }
        for (let [name, cfg] of Object.entries(cfgs)) {
            let page = await open(cfg)
            await waitCells(page, 'g1', [['k1'], ['k2']])
            let hits = ctx.logs.filter((l) => l.text.includes('filterall'))
            assert.deepEqual(hits.map((l) => l.text), ['[w-aggrid-vue] filterall: reading the value threw, the cell is treated as empty {colKey: x, errType: Error}'], name)
            assert.ok(!JSON.stringify(ctx.logs).includes('secret-read'), name)
            assert.deepEqual(ctx.pageErrors, [], name)
            await setFilterall(page, 'q')
            await waitCells(page, 'g1', [['q']])
            await ctx.close()
        }
        ctx = null
    })

    it('FA11 過濾中宿主就地改值而留下之列不變時, 畫面依新值更新', async function() {
        let page = await open(cfg)
        await setFilterall(page, 'x')
        await waitCells(page, 'g1', [R1, R2])
        await page.evaluate(() => {
            window.__vm.gs[0].opt.rows[1].b = 56
        })
        await waitCells(page, 'g1', [R1, ['xx', 'F56']])
        await page.evaluate(() => {
            window.__vm.gs[0].opt.rows[0].a = 'xyz'
        })
        await waitCells(page, 'g1', [['xyz', 'F12'], ['xx', 'F56']])
        assertNoErrors(ctx)
    })

})
