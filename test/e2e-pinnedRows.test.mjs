//置頂/置底列(opt.genRowsPinnTop、opt.genRowsPinnBottom)隨表內全部數據(vo.rows)重算(規則帳本 R29; 第 6 節原 #23)
//規則: 表內全部數據之內容或列序改變、或產生函數本身改變時, 置頂與置底各以當下之 vo.rows 重算一次(各產生函數每次改變只呼叫一次); 重算於 rowsChange 之後(與儲存格編輯之既有時序一致);
//  產生函數改為 null 時清除該側之置頂/置底列; filterall 改變而數據未變不重算; 產生函數之輸出一律為全部數據(rows)之函數(不是過濾後之子集)
//改變途徑 × 置頂/置底(逐格實測, 每格對應下列之一案; 修前紅者見規則帳本 R29 之修前實測):
//  PN1 儲存格編輯 / PN2 換整個 opt / PN3 opt.rows 指到新陣列 / PN4 就地 push / PN5 就地 splice / PN6 就地改列內欄位值(已知不修,見案) / PN7 貼上 /
//  PN8 上傳取代 / PN9 上傳附加 / PN10 列拖曳 / PN11~13 置頂產生函數 null→fn、fn→null、fn→他 fn / PN14~16 置底同 / PN17 換 opt 且新 opt 無產生函數 /
//  PN18 filterall 改變(數據未變) / PN19 filterall 生效中編輯 / PN20 產生函數拋錯 / PN21 貼上重算後再改 filterall(待重算標記須已清除) /
//  PN22 置頂產生函數於初始化(agReady)時拋錯 / PN23 置底產生函數於初始化時拋錯(就緒流程不得被中斷: 表格淡入並可用、isReady 為 true、錯誤只記 1 次、其後換數據照常重算) /
//  PN24 兩側產生函數皆換過後僅改 filterall(已套用之產生函數須記入快照, 不得再重算)
//宿主頁 test/pages/pinnedRows.html: 產生函數之輸出含全部數據依序(置頂)與反序(置底)之 a:b, 故列序、內容或列數任一改變輸出即不同; window.__cnt 為各產生函數之呼叫次數、window.__ev 為事件時序
//儲存格編輯、貼上、列拖曳、上傳以真滑鼠鍵盤操作; 換 opt、換 rows、就地變更、換產生函數、改 filterall 為宿主端之資料變更(無對應之使用者介面操作), 由宿主 vm 方法執行
//標準圖: 本套件未產製標準圖(規則帳本 7.4/9, 待使用者裁示), 本檔不新增; 視覺面以置頂/置底列之畫面儲存格文字之語意斷言代替
import assert from 'assert'
import { openPage, pageUrl, assertNoErrors, hostRows, focusCell, pasteByKeyboard, writeXlsx, useTmpDir } from './tools/e2e-setup.mjs'
import { waitGridIdle, waitUntilExist } from './tools/e2eLib.mjs'
import { dragRow } from './tools/dragLib.mjs'

let tmp = useTmpDir('e2e-pinnedRows')

//pinned, 畫面上置頂列、置底列、主表各列之 a 欄文字(主表依列索引排序)
let pinned = (page) => page.evaluate(() => {
    let g = (sel) => Array.from(document.querySelectorAll(`#g1 ${sel} .ag-cell[col-id="a"]`)).map((e) => e.innerText)
    let body = Array.from(document.querySelectorAll('#g1 .ag-center-cols-container .ag-row')).sort((x, y) => Number(x.getAttribute('row-index')) - Number(y.getAttribute('row-index'))).map((r) => r.querySelector('.ag-cell[col-id="a"]').innerText)
    return { top: g('.ag-floating-top'), bottom: g('.ag-floating-bottom'), body }
})
let counts = (page) => page.evaluate(() => ({ cnt: JSON.parse(JSON.stringify(window.__cnt)), ev: window.__ev.slice() }))
let vm = (page, fn, ...args) => page.evaluate(({ fn, args }) => window.__vm[fn](...args), { fn, args })

//act 之共用片段
let editCell = async (page, ri, text) => {
    await focusCell(page, '#g1', ri, 'b')
    await waitUntilExist(page, '編輯器已開', () => !!document.querySelector('#g1 .ag-cell-inline-editing'), { timeout: 8000 })
    await page.keyboard.press('Control+A')
    await page.keyboard.type(text)
    await page.keyboard.press('Enter')
}
let upload = async (page, mode) => {
    let fp = await writeXlsx(tmp.file('up.xlsx'), [['a', 'b'], ['u1', 1], ['u2', 2], ['u3', 3]])
    await page.evaluate((m) => {
        window.__uploadMode = m
    }, mode)
    let p = page.waitForEvent('filechooser', { timeout: 10000 })
    await page.click('#btnUpload')
    await (await p).setFiles(fp)
    await waitUntilExist(page, '上傳結束', () => window.__uploadErr !== 'pending', { timeout: 15000 })
}

//TOP_THREW, 置頂產生函數拋錯之說明(R37)
const TOP_THREW = '[w-aggrid-vue] opt.genRowsPinnTop function threw, no pinned top row is shown'

//每案: [代號, 說明, act, 預期置頂, 預期置底, 預期呼叫次數[置頂, 置底], 預期事件時序(產生函數之呼叫與 rowsChange)]
//預期置頂/置底為 null 代表該側無置頂/置底列(已清除); 事件時序中 rowsChange 先於置頂、置頂先於置底(同修前儲存格編輯之既有「rowsChange 後重算」)
let A0 = 'A|r0:10,r1:20,r2:30,r3:40'
let B0 = 'A|r3:40,r2:30,r1:20,r0:10'
let TAIL = ['rowsChange', 'top', 'bottom']
let paths = [
    ['PN1_cellEdit', '以真鍵盤把第 0 列 b 欄改為 999(儲存格編輯)', (page) => editCell(page, 0, '999'),
        'A|r0:999,r1:20,r2:30,r3:40', 'A|r3:40,r2:30,r1:20,r0:999', [1, 1], TAIL],
    ['PN2_swapOpt', '宿主換整個 opt(新物件、新 rows、新產生函數)', (page) => vm(page, 'swapOpt'),
        'B|r10:110,r11:120,r12:130,r13:140', 'B|r13:140,r12:130,r11:120,r10:110', [1, 1], TAIL],
    ['PN3_swapRows', '宿主把 opt.rows 指到新陣列(產生函數不變)', (page) => vm(page, 'swapRows'),
        'A|r20:210,r21:220,r22:230,r23:240', 'A|r23:240,r22:230,r21:220,r20:210', [1, 1], TAIL],
    ['PN4_push', '宿主就地於 opt.rows 末端 push 一列(ag-grid 無事件, 主表既有限制不更新, 置頂/置底仍依當下 vo.rows 重算)', (page) => vm(page, 'pushRow'),
        'A|r0:10,r1:20,r2:30,r3:40,rp:55', 'A|rp:55,r3:40,r2:30,r1:20,r0:10', [1, 1], ['top', 'bottom']],
    ['PN5_splice', '宿主就地以 splice 取代 opt.rows 之第 1 列(列數不變)', (page) => vm(page, 'spliceRow'),
        'A|r0:10,rs:66,r2:30,r3:40', 'A|r3:40,r2:30,rs:66,r0:10', [1, 1], ['top', 'bottom']],
    ['PN7_paste', '以真鍵盤於第 0 列 b 欄貼上兩列(101、202)', async (page) => {
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
        await pasteByKeyboard(page, '#g1', '101\n202', 0, 'b')
    }, 'A|r0:101,r1:202,r2:30,r3:40', 'A|r3:40,r2:30,r1:202,r0:101', [1, 1], TAIL],
    ['PN8_uploadReplace', '上傳 Excel(取代模式): 3 列取代全部數據', (page) => upload(page, 'replace'),
        'A|u1:1,u2:2,u3:3', 'A|u3:3,u2:2,u1:1', [1, 1], TAIL],
    ['PN9_uploadAppend', '上傳 Excel(附加模式): 3 列附加於原 4 列之後', (page) => upload(page, 'append'),
        'A|r0:10,r1:20,r2:30,r3:40,u1:1,u2:2,u3:3', 'A|u3:3,u2:2,u1:1,r3:40,r2:30,r1:20,r0:10', [1, 1], TAIL],
    ['PN10_rowDrag', '以真滑鼠把第 0 列拖到第 2 列之位置(列序變為 r1、r2、r0、r3)', (page) => dragRow(page, '#g1', 0, 2),
        'A|r1:20,r2:30,r0:10,r3:40', 'A|r3:40,r0:10,r2:30,r1:20', [1, 1], TAIL],
    ['PN11_genTopNullToFn', '置頂產生函數由 null 改為函數(先改為 null 並等靜止、歸零計數後再改為函數 C)', async (page) => {
        await vm(page, 'setGen', 'top', null)
        await waitGridIdle(page, { scope: '#g1' })
        await vm(page, 'reset')
        await vm(page, 'setGen', 'top', 'C')
    }, 'C|r0:10,r1:20,r2:30,r3:40', B0, [1, 0], ['top']],
    ['PN12_genTopFnToNull', '置頂產生函數由函數改為 null(須清除置頂列)', (page) => vm(page, 'setGen', 'top', null),
        null, B0, [0, 0], []],
    ['PN13_genTopSwap', '置頂產生函數由函數 A 改為另一函數 C', (page) => vm(page, 'setGen', 'top', 'C'),
        'C|r0:10,r1:20,r2:30,r3:40', B0, [1, 0], ['top']],
    ['PN14_genBottomNullToFn', '置底產生函數由 null 改為函數(先改為 null 並等靜止、歸零計數後再改為函數 D)', async (page) => {
        await vm(page, 'setGen', 'bottom', null)
        await waitGridIdle(page, { scope: '#g1' })
        await vm(page, 'reset')
        await vm(page, 'setGen', 'bottom', 'D')
    }, A0, 'D|r3:40,r2:30,r1:20,r0:10', [0, 1], ['bottom']],
    ['PN15_genBottomFnToNull', '置底產生函數由函數改為 null(須清除置底列)', (page) => vm(page, 'setGen', 'bottom', null),
        A0, null, [0, 0], []],
    ['PN16_genBottomSwap', '置底產生函數由函數 A 改為另一函數 D', (page) => vm(page, 'setGen', 'bottom', 'D'),
        A0, 'D|r3:40,r2:30,r1:20,r0:10', [0, 1], ['bottom']],
    ['PN17_swapOptNoGen', '宿主換整個 opt 且新 opt 無任何產生函數(須清除置頂與置底列)', (page) => vm(page, 'swapOptNoGen'),
        null, null, [0, 0], ['rowsChange']],
    ['PN18_filterall', 'filterall 改為 r1(數據未變, 主表只剩 r1): 置頂/置底不重算, 仍依全部 4 列', (page) => vm(page, 'setFilterall', 'r1'),
        A0, B0, [0, 0], ['rowsChange']],
]

describe('e2e-pinnedRows:置頂/置底列隨表內全部數據重算', function() {
    let ctx = null

    before(function() {
        tmp.make()
    })

    after(function() {
        tmp.clean()
    })

    beforeEach(async function() {
        ctx = await openPage(pageUrl('pinnedRows.html'), { minCells: 8, downloadsPath: tmp.dir })
        await waitGridIdle(ctx.page, { scope: '#g1' })
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
        }
        ctx = null
    })

    for (let [id, title, act, top, bottom, cnt, ev] of paths) {
        it(`${id} ${title}`, async function() {
            let { page } = ctx
            //初始: 置頂/置底為依初始 4 列產生之結果
            let p0 = await pinned(page)
            assert.deepStrictEqual(p0.top, [A0], '初始置頂列')
            assert.deepStrictEqual(p0.bottom, [B0], '初始置底列')
            await vm(page, 'reset')

            //act
            await act(page)
            await waitGridIdle(page, { scope: '#g1' })
            //靜止窗: 確認其後無重複重算(次數為「每次改變一次」)
            await page.waitForTimeout(700)

            //assert: 置頂/置底之畫面文字(使用者所見)、產生函數之呼叫次數與時序
            let p1 = await pinned(page)
            assert.deepStrictEqual(p1.top, top === null ? [] : [top], '置頂列')
            assert.deepStrictEqual(p1.bottom, bottom === null ? [] : [bottom], '置底列')
            let c = await counts(page)
            assert.deepStrictEqual([c.cnt.top, c.cnt.bottom], cnt, '置頂/置底產生函數之呼叫次數')
            assert.deepStrictEqual(c.ev.filter((e) => e === 'rowsChange' || e === 'top' || e === 'bottom'), ev, '事件時序(rowsChange 先於置頂、置頂先於置底)')
            assertNoErrors(ctx)
        })
    }

    //PN6: 就地改列內欄位值(opt.rows 與其列物件皆未換): Vue 2 對物件既有屬性之直接賦值於無相依處不通知、ag-grid 亦無事件(主表同樣不更新),
    //元件無從得知, 故刻意不重算(已知不修, 規則帳本 R29 規則 6); 其後任一被通報之改變(此處為儲存格編輯)重算時依當下 vo.rows, 已含該改動
    it('PN6_mutateField 宿主就地改第 2 列 b 欄(無通知): 置頂/置底不重算(0 次);其後以真鍵盤編輯第 3 列 b 欄(通報之改變)重算時含該改動', async function() {
        let { page } = ctx
        await vm(page, 'reset')
        await vm(page, 'mutateField')
        await waitGridIdle(page, { scope: '#g1' })
        await page.waitForTimeout(700)
        let p1 = await pinned(page)
        assert.deepStrictEqual(p1.top, [A0], '就地改欄位值後置頂列不重算')
        assert.deepStrictEqual(p1.bottom, [B0], '就地改欄位值後置底列不重算')
        let c = await counts(page)
        assert.deepStrictEqual([c.cnt.top, c.cnt.bottom], [0, 0], '無通知之改動不呼叫產生函數')

        //其後之通報改變: 編輯第 3 列 b 欄為 5
        await editCell(page, 3, '5')
        await waitGridIdle(page, { scope: '#g1' })
        await page.waitForTimeout(700)
        let p2 = await pinned(page)
        assert.deepStrictEqual(p2.top, ['A|r0:10,r1:20,r2:77,r3:5'], '置頂列依當下 vo.rows(含先前就地改動之 r2:77)')
        assert.deepStrictEqual(p2.bottom, ['A|r3:5,r2:77,r1:20,r0:10'], '置底列依當下 vo.rows')
        c = await counts(page)
        assert.deepStrictEqual([c.cnt.top, c.cnt.bottom], [1, 1], '置頂/置底各重算一次')
        assertNoErrors(ctx)
    })

    //PN19: filterall 生效時主表為過濾後之子集, 置頂/置底仍為全部數據(vo.rows)之函數
    it('PN19_filterallEdit filterall 為 r1(主表只剩第 1 列)時以真鍵盤把該列 b 欄改為 555:置頂/置底依全部 4 列重算(非過濾後之子集),各 1 次', async function() {
        let { page } = ctx
        await vm(page, 'setFilterall', 'r1')
        await waitUntilExist(page, '主表只剩 1 列', () => window.__vm.$refs.g1.getApi().getDisplayedRowCount() === 1, { timeout: 10000 })
        await waitGridIdle(page, { scope: '#g1' })
        await page.waitForTimeout(500)
        await vm(page, 'reset')
        assert.deepStrictEqual((await pinned(page)).body, ['r1'], '主表只剩 r1')
        await editCell(page, 0, '555')
        await waitGridIdle(page, { scope: '#g1' })
        await page.waitForTimeout(700)
        let p1 = await pinned(page)
        assert.deepStrictEqual(p1.top, ['A|r0:10,r1:555,r2:30,r3:40'], '置頂列含全部 4 列')
        assert.deepStrictEqual(p1.bottom, ['A|r3:40,r2:30,r1:555,r0:10'], '置底列含全部 4 列')
        let c = await counts(page)
        assert.deepStrictEqual([c.cnt.top, c.cnt.bottom], [1, 1], '置頂/置底各重算一次')
        assert.deepStrictEqual((await hostRows(page, 'g1')).map((r) => `${r.a}:${r.b}`), ['r0:10', 'r1:555', 'r2:30', 'r3:40'], '宿主之 opt.rows')
        assertNoErrors(ctx)
    })

    //PN20: 置頂產生函數拋錯者視為沒有置頂列(R29 規則 5、R37): 既有之置頂列清除, 置底列照常重算, 以 console error 說明而不含錯誤原文; 其後之改變仍正常重算
    it('PN20_generatorThrows 置頂產生函數遇 boom 列拋錯:置頂列清除、主表與置底列顯示新數據、console error 說明選項名;其後換回正常數據置頂/置底重算正確', async function() {
        let { page } = ctx
        await vm(page, 'reset')
        await vm(page, 'swapBoom')
        await waitGridIdle(page, { scope: '#g1' })
        await page.waitForTimeout(700)
        assert.deepStrictEqual(await pinned(page), { top: [], bottom: ['A|ok:2,boom:1'], body: ['boom', 'ok'] }, '置頂列清除, 主表與置底列依新數據')
        assert.deepStrictEqual(ctx.logs.filter((l) => l.type === 'error').map((l) => l.text), [`${TOP_THREW} {errType: Error}`], 'console error 恰 1 次')
        let cb = (await counts(page)).cnt
        assert.deepStrictEqual([cb.top, cb.bottom], [1, 1], '各只呼叫一次(拋錯後不重試)')

        //其後換回正常數據
        ctx.logs.length = 0
        await vm(page, 'reset')
        await vm(page, 'swapRows')
        await waitGridIdle(page, { scope: '#g1' })
        await page.waitForTimeout(700)
        let p1 = await pinned(page)
        assert.deepStrictEqual(p1.top, ['A|r20:210,r21:220,r22:230,r23:240'], '換回正常數據後置頂列')
        assert.deepStrictEqual(p1.bottom, ['A|r23:240,r22:230,r21:220,r20:210'], '換回正常數據後置底列')
        let c = await counts(page)
        assert.deepStrictEqual([c.cnt.top, c.cnt.bottom], [1, 1], '各重算一次')
        assertNoErrors(ctx)
    })

    //PN21: 貼上時元件標記「待重算」(貼上就地改欄位值, 快照比對看不出), 重算一次後該標記須清除;
    //  若標記不清除, 其後任何僅改 filterall(數據未變)之 rowDataUpdated 都會再重算(規則 3: filterall 改變而數據未變不重算)
    it('PN21_pasteThenFilterall 以真鍵盤貼上兩列(各重算 1 次)後,僅改 filterall 為 r1(數據未變):置頂/置底不再重算(0 次),仍為貼上後之結果', async function() {
        let { page } = ctx
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
        await vm(page, 'reset')
        await pasteByKeyboard(page, '#g1', '101\n202', 0, 'b')
        await waitGridIdle(page, { scope: '#g1' })
        await page.waitForTimeout(700)
        let c1 = await counts(page)
        assert.deepStrictEqual([c1.cnt.top, c1.cnt.bottom], [1, 1], '貼上後置頂/置底各重算一次')
        assert.deepStrictEqual((await hostRows(page, 'g1')).map((r) => `${r.a}:${r.b}`), ['r0:101', 'r1:202', 'r2:30', 'r3:40'], '貼上後宿主之 opt.rows')

        //僅改 filterall: 數據未變
        await vm(page, 'reset')
        await vm(page, 'setFilterall', 'r1')
        await waitUntilExist(page, '主表只剩 1 列', () => window.__vm.$refs.g1.getApi().getDisplayedRowCount() === 1, { timeout: 10000 })
        await waitGridIdle(page, { scope: '#g1' })
        await page.waitForTimeout(700)
        let p2 = await pinned(page)
        assert.deepStrictEqual(p2.top, ['A|r0:101,r1:202,r2:30,r3:40'], '置頂列仍為貼上後之結果')
        assert.deepStrictEqual(p2.bottom, ['A|r3:40,r2:30,r1:202,r0:101'], '置底列仍為貼上後之結果')
        let c2 = await counts(page)
        assert.deepStrictEqual([c2.cnt.top, c2.cnt.bottom], [0, 0], '僅改 filterall(數據未變)置頂/置底不重算')
        assert.deepStrictEqual(c2.ev.filter((e) => e === 'rowsChange' || e === 'top' || e === 'bottom'), ['rowsChange'], '只有 rowsChange(filterall 改變使主表重載),無重算')
        assertNoErrors(ctx)
    })

    //PN24: 置頂與置底之產生函數皆已換過(各重算 1 次, 已套用之產生函數記入快照)後, 僅改 filterall(數據與產生函數皆未變)不得再重算;
    //  若快照未記錄已套用之產生函數(仍為舊函數), 其後任一次 rowDataUpdated 都會因「產生函數與快照不同」而重算(規則 3: filterall 改變而數據未變不重算)
    it('PN24_swapGensThenFilterall 置頂換為 C、置底換為 D(各重算 1 次)後,僅改 filterall 為 r1(數據與產生函數皆未變):置頂/置底不再重算(0 次),仍為 C、D 之結果', async function() {
        let { page } = ctx
        await vm(page, 'reset')
        await vm(page, 'setGen', 'top', 'C')
        await vm(page, 'setGen', 'bottom', 'D')
        await waitGridIdle(page, { scope: '#g1' })
        await page.waitForTimeout(700)
        let p1 = await pinned(page)
        assert.deepStrictEqual(p1.top, ['C|r0:10,r1:20,r2:30,r3:40'], '換產生函數後置頂列')
        assert.deepStrictEqual(p1.bottom, ['D|r3:40,r2:30,r1:20,r0:10'], '換產生函數後置底列')
        let c1 = await counts(page)
        assert.deepStrictEqual([c1.cnt.top, c1.cnt.bottom], [1, 1], '換產生函數後各重算一次')

        //僅改 filterall: 數據與產生函數皆未變
        await vm(page, 'reset')
        await vm(page, 'setFilterall', 'r1')
        await waitUntilExist(page, '主表只剩 1 列', () => window.__vm.$refs.g1.getApi().getDisplayedRowCount() === 1, { timeout: 10000 })
        await waitGridIdle(page, { scope: '#g1' })
        await page.waitForTimeout(700)
        let p2 = await pinned(page)
        assert.deepStrictEqual(p2.body, ['r1'], '主表只剩 r1(確實發生了 filterall 之重載)')
        assert.deepStrictEqual(p2.top, ['C|r0:10,r1:20,r2:30,r3:40'], '置頂列仍為 C 之結果')
        assert.deepStrictEqual(p2.bottom, ['D|r3:40,r2:30,r1:20,r0:10'], '置底列仍為 D 之結果')
        let c2 = await counts(page)
        assert.deepStrictEqual([c2.cnt.top, c2.cnt.bottom], [0, 0], '僅改 filterall 置頂/置底之產生函數呼叫 0 次')
        assert.deepStrictEqual(c2.ev.filter((e) => e === 'rowsChange' || e === 'top' || e === 'bottom'), ['rowsChange'], '只有 rowsChange(filterall 改變使主表重載),無重算')
        assertNoErrors(ctx)
    })

})

//PN22、PN23: 置頂/置底產生函數於初始化(gridReady 之 agReady)首次產生時拋錯: 就緒流程之其餘動作(記快照、顯示、淡入監聽、isReady)不得被中斷,
//  置頂者視為沒有置頂列而以 console error 說明(R37), 置底者錯誤仍原樣傳出(Vue 之事件處理記為 console error), 皆恰 1 次; 其後換數據照常重算
//宿主頁以網址參數 init 指定初始數據: boomTop 之第 0 列 a 為 boom(置頂產生函數拋錯, 置底照常產生)、boomBottom 之第 0 列 a 為 bad(置底產生函數拋錯, 置頂已先成功)
describe('e2e-pinnedRows:產生函數於初始化時拋錯不得中斷就緒流程', function() {
    let ctx = null

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
        }
        ctx = null
    })

    let inits = [
        ['PN22_initTopThrows', 'boomTop', null, [1, 1], 'top', [], ['A|r3:40,r2:30,r1:20,boom:1'], '置頂產生函數於初始化時拋錯(置底照常產生)'],
        ['PN23_initBottomThrows', 'boomBottom', /gen bottom boom/, [1, 1], 'bottom', ['A|bad:1,r1:20,r2:30,r3:40'], [], '置底產生函數於初始化時拋錯(置頂已先成功)'],
    ]
    for (let [id, init, re, cnt, side, exTop, exBottom, title] of inits) { //re 為交給 Vue 之錯誤訊息, null 代表由元件處置而不交給 Vue
        it(`${id} ${title}: 表格仍淡入顯示並可用(opacity 1、state 為 shown、isReady 為 true)、錯誤只記 1 次、其後換數據照常重算`, async function() {
            ctx = await openPage(`${pageUrl('pinnedRows.html')}?init=${init}`, { minCells: 8 })
            let { page } = ctx

            //就緒流程完成之訊號: 淡入結束(watchFade 落定 state 為 shown), 其前不斷言 opacity(過場進行中之中間值)
            await waitUntilExist(page, '淡入結束(state 為 shown)', () => document.querySelector('#g1').getAttribute('state') === 'shown', { timeout: 20000 })
            await waitGridIdle(page, { scope: '#g1' })
            await page.waitForTimeout(700)

            //表格可見且可用
            let st = await page.evaluate(() => ({
                opacity: getComputedStyle(document.querySelector('#g1 > div')).opacity,
                isReady: window.__vm.$refs.g1.isReady,
                state: document.querySelector('#g1').getAttribute('state'),
            }))
            assert.deepStrictEqual(st, { opacity: '1', isReady: true, state: 'shown' }, '就緒流程之動作皆已完成')
            let p0 = await pinned(page)
            assert.deepStrictEqual(p0.body, [init === 'boomTop' ? 'boom' : 'bad', 'r1', 'r2', 'r3'], '主表顯示初始數據')
            assert.deepStrictEqual(p0.top, exTop, '初始之置頂列(拋錯之一側無置頂列)')
            assert.deepStrictEqual(p0.bottom, exBottom, '初始之置底列(拋錯之一側無置底列)')

            //錯誤: console error 恰 1 次(不重複); 產生函數之呼叫次數同
            let errs = ctx.logs.filter((l) => l.type === 'error')
            assert.strictEqual(errs.length, 1, `console error 恰 1 次: ${JSON.stringify(errs)}`)
            assert.deepStrictEqual(ctx.pageErrors, [], '無 pageerror')
            let ve = await page.evaluate(() => window.__vueErrs)
            if (re) {
                assert.ok(re.test(errs[0].text), `console error 為產生函數之拋錯: ${errs[0].text}`)
                //原錯誤交給 Vue 全域錯誤處理恰 1 次(元件若捕捉後自行 console.error,console error 仍為 1 次但此處為 0 次)
                assert.strictEqual(ve.length, 1, `交給 Vue 錯誤處理之錯誤恰 1 次: ${JSON.stringify(ve)}`)
                assert.ok(re.test(ve[0].message), `交給 Vue 之錯誤為產生函數之拋錯: ${ve[0].message}`)
                assert.strictEqual(ve[0].info, 'v-on handler', '錯誤來自模板綁定之事件處理(@gridReady="agReady")')
                assert.strictEqual(ve[0].hasVm, true, '交給 Vue 錯誤處理時附元件實例')
            }
            else {
                assert.strictEqual(errs[0].text, `${TOP_THREW} {errType: Error}`)
                assert.deepStrictEqual(ve, [], '由元件處置, 不交給 Vue 錯誤處理')
            }
            let c0 = await counts(page)
            assert.deepStrictEqual([c0.cnt.top, c0.cnt.bottom], cnt, `初始化時 ${side} 側拋錯: 置頂/置底之呼叫次數(拋錯後不重試)`)

            //其後換數據照常重算(規則 5)
            ctx.logs.length = 0
            await vm(page, 'reset')
            await vm(page, 'swapRows')
            await waitGridIdle(page, { scope: '#g1' })
            await page.waitForTimeout(700)
            let p1 = await pinned(page)
            assert.deepStrictEqual(p1.body, ['r20', 'r21', 'r22', 'r23'], '換數據後主表')
            assert.deepStrictEqual(p1.top, ['A|r20:210,r21:220,r22:230,r23:240'], '換數據後置頂列')
            assert.deepStrictEqual(p1.bottom, ['A|r23:240,r22:230,r21:220,r20:210'], '換數據後置底列')
            let c1 = await counts(page)
            assert.deepStrictEqual([c1.cnt.top, c1.cnt.bottom], [1, 1], '換數據後各重算一次')
            assertNoErrors(ctx)
        })
    }

})
