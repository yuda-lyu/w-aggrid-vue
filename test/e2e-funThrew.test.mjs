//使用端函數拋錯或回傳不合約定之處置(規則帳本 R37): kpCellFormat 拋錯者該格顯示原值, kpRowStyle 拋錯者該列不套樣式, genRowsPinnTop、genRowsPinnBottom 拋錯或回傳非陣列者視為沒有該側之列;
//表格其餘照常顯示, 各以 console error 提示一次並寫明選項名, 換 opt 後重新計次; 拋出之錯誤本身只經 logDetail、funLog 交出(R28)
//使用者路徑: ①開宿主頁 mount.html ②看儲存格文字、列樣式與置頂置底列 ③宿主換 opt, 或真滑鼠雙擊儲存格編輯
//受測之元件由 before 自現行 src 打包(test/tools/srcDist.mjs), 不依賴 dist/ 已重建
import assert from 'assert/strict'
import { useTmpDir } from './tools/e2e-setup.mjs'
import { buildSrcDist, BUILD_TIMEOUT } from './tools/srcDist.mjs'
import { pollUntil } from './tools/e2eLib.mjs'
import { openMount, gridCells, waitCells, editCell, frames } from './tools/mountLib.mjs'

let tmp = useTmpDir('e2e-funThrew')

//GEN, 置頂與置底列之產生函數
let GEN = { top: 'genRowsPinnTop', bottom: 'genRowsPinnBottom' }

//各選項之提示
let MSG = {
    kpCellFormat: '[w-aggrid-vue] opt.kpCellFormat function threw, the raw value is shown',
    kpRowStyle: '[w-aggrid-vue] opt.kpRowStyle function threw, no style is applied to the row',
    pinnThrew: (kind) => `[w-aggrid-vue] opt.${GEN[kind]} function threw, no pinned ${kind} row is shown`,
    pinnReturn: (kind) => `[w-aggrid-vue] opt.${GEN[kind]} must return an array, no pinned ${kind} row is shown`,
}

describe('e2e-funThrew:使用端函數拋錯時表格照常顯示(R37)', function() {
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
        ctx = await openMount(cfg, { fpDist })
        return ctx.page
    }

    //errors, 目前為止 console error 之文字
    let errors = () => ctx.logs.filter((l) => l.type === 'error').map((l) => l.text)

    //pinned, 置頂與置底列第一欄之文字
    let pinned = (page) => page.evaluate(() => {
        let f = (s) => Array.from(document.querySelectorAll(`#g1 ${s} .ag-row`)).map((r) => r.querySelector('.ag-cell').innerText)
        return { top: f('.ag-floating-top-container'), bottom: f('.ag-floating-bottom-container') }
    })

    //waitPinned, 等置頂與置底列為預期
    let waitPinned = async (page, exp) => {
        let now = null
        await pollUntil('置頂與置底列', async () => {
            now = await pinned(page)
            return JSON.stringify(now) === JSON.stringify(exp)
        }, { timeout: 10000, interval: 50 }).catch(() => null)
        assert.deepEqual(now, exp)
    }

    //styles, 各列(依畫面列序)之行內文字色與底色
    let styles = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#g1 .ag-center-cols-container .ag-row'))
        .sort((a, b) => a.getAttribute('row-index') - b.getAttribute('row-index'))
        .map((r) => [r.style.color, r.style.backgroundColor]))

    it('FT1 kpCellFormat 對某些列拋錯: 該格顯示原值, 其餘格照格式化, console error 一次; 編輯後依新值顯示', async function() {
        let page = await open(() => [{
            id: 'g1',
            opt: {
                keys: ['a', 'b'],
                defHeadFilterType: 'text',
                defCellEditable: true,
                kpCellFormat: {
                    a: (v) => {
                        if (`${v}`.startsWith('n')) {
                            throw new Error('secret-fmt')
                        }
                        return `[${v}]`
                    },
                },
                rows: [{ a: 'p1', b: 'x' }, { a: 'n2', b: 'y' }, { a: 'n3', b: 'z' }],
            },
        }])
        await waitCells(page, 'g1', [['[p1]', 'x'], ['n2', 'y'], ['n3', 'z']])
        await editCell(page, 'g1', 1, 0, 'p2')
        await waitCells(page, 'g1', [['[p1]', 'x'], ['[p2]', 'y'], ['n3', 'z']])
        assert.deepEqual(errors(), [`${MSG.kpCellFormat} {colKey: a, errType: Error}`])
        assert.deepEqual(ctx.pageErrors, [])
        assert.ok(!JSON.stringify(ctx.logs).includes('secret-fmt'), JSON.stringify(ctx.logs))
    })

    it('FT2 kpCellFormat 拋錯且有儲存格 slot: slot 收到原值, 表格照常', async function() {
        let page = await open(() => [{
            id: 'g1',
            slots: { 'cell-render': (p) => `${p.key}=${p.value}` },
            opt: {
                keys: ['a', 'b'],
                defHeadFilterType: 'text',
                kpCellFormat: {
                    a: () => {
                        throw new Error('secret-fmt')
                    },
                },
                rows: [{ a: 'p1', b: 'x' }, { a: 'p2', b: 'y' }],
            },
        }])
        await waitCells(page, 'g1', [['a=p1', 'b=x'], ['a=p2', 'b=y']])
        assert.deepEqual(errors(), [`${MSG.kpCellFormat} {colKey: a, errType: Error}`])
        assert.deepEqual(ctx.pageErrors, [])
    })

    it('FT3 kpRowStyle 對某列拋錯: 該列不套任何樣式, 其餘各列照常套用', async function() {
        let page = await open(() => [{
            id: 'g1',
            opt: {
                keys: ['a', 'b'],
                defHeadFilterType: 'text',
                kpRowStyle: {
                    b: () => ({ color: 'rgb(1, 2, 3)' }),
                    a: (v) => {
                        if (v === 'n') {
                            throw new Error('secret-style')
                        }
                        return { backgroundColor: 'rgb(9, 9, 9)' }
                    },
                },
                rows: [{ a: 'p1', b: 'x' }, { a: 'n', b: 'y' }, { a: 'p3', b: 'z' }],
            },
        }])
        await waitCells(page, 'g1', [['p1', 'x'], ['n', 'y'], ['p3', 'z']])
        assert.deepEqual(await styles(page), [['rgb(1, 2, 3)', 'rgb(9, 9, 9)'], ['', ''], ['rgb(1, 2, 3)', 'rgb(9, 9, 9)']])
        assert.deepEqual(errors(), [`${MSG.kpRowStyle} {colKey: a, errType: Error}`])
        assert.deepEqual(ctx.pageErrors, [])
    })

    //置頂與置底各一案, 另一側為正常之函數
    for (let [kind, other] of [['top', 'bottom'], ['bottom', 'top']]) {
        let id = { top: 'FT4', bottom: 'FT7' }[kind]
        it(`${id} ${GEN[kind]} 拋錯或回傳非陣列: 沒有該側之列, 主表與另一側照常; 換為正常之函數後即有該側之列`, async function() {
            let cases = [
                ['拋錯', () => {
                    throw new Error('secret-pinn')
                }, `${MSG.pinnThrew(kind)} {errType: Error}`],
                ['回傳物件', () => ({ a: 'secret-pinn' }), `${MSG.pinnReturn(kind)} {valueShape: (keys: a)}`],
                ['回傳字串', () => 'secret-pinn', `${MSG.pinnReturn(kind)} {valueShape: (string)}`],
                ['沒有回傳值', () => {}, `${MSG.pinnReturn(kind)} {valueShape: (undefined)}`],
                ['async 函數且其後失敗', () => Promise.reject(new Error('secret-pinn')), `${MSG.pinnReturn(kind)} {valueShape: (promise)}`],
            ]
            for (let [name, f, msg] of cases) {
                let cfg = `() => [{
                    id: 'g1',
                    opt: {
                        keys: ['a', 'b'],
                        defHeadFilterType: 'text',
                        ${GEN[kind]}: ${f.toString()},
                        ${GEN[other]}: (rows) => [{ a: 'Q' + rows.length }],
                        rows: [{ a: 'p1', b: 'x' }, { a: 'p2', b: 'y' }],
                    },
                }]`
                let page = await open({ toString: () => cfg })
                await waitCells(page, 'g1', [['p1', 'x'], ['p2', 'y']])
                await waitPinned(page, { top: [], bottom: [], [other]: ['Q2'] })
                await frames(page)
                assert.deepEqual(errors(), [msg], name)
                assert.deepEqual(ctx.pageErrors, [], name)
                assert.ok(!JSON.stringify(ctx.logs).includes('secret-pinn'), name)

                await page.evaluate((k) => {
                    let g = window.__vm.gs[0]
                    g.opt = { ...g.opt, [k]: (rows) => [{ a: 'P' + rows.length }] }
                }, GEN[kind])
                await waitPinned(page, { top: [], bottom: [], [kind]: ['P2'], [other]: ['Q2'] })
                assert.equal(errors().length, 1, name)
                await ctx.close()
            }
            ctx = null
        })
    }

    it('FT5 同一份 opt 之下捲動、重繪而反覆拋錯者只提示一次, 換 opt 後再提示一次', async function() {
        let page = await open(() => [{
            id: 'g1',
            opt: {
                keys: ['a'],
                height: 200,
                defHeadFilterType: 'text',
                kpCellFormat: {
                    a: () => {
                        window.__n = (window.__n || 0) + 1
                        throw new Error('secret-fmt')
                    },
                },
                rows: Array.from({ length: 200 }, (v, i) => ({ a: `r${i}` })),
            },
        }])
        let n0 = await page.evaluate(() => window.__n)
        assert.ok(n0 >= 2, `呼叫 ${n0} 次`)
        await page.locator('#g1 .ag-center-cols-container .ag-row').first().hover()
        await page.mouse.wheel(0, 3000)
        await pollUntil('捲動後再呼叫', async () => await page.evaluate(() => window.__n) > n0, { timeout: 10000, interval: 50 })
        assert.equal(errors().length, 1, JSON.stringify(errors()))
        await page.evaluate(() => {
            let g = window.__vm.gs[0]
            g.opt = { ...g.opt, rows: [{ a: 'new' }] }
        })
        await waitCells(page, 'g1', [['new']])
        assert.deepEqual(errors(), Array(2).fill(`${MSG.kpCellFormat} {colKey: a, errType: Error}`))
    })

    it('FT6 給 opt.funLog 者由其接收提示與錯誤本體, 不另印於 console', async function() {
        let page = await open(() => {
            window.__fl = []
            let bad = (name) => () => {
                throw new Error(name)
            }
            return [{
                id: 'g1',
                opt: {
                    keys: ['a'],
                    defHeadFilterType: 'text',
                    kpCellFormat: { a: bad('e-fmt') },
                    kpRowStyle: { a: bad('e-style') },
                    genRowsPinnTop: bad('e-top'),
                    genRowsPinnBottom: bad('e-bottom'),
                    funLog: (msg, safe, detail) => window.__fl.push([msg, JSON.stringify(safe), detail.message]),
                    rows: [{ a: 'p1' }],
                },
            }]
        })
        await waitCells(page, 'g1', [['p1']])
        await pollUntil('四則提示', async () => await page.evaluate(() => window.__fl.length) >= 4, { timeout: 10000, interval: 50 })
        let fl = await page.evaluate(() => window.__fl)
        assert.equal(fl.length, 4, JSON.stringify(fl))
        let exp = [
            [MSG.kpCellFormat, '{"colKey":"a","errType":"Error"}', 'e-fmt'],
            [MSG.kpRowStyle, '{"colKey":"a","errType":"Error"}', 'e-style'],
            [MSG.pinnThrew('top'), '{"errType":"Error"}', 'e-top'],
            [MSG.pinnThrew('bottom'), '{"errType":"Error"}', 'e-bottom'],
        ]
        for (let v of exp) {
            assert.deepEqual(fl.filter((u) => u[0] === v[0]), [v])
        }
        assert.deepEqual(errors(), [])
        assert.deepEqual(await gridCells(page, 'g1'), [['p1']])
    })

})
