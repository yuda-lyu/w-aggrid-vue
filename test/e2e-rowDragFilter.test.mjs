//列拖曳排序(kpRowDrag)與 filterall、表頭過濾之互動,及寫回後元件內部 rows 與 opt.rows 之同步(規則帳本 R23 規則 5–7; 第 6 節原 #21、#22)
//每案之使用者路徑(6 步):
//  ①開宿主頁 test/pages/rowDragFilter.html(d1: 5 列, a 欄可拖曳排序、b 欄可編輯, filterall 由宿主之資料綁定)
//  ②[filterall 或表頭過濾之案]以宿主之資料綁定(filterall)或真鍵盤於表頭過濾輸入框輸入過濾內容
//  ③真滑鼠移到某列 a 欄之拖曳把手並按住 ④移動到目標列(必要時繼續移出表格) ⑤放開滑鼠
//  ⑥觀察: 把手之有無、畫面 a 欄之列序、宿主 opt.rows(列數、列序、原列物件)、回呼之次數與回呼內同步讀取之結果、ag-grid 載入數據之次數、console 與 pageerror
//拖曳途中改 filterall 或表頭過濾: 真滑鼠按住中無法另行輸入, 故由宿主以 vm 方法執行(模擬使用端於拖曳期間改動), 拖曳本身一律真滑鼠
//拖曳之終止路徑有二(放開時游標仍在表格內觸發 rowDragEnd; 放開前已移出表格只觸發 rowDragLeave), 元件對兩者共用同一寫回, 故兩路徑皆測;
//寫回守門之界線為終止回呼(End 或 Leave)觸發當下之 filterall, 不是滑鼠放開之時點(Leave 於游標移出表格之當下即觸發), RF7 釘住
//標準圖: 本套件未產製標準圖(規則帳本 7.4/9, 待使用者裁示), 本檔不新增; 視覺面以把手之有無與畫面儲存格文字之語意斷言代替
import assert from 'assert'
import { openPage, pageUrl, columnTexts, waitColumnTexts, assertNoErrors, hostRows, typeIntoFloatingFilter, useTmpDir } from './tools/e2e-setup.mjs'
import { waitGridIdle, waitUntilExist } from './tools/e2eLib.mjs'
import { dragRow } from './tools/dragLib.mjs'

let tmp = useTmpDir('e2e-rowDragFilter')

//宿主頁 d1 之原列(k 為隱藏欄, 偶數列 p、奇數列 q; note 不在 keys 內)
let R = [0, 1, 2, 3, 4].map((i) => ({ a: `a${i}`, b: `b${i}`, k: i % 2 === 0 ? 'p' : 'q', note: `n${i}` }))
let order = (inds) => inds.map((i) => R[i])
let A = (inds) => inds.map((i) => `a${i}`)
//列 0 拖到列 2 之位置後之列序
let MOVED = [1, 2, 0, 3, 4]

let recs = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__rd)))
let setFilterall = (page, s) => page.evaluate((v) => window.__vm.setFilterall(v), s)
//visibleHandles, 畫面上可見(未隱藏)之拖曳把手數
let visibleHandles = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#d1 .ag-row-drag')).filter((e) => !e.classList.contains('ag-hidden') && e.getClientRects().length > 0).length)
//sameObjs, 宿主 opt.rows 是否恰為頁面載入時那批原列物件依 inds 排列(物件身分)
let sameObjs = (page, inds) => page.evaluate((inds) => {
    let rows = window.__vm.opt.d1.rows
    return rows.length === inds.length && inds.every((j, i) => rows[i] === window.__origRows[j])
}, inds)
//sameSet, 宿主 opt.rows 是否恰為頁面載入時那批原列物件之某排列(物件身分, 不論列序; 各原列恰出現 1 次, 不複製、不遺失、不重複)
let sameSet = (page) => page.evaluate(() => {
    let rows = window.__vm.opt.d1.rows
    let orig = window.__origRows
    return rows.length === orig.length && orig.every((o) => rows.filter((r) => r === o).length === 1)
})
//waitShown, 偵測 ag-grid 顯示列數達預期
let waitShown = (page, n) => waitUntilExist(page, `d1 顯示 ${n} 列`, (n) => window.__vm.$refs.d1.getApi().getDisplayedRowCount() === n, { timeout: 10000, arg: n })

describe('e2e-rowDragFilter:列拖曳與 filterall、表頭過濾之互動及寫回後之同步', function() {
    let ctx = null

    before(function() {
        tmp.make()
    })

    after(function() {
        tmp.clean()
    })

    beforeEach(async function() {
        ctx = await openPage(pageUrl('rowDragFilter.html'), { minCells: 8, downloadsPath: tmp.dir })
        await waitGridIdle(ctx.page, { scope: '#d1' })
        await ctx.page.evaluate(() => window.__vm.attach())
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
        }
        ctx = null
    })

    //① filterall 不為空字串時關閉列拖曳(R23 規則 5): 把手隱藏、不可拖曳, 清空後恢復
    it('RF1_filterallDisablesDrag filterall 非空時拖曳把手全數隱藏且真滑鼠按住原把手處拖曳不觸發任何拖曳回呼、opt.rows 不變;清空 filterall 後把手恢復且可拖曳', async function() {
        let { page } = ctx
        //原列 0 把手之位置(filterall 前)
        let b0 = await page.locator('#d1 .ag-row-drag').first().boundingBox()
        assert.strictEqual(await visibleHandles(page), 5, 'filterall 為空時 5 列皆有可見把手')

        //filterall 取偶數列(p)3 列
        await setFilterall(page, 'p')
        await waitShown(page, 3)
        await waitGridIdle(page, { scope: '#d1' })
        await waitColumnTexts(page, '#d1', 'a', A([0, 2, 4]))
        assert.strictEqual(await visibleHandles(page), 0, 'filterall 非空時不應有可見把手')

        //act: 真滑鼠按住原把手處(畫面第 0 列 a 欄)往下拖
        let x = b0.x + b0.width / 2
        let y = b0.y + b0.height / 2
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x, y + 8, { steps: 4 })
        await page.mouse.move(x, y + 60, { steps: 12 })
        await page.mouse.up()
        await page.waitForTimeout(600)
        await waitGridIdle(page, { scope: '#d1' })
        let rd = await recs(page)
        assert.strictEqual(rd.enter.length + rd.end.length + rd.leave.length + rd.change.length, 0, '無任何拖曳回呼')
        assert.deepStrictEqual(await hostRows(page, 'd1'), R, '宿主之 opt.rows 不變(5 列全在)')
        assert.deepStrictEqual(await columnTexts(page, '#d1', 'a'), A([0, 2, 4]), '畫面列序不變')

        //清空 filterall: 把手恢復且可拖曳
        await setFilterall(page, '')
        await waitShown(page, 5)
        await waitGridIdle(page, { scope: '#d1' })
        assert.strictEqual(await visibleHandles(page), 5, '清空 filterall 後 5 列把手恢復')
        await dragRow(page, '#d1', 0, 2)
        await waitUntilExist(page, 'rowDragChange 已觸發', () => window.__rd.change.length >= 1, { timeout: 10000 })
        await waitGridIdle(page, { scope: '#d1' })
        await waitColumnTexts(page, '#d1', 'a', A(MOVED))
        assert.deepStrictEqual(await hostRows(page, 'd1'), order(MOVED), '清空後拖曳寫回依新序')
        assertNoErrors(ctx)
    })

    //① 寫回守門: 拖曳開始後、放開前 filterall 變為非空, 放開時(End 與 Leave 兩路徑)不寫回 opt.rows、不觸發 rowDragChange
    for (let [id, outside, kind] of [['RF2_guardEnd', false, 'end'], ['RF3_guardLeave', true, 'leave']]) {
        it(`${id} 拖曳途中 filterall 變為非空後${outside ? '移出表格' : '在表格內'}放開:${kind === 'end' ? 'rowDragEnd' : 'rowDragLeave'} 仍觸發,不觸發 rowDragChange,opt.rows 之列數與內容不變`, async function() {
            let { page } = ctx
            //act: 拖曳列 0 到列 2 之位置後(移出表格前)改 filterall(偶數列 p)
            await dragRow(page, '#d1', 0, 2, {
                outside,
                afterMove: async () => {
                    await setFilterall(page, 'p')
                    await waitShown(page, 3)
                },
            })
            //assert: 終止回呼觸發(放開之訊號), 靜止後再確認未有後續變動
            await waitUntilExist(page, '終止回呼已觸發', (k) => window.__rd[k].length >= 1, { timeout: 10000, arg: kind })
            await page.waitForTimeout(600)
            await waitGridIdle(page, { scope: '#d1' })
            let rd = await recs(page)
            assert.strictEqual(rd[kind].length, 1, `${kind} 回呼次數(仍觸發)`)
            assert.strictEqual(rd.change.length, 0, 'rowDragChange 不觸發')
            assert.deepStrictEqual(await hostRows(page, 'd1'), R, '宿主之 opt.rows 列數、列序與內容不變(5 列全在)')
            assert.strictEqual(await sameObjs(page, [0, 1, 2, 3, 4]), true, '宿主之 opt.rows 內各列為原列物件')

            //清空 filterall 後畫面為完整 5 列且列序未變
            await setFilterall(page, '')
            await waitShown(page, 5)
            await waitGridIdle(page, { scope: '#d1' })
            await waitColumnTexts(page, '#d1', 'a', A([0, 1, 2, 3, 4]))
            assert.deepStrictEqual(await hostRows(page, 'd1'), R, '清空 filterall 後宿主之 opt.rows 仍不變')
            assertNoErrors(ctx)
        })
    }

    //① 寫回守門之界線(R23 規則 6): 守門依「終止回呼(rowDragEnd 或 rowDragLeave)觸發當下」之 filterall 判定, 不依滑鼠放開之時點;
    //   移出表格時 rowDragLeave 於游標離開之當下即觸發並寫回, 其後(仍按住滑鼠)才改 filterall 者不追溯, 放開時不再有任何回呼
    it('RF7_filterallAfterLeave 拖曳列 0 移出表格(rowDragLeave 已寫回)後、放開前才使 filterall 非空:不追溯, opt.rows 維持新列序且 rowDragChange 僅 1 次,放開時不再觸發寫回', async function() {
        let { page } = ctx
        await dragRow(page, '#d1', 0, 4, {
            outside: true,
            beforeUp: async () => {
                //移出表格之 rowDragLeave 已觸發並寫回, 其後才改 filterall
                await waitUntilExist(page, 'rowDragChange 已觸發', () => window.__rd.change.length >= 1, { timeout: 10000 })
                await setFilterall(page, 'p')
                await waitShown(page, 3)
            },
        })
        await page.waitForTimeout(600)
        await waitGridIdle(page, { scope: '#d1' })
        let rd = await recs(page)
        assert.strictEqual(rd.leave.length, 1, 'rowDragLeave 次數')
        assert.strictEqual(rd.change.length, 1, 'rowDragChange 僅於移出表格時觸發 1 次(放開時不再觸發)')
        assert.deepStrictEqual(await hostRows(page, 'd1'), order([1, 2, 3, 4, 0]), '宿主之 opt.rows 為移出表格當下寫回之新列序(5 列全在)')
        assert.strictEqual(await sameSet(page), true, '各列為原列物件')

        //清空 filterall 後畫面為完整 5 列且為新列序
        await setFilterall(page, '')
        await waitShown(page, 5)
        await waitGridIdle(page, { scope: '#d1' })
        await waitColumnTexts(page, '#d1', 'a', A([1, 2, 3, 4, 0]))
        assertNoErrors(ctx)
    })

    //表頭過濾(實測): 以真鍵盤於 b 欄表頭過濾輸入框輸入後, ag-grid 是否隱藏把手(規則帳本原註記「未實測」)
    it('RF4_headFilterHidesHandle 表頭過濾生效時 ag-grid 隱藏拖曳把手(元件不另處理),清除過濾後把手恢復且可拖曳', async function() {
        let { page } = ctx
        assert.strictEqual(await visibleHandles(page), 5, '過濾前 5 列皆有可見把手')

        //act: 真鍵盤於 b 欄(第 1 個浮動過濾輸入框)輸入 b
        await typeIntoFloatingFilter(page, '#d1', 1, 'b1')
        await waitShown(page, 1)
        await waitGridIdle(page, { scope: '#d1' })
        await waitColumnTexts(page, '#d1', 'a', A([1]))
        assert.strictEqual(await visibleHandles(page), 0, '表頭過濾生效時不應有可見把手')

        //清除過濾(真鍵盤清空輸入框)
        await typeIntoFloatingFilter(page, '#d1', 1, '')
        await waitShown(page, 5)
        await waitGridIdle(page, { scope: '#d1' })
        assert.strictEqual(await visibleHandles(page), 5, '清除過濾後 5 列把手恢復')
        await dragRow(page, '#d1', 0, 2)
        await waitUntilExist(page, 'rowDragChange 已觸發', () => window.__rd.change.length >= 1, { timeout: 10000 })
        await waitGridIdle(page, { scope: '#d1' })
        await waitColumnTexts(page, '#d1', 'a', A(MOVED))
        assert.deepStrictEqual(await hostRows(page, 'd1'), order(MOVED), '清除過濾後拖曳寫回依新序')
        assertNoErrors(ctx)
    })

    //表頭過濾於拖曳途中生效: 寫回之列取全部節點(含被過濾掉者), opt.rows 列數不得減少
    for (let [id, outside, kind] of [['RF5_headFilterMidDragEnd', false, 'end'], ['RF6_headFilterMidDragLeave', true, 'leave']]) {
        it(`${id} 拖曳途中套用表頭過濾(setHeadFilter)後${outside ? '移出表格' : '在表格內'}放開:opt.rows 仍為 5 列且為原列物件(被過濾掉之列不丟失)`, async function() {
            let { page } = ctx
            await dragRow(page, '#d1', 0, 2, {
                outside,
                afterMove: async () => {
                    //b 欄過濾 b1 → 只剩原列 1
                    await page.evaluate(() => window.__vm.setHead('b', 'b1'))
                    await waitShown(page, 1)
                },
            })
            await waitUntilExist(page, '終止回呼已觸發', (k) => window.__rd[k].length >= 1, { timeout: 10000, arg: kind })
            await page.waitForTimeout(600)
            await waitGridIdle(page, { scope: '#d1' })
            //opt.rows: 列數不減, 為原列物件之重排(列序由 ag-grid 之節點順序決定, 不斷言)
            let rows = await hostRows(page, 'd1')
            assert.strictEqual(rows.length, 5, 'opt.rows 列數不減')
            assert.deepStrictEqual(rows.map((r) => r.a).sort(), A([0, 1, 2, 3, 4]), 'opt.rows 含全部 5 列')
            assert.deepStrictEqual(rows.slice().sort((x, y) => x.a.localeCompare(y.a)), R, '各列保留全部欄位')
            assert.strictEqual(await sameSet(page), true, 'opt.rows 內各列為原列物件(物件身分, 不複製、不遺失、不重複)')
            assertNoErrors(ctx)
        })
    }

    //② 寫回後元件內部 rows(vo.rows)與 opt.rows 為同一新陣列: 回呼內同步讀取皆見新列序
    //End 路徑拖到列 2 之位置(a1、a2、a0、a3、a4); Leave 路徑拖到末列後移出表格(a1、a2、a3、a4、a0; 移出表格下緣時 ag-grid 以末位置計)
    for (let [id, outside, kind, to, shown] of [['RS1_syncEnd', false, 'end', 2, MOVED], ['RS2_syncLeave', true, 'leave', 4, [1, 2, 3, 4, 0]]]) {
        it(`${id} 列 0 拖到列 ${to} 之位置後${outside ? '移出表格' : '在表格內'}放開(${kind}):rowDragChange 回呼內同步讀取之元件 rows、opt.rows、getNowData、downloadData 皆為新列序且 rows 與 opt.rows 同一陣列,rowsChange 與 ag-grid 載入數據各 1 次`, async function() {
            let { page } = ctx
            await dragRow(page, '#d1', 0, to, { outside })
            await waitUntilExist(page, 'rowDragChange 已觸發', () => window.__rd.change.length >= 1, { timeout: 10000 })
            await waitGridIdle(page, { scope: '#d1' })
            await page.waitForTimeout(600)
            await waitColumnTexts(page, '#d1', 'a', A(shown))
            let rd = await recs(page)
            assert.strictEqual(rd[kind].length, 1, `${kind} 回呼次數`)
            assert.strictEqual(rd.change.length, 1, 'rowDragChange 回呼次數')
            //次數: 寫回只觸發 1 次 rowsChange、ag-grid 只載入 1 次數據(同步 rows 不得使其多觸發)
            assert.strictEqual(rd.rowsChange, 1, 'rowsChange 次數')
            assert.strictEqual(rd.dataUpdated, 1, 'ag-grid rowDataUpdated 次數')
            //回呼內同步讀取(寫回之後、回呼之內)
            assert.deepStrictEqual(rd.inCb.nowOrder, A(shown), '回呼內 getNowData 之列序')
            assert.deepStrictEqual(rd.inCb.optOrder, A(shown), '回呼內 opt.rows 之列序')
            assert.deepStrictEqual(rd.inCb.voOrder, A(shown), '回呼內元件 rows 之列序')
            assert.deepStrictEqual(rd.inCb.dlOrder, A(shown), '回呼內 downloadData 之列序')
            assert.strictEqual(rd.inCb.sameRef, true, '回呼內元件 rows 與 opt.rows 為同一陣列')
            //終態
            assert.deepStrictEqual(await hostRows(page, 'd1'), order(shown), '宿主之 opt.rows')
            assert.strictEqual(await sameObjs(page, shown), true, '宿主之 opt.rows 內各列為原列物件')
            assertNoErrors(ctx)
        })
    }

    //② 回呼內同步呼叫 pasteText: 以元件內部 rows 為準寫回 opt.rows, 不得把列序回復成拖曳前
    it('RS3_pasteInCallback rowDragChange 回呼內同步呼叫 pasteText:opt.rows 與畫面維持新列序,貼上之值落在畫面第 0 列(原列 1)', async function() {
        let { page } = ctx
        await page.evaluate(() => {
            window.__cbPaste = true
        })
        await dragRow(page, '#d1', 0, 2)
        await waitUntilExist(page, 'rowDragChange 已觸發', () => window.__rd.change.length >= 1, { timeout: 10000 })
        await waitGridIdle(page, { scope: '#d1' })
        await page.waitForTimeout(600)
        //畫面: 新列序且畫面第 0 列(原列 1, a1)之 b 為貼上值
        await waitColumnTexts(page, '#d1', 'a', A(MOVED))
        await waitColumnTexts(page, '#d1', 'b', ['ZZ', 'b2', 'b0', 'b3', 'b4'])
        let exp = order(MOVED).map((r) => Object.assign({}, r))
        exp[0].b = 'ZZ'
        assert.deepStrictEqual(await hostRows(page, 'd1'), exp, '宿主之 opt.rows(新列序、a1 之 b 為 ZZ)')
        let rd = await recs(page)
        assert.strictEqual(rd.change.length, 1, 'rowDragChange 回呼次數')
        assertNoErrors(ctx)
    })

})
