//opt.rowsChange 第 2 引數之 from(規則帳本 R38): 為引發該次觸發之動作, 依動作而非時間判斷; 觸發次數不因此改變
//  使用端換入或改動數據、filterall 改變為 load; 編輯儲存格 edit; 貼上 paste; 上傳 upload; 列拖曳寫回 rowDrag; 切換欄位顯示不觸發
//使用者路徑: ①開宿主頁 mount.html ②宿主換 opt、換 opt.rows、就地改動、改 filterall(宿主端之資料變更, 由宿主 vm 執行), 或真滑鼠鍵盤編輯、貼上、上傳、拖曳列 ③比對 rowsChange 各次收到之 from 與列內容
//受測之元件由 before 自現行 src 打包(test/tools/srcDist.mjs), 不依賴 dist/ 已重建
import assert from 'assert/strict'
import { useTmpDir, writeXlsx, assertNoErrors } from './tools/e2e-setup.mjs'
import { waitUntilExist, pollUntil } from './tools/e2eLib.mjs'
import { buildSrcDist, BUILD_TIMEOUT } from './tools/srcDist.mjs'
import { openMount, waitCells, cellAt, editCell, clickCell, waitEditor, setClipboard, frames } from './tools/mountLib.mjs'
import { dragRow } from './tools/dragLib.mjs'

let tmp = useTmpDir('e2e-rowsFrom')

//CFG, 表格 g1: window.__mk(tag, ex)產生 opt, 各列 a 欄以 tag 起首; window.__seq 記錄 rowsChange 各次之[from, 各列 a 欄]
let CFG = () => {
    window.__seq = []
    window.__mk = (tag, ex = {}) => ({
        keys: ['a', 'b'],
        defHeadFilterType: 'text',
        defCellEditable: true,
        kpRowDrag: { b: true },
        rows: [{ a: `${tag}1`, b: 'x' }, { a: `${tag}2`, b: 'y' }, { a: `${tag}3`, b: 'z' }],
        rowsChange: function(rows, info) {
            window.__seq.push([arguments.length, JSON.stringify(info), rows.map((r) => r.a).join(',')])
        },
        ...ex,
    })
    return [{ id: 'g1', opt: window.__mk('p'), filterall: '' }]
}

describe('e2e-rowsFrom:rowsChange 之列變更來源(R38)', function() {
    let ctx = null
    let page = null
    let fpDist = null

    before(async function() {
        this.timeout(BUILD_TIMEOUT)
        tmp.make()
        fpDist = await buildSrcDist(tmp.file('dist'))
    })

    after(function() {
        tmp.clean()
    })

    beforeEach(async function() {
        ctx = await openMount(CFG, { fpDist })
        page = ctx.page
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
        }
        ctx = null
    })

    //expectSeq, 自上次呼叫後 rowsChange 各次之[from, 各列 a 欄]恰為 exp: 等到達次數後再經數個繪製週期, 確認沒有多觸發
    let expectSeq = async (exp, title) => {
        await pollUntil('rowsChange 觸發次數', async () => await page.evaluate(() => window.__seq.length) >= exp.length, { timeout: 10000, interval: 30 }).catch(() => null)
        await frames(page, 5)
        await page.waitForTimeout(150)
        let seq = await page.evaluate(() => {
            let s = window.__seq
            window.__seq = []
            return s
        })
        assert.deepEqual(seq, exp.map(([from, as]) => [2, JSON.stringify({ from }), as]), title)
    }

    //swap, 宿主換整個 opt
    let swap = (tag) => page.evaluate((tag) => {
        window.__vm.gs[0].opt = window.__mk(tag)
    }, tag)
    //setFilterall, 宿主改 filterall
    let setFilterall = (s) => page.evaluate((s) => {
        window.__vm.gs[0].filterall = s
    }, s)
    //paste, 真鍵盤於第 ri 列 a 欄貼上
    let paste = async (ri, text) => {
        await clickCell(page, 'g1', ri, 0)
        await setClipboard(page, text)
        await page.keyboard.press('Control+V')
    }

    it('RC1 初始載入不觸發; 宿主換整個 opt、只換 opt.rows 各觸發一次, 皆為 load', async function() {
        await expectSeq([], '初始載入')
        await swap('q')
        await expectSeq([['load', 'q1,q2,q3']], '換 opt')
        await page.evaluate(() => {
            window.__vm.gs[0].opt.rows = [{ a: 'n1', b: '' }]
        })
        await expectSeq([['load', 'n1']], '換 opt.rows')
        assertNoErrors(ctx)
    })

    it('RC2 連續換入兩次: 分屬兩次更新者各觸發一次 load, 同一次更新內者只觸發一次', async function() {
        await page.evaluate(async () => {
            window.__vm.gs[0].opt = window.__mk('r')
            await window.__vm.$nextTick()
            window.__vm.gs[0].opt = window.__mk('s')
        })
        await expectSeq([['load', 's1,s2,s3'], ['load', 's1,s2,s3']], '兩次更新')
        await page.evaluate(() => {
            window.__vm.gs[0].opt = window.__mk('t')
            window.__vm.gs[0].opt = window.__mk('u')
        })
        await expectSeq([['load', 'u1,u2,u3']], '同一次更新')
        assertNoErrors(ctx)
    })

    it('RC3 編輯儲存格觸發一次 edit; 換入後立即編輯者依序為 load、edit', async function() {
        await editCell(page, 'g1', 0, 0, 'e1')
        await expectSeq([['edit', 'e1,p2,p3']], '編輯')
        await swap('q')
        await waitCells(page, 'g1', [['q1', 'x'], ['q2', 'y'], ['q3', 'z']])
        await editCell(page, 'g1', 1, 0, 'e2')
        await expectSeq([['load', 'q1,q2,q3'], ['edit', 'q1,e2,q3']], '換入後立即編輯')
        assertNoErrors(ctx)
    })

    it('RC4 編輯後按 Enter 隨即換入: edit 之後為 load', async function() {
        await cellAt(page, 'g1', 0, 0).dblclick()
        await waitEditor(page, 'g1')
        await page.evaluate(() => {
            //於同一次按鍵事件內換入, 使編輯完成之通報尚未送達
            let fn = (e) => {
                if (e.key === 'Enter') {
                    document.removeEventListener('keydown', fn)
                    window.__vm.gs[0].opt = window.__mk('q')
                }
            }
            document.addEventListener('keydown', fn)
        })
        await page.keyboard.press('Control+A')
        await page.keyboard.type('e1')
        await page.keyboard.press('Enter')
        await waitCells(page, 'g1', [['q1', 'x'], ['q2', 'y'], ['q3', 'z']])
        let seq = await page.evaluate(() => window.__seq.map((v) => JSON.parse(v[1]).from))
        assert.deepEqual(seq, ['edit', 'load'])
        assertNoErrors(ctx)
    })

    //編輯途中換入: 表格結束編輯時仍把輸入寫入已換掉之列並通報, 表內數據未因此改變, 故兩次皆為 load
    for (let [mode, title] of [['opt', '換整個 opt'], ['rows', '換 opt.rows']]) {
        it(`RC5 編輯途中${title}: 各次皆為 load, 表格顯示新數據`, async function() {
            await cellAt(page, 'g1', 0, 0).dblclick()
            await waitEditor(page, 'g1')
            await page.keyboard.press('Control+A')
            await page.keyboard.type('typing')
            await page.evaluate((mode) => {
                let o = window.__mk('q')
                if (mode === 'opt') {
                    window.__vm.gs[0].opt = o
                }
                else {
                    window.__vm.gs[0].opt.rows = o.rows
                }
            }, mode)
            await waitCells(page, 'g1', [['q1', 'x'], ['q2', 'y'], ['q3', 'z']])
            await expectSeq([['load', 'q1,q2,q3'], ['load', 'q1,q2,q3']], title)
            assertNoErrors(ctx)
        })
    }

    it('RC6 編輯途中換入新陣列而各列仍為同一物件: 輸入寫入表內之列, 故為 load 後 edit', async function() {
        await cellAt(page, 'g1', 0, 0).dblclick()
        await waitEditor(page, 'g1')
        await page.keyboard.press('Control+A')
        await page.keyboard.type('typing')
        await page.evaluate(() => {
            let g = window.__vm.gs[0]
            g.opt.rows = g.opt.rows.slice()
        })
        await waitUntilExist(page, '兩次觸發', () => window.__seq.length >= 2, { timeout: 10000 })
        let seq = await page.evaluate(() => window.__seq.map((v) => JSON.parse(v[1]).from))
        assert.deepEqual(seq, ['load', 'edit'])
        assertNoErrors(ctx)
    })

    it('RC7 切換欄位顯示不觸發: showKeys、換 opt.kpHeadHide、換 opt.keys', async function() {
        await page.evaluate(() => window.__g('g1').showKeys(['a']))
        await expectSeq([], 'showKeys')
        await page.evaluate(() => {
            window.__vm.$set(window.__vm.gs[0].opt, 'kpHeadHide', { b: true })
        })
        await expectSeq([], 'kpHeadHide')
        await page.evaluate(() => {
            window.__vm.gs[0].opt.keys = ['b', 'a']
        })
        await expectSeq([], 'keys')
        assertNoErrors(ctx)
    })

    it('RC8 filterall 改變而使顯示之列改變者為 load; 其間之編輯與貼上, 各次皆為 edit、paste', async function() {
        await setFilterall('p')
        await expectSeq([['load', 'p1,p2,p3']], 'filterall 改變')
        await editCell(page, 'g1', 0, 0, 'p9')
        await expectSeq([['edit', 'p9,p2,p3'], ['edit', 'p9,p2,p3']], 'filterall 生效中編輯')
        await paste(0, 'p8\np7')
        await expectSeq([['paste', 'p8,p7,p3'], ['paste', 'p8,p7,p3']], 'filterall 生效中貼上')
        await setFilterall('')
        await expectSeq([['load', 'p8,p7,p3']], '清除 filterall')
        assertNoErrors(ctx)
    })

    it('RC9 filterall 生效中編輯後, 宿主就地改動某列之值: 編輯為 edit, 就地改動為 load', async function() {
        await setFilterall('p')
        await expectSeq([['load', 'p1,p2,p3']], 'filterall 改變')
        await editCell(page, 'g1', 0, 0, 'p9')
        await expectSeq([['edit', 'p9,p2,p3'], ['edit', 'p9,p2,p3']], '編輯')
        await page.evaluate(() => {
            window.__vm.gs[0].opt.rows[1].a = 'p0'
        })
        await expectSeq([['load', 'p9,p0,p3']], '就地改動')
        assertNoErrors(ctx)
    })

    it('RC10 貼上: 鍵盤貼上與 pasteText 各觸發一次 paste; 沒有可寫入之儲存格者不觸發; 貼上後宿主換入為 load', async function() {
        await paste(0, 'v1\nv2')
        await expectSeq([['paste', 'v1,v2,p3']], '鍵盤貼上')
        await page.evaluate(() => window.__g('g1').pasteText('w3', 2, 'a'))
        await expectSeq([['paste', 'v1,v2,w3']], 'pasteText')
        await page.evaluate(() => window.__g('g1').pasteText('w3', 9, 'a'))
        await expectSeq([], '超出表格')
        await swap('q')
        await expectSeq([['load', 'q1,q2,q3']], '貼上後換入')
        assertNoErrors(ctx)
    })

    it('RC11 同一次更新內先貼上再換入: 貼上與換入各依其動作', async function() {
        await page.evaluate(() => {
            window.__g('g1').pasteText('v1', 0, 'a')
            window.__vm.gs[0].opt = window.__mk('q')
        })
        await expectSeq([['paste', 'q1,q2,q3'], ['load', 'q1,q2,q3']], '貼上後換入')
        assertNoErrors(ctx)
    })

    for (let uploadMode of ['replace', 'append']) {
        it(`RC12 上傳(${uploadMode})觸發一次 upload; 上傳完成後宿主換入為 load`, async function() {
            let fp = await writeXlsx(tmp.file('rc12.xlsx'), [['a', 'b'], ['u1', 1], ['u2', 2]])
            let [fc] = await Promise.all([page.waitForEvent('filechooser'), page.evaluate((uploadMode) => {
                window.__g('g1').uploadData({ uploadMode })
            }, uploadMode)])
            await fc.setFiles(fp)
            let as = uploadMode === 'replace' ? 'u1,u2' : 'p1,p2,p3,u1,u2'
            await expectSeq([['upload', as]], '上傳')
            await page.evaluate(() => {
                let o = window.__vm.gs[0].opt
                o.rows = [...o.rows, { a: 'n', b: '' }]
            })
            await expectSeq([['load', `${as},n`]], '換入')
            assertNoErrors(ctx)
        })
    }

    it('RC13 拖曳列寫回觸發一次 rowDrag; 於 rowDragChange 內再貼上者依序為 paste、rowDrag', async function() {
        await dragRow(page, '#g1', 0, 2)
        await expectSeq([['rowDrag', 'p2,p3,p1']], '拖曳')
        await page.evaluate(() => {
            let g = window.__vm.gs[0]
            g.opt = { ...g.opt, rowDragChange: () => window.__g('g1').pasteText('v', 0, 'a') }
        })
        await frames(page, 3)
        await page.evaluate(() => {
            window.__seq = []
        })
        await dragRow(page, '#g1', 0, 1)
        await waitUntilExist(page, '貼上與寫回皆已通報', () => window.__seq.length >= 2, { timeout: 10000 })
        await frames(page, 3)
        let froms = await page.evaluate(() => window.__seq.map((v) => JSON.parse(v[1]).from))
        assert.deepEqual(froms, ['paste', 'rowDrag'])
        assertNoErrors(ctx)
    })

    it('RC14 宿主經 getApi 更新表格數據為 load; 置頂列之編輯為 edit', async function() {
        await page.evaluate(() => {
            let rows = window.__vm.gs[0].opt.rows
            window.__g('g1').getApi().applyTransaction({ update: [rows[0]] })
        })
        await expectSeq([['load', 'p1,p2,p3']], 'applyTransaction')
        await page.evaluate(() => {
            let g = window.__vm.gs[0]
            g.opt = { ...g.opt, genRowsPinnTop: () => [{ a: 'T', b: '' }] }
        })
        let top = page.locator('#g1 .ag-floating-top .ag-cell').first()
        await top.waitFor({ timeout: 10000 })
        await page.evaluate(() => {
            window.__seq = []
        })
        await top.dblclick()
        await waitEditor(page, 'g1')
        await page.keyboard.press('Control+A')
        await page.keyboard.type('T2')
        await page.keyboard.press('Enter')
        await expectSeq([['edit', 'p1,p2,p3']], '置頂列')
        assertNoErrors(ctx)
    })

    it('RC15 只收一個引數之回呼照常; 只換回呼不觸發', async function() {
        await page.evaluate(() => {
            window.__one = []
            let g = window.__vm.gs[0]
            g.opt = { ...g.opt, rowsChange: (rows) => window.__one.push(rows.length) }
        })
        await frames(page, 5)
        assert.deepEqual(await page.evaluate(() => [window.__one, window.__seq]), [[], []], '只換回呼')
        await editCell(page, 'g1', 0, 0, 'e1')
        await pollUntil('觸發', async () => await page.evaluate(() => window.__one.length) >= 1, { timeout: 10000, interval: 30 })
        assert.deepEqual(await page.evaluate(() => window.__one), [3])
        assertNoErrors(ctx)
    })

})
