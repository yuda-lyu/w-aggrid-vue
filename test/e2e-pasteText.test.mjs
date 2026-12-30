//使用者貼上(Ctrl+V)之正常路徑(規則帳本 R13: 列依畫面列序、略過隱藏欄與不可編輯欄)
//每案之使用者路徑(6 步, 全案相同, 差異見各案說明):
//  ①開宿主頁 test/pages/pasteText.html(p1 一般、p2 供點表頭排序、p3 之 b 隱藏、p4 之 b 不可編輯、p5 供驗資料對位、p6 為各型別之欄; 頁內沒有貼上按鈕)
//  ②需要時先在畫面上排序(真滑鼠點表頭)
//  ③真滑鼠單擊起點儲存格(取得焦點; 可編輯格 singleClickEdit 會開編輯器, 按 Escape 離開編輯器而保留焦點; PT25 不離開)
//  ④剪貼簿為 Tab/換行分隔之文字(headless 瀏覽器之剪貼簿與作業系統隔離, 授權後以頁面剪貼簿 API 寫入, 屬 setup) ⑤真鍵盤 Ctrl+V
//  ⑥觀察: 畫面各欄儲存格文字(主)、宿主 opt.rows(同步更新)、元件數據(getNowData)、opt.rowsChange 送出之值(p5、p6)、console 與 pageerror
//PT19 起驗資料對位(規則帳本 R30): 空白儲存格、空白列、含換行或 Tab 之儲存格、各列欄數不同; 解析本身之逐格規則見 unit-parsePasteText
//受測之元件由 before 自現行 src 打包(test/tools/srcDist.mjs), 不依賴 dist/ 已重建
//觸發貼上之入口: 只有 agCellKeyDown(Ctrl+KeyV、Cmd+KeyV), 見 e2e-pasteEditable.test.mjs 首註解
//公開方法 pasteText 之程式呼叫契約(宿主按鈕呼叫, 不經使用者貼上動作)見 api-pasteText.test.mjs(PA1–PA4); 函數型 kpCellEditable 見 e2e-pasteEditable.test.mjs
//未涵蓋: 固定欄之貼上規則, 記於規則帳本 R13 為未驗
//標準圖: 本套件未產製標準圖(規則帳本 7.4/9, 待使用者裁示), 本檔不新增; 視覺面以畫面儲存格文字之語意斷言代替
import assert from 'assert'
import { openPage, pageUrl, useTmpDir, columnTexts, waitColumnTexts, assertNoErrors, pasteByKeyboard, hostRows, nowRows, waitRows } from './tools/e2e-setup.mjs'
import { waitGridIdle, waitUntilExist } from './tools/e2eLib.mjs'
import { buildSrcDist, BUILD_TIMEOUT } from './tools/srcDist.mjs'

let tmp = useTmpDir('e2e-pasteText')

//clipLf, 儲存格內之換行於剪貼簿之樣子: Windows 之瀏覽器寫入純文字時將 \n 一律轉為 \r\n(本測試以頁面寫入剪貼簿, 故受此影響), 元件則照剪貼簿原文保留
let clipLf = process.platform === 'win32' ? '\r\n' : '\n'

//pre: 貼上前使用者先做的畫面操作(真滑鼠)
let pre = {
    //點 c 欄表頭兩次: 升冪 → 降冪(第一次點後等排序生效再點第二次, 避免被當成雙擊; 升冪時列序與原序相同, 以表頭格之 aria-sort 為訊號)
    sortDescByC: async (page, sel) => {
        let head = `${sel} .ag-header-row-column .ag-header-cell[col-id="c"]`
        await page.locator(head).click()
        await waitUntilExist(page, `${sel} c 欄升冪`, (s) => document.querySelector(s).getAttribute('aria-sort') === 'ascending', { timeout: 10000, arg: head })
        await page.locator(head).click()
        await waitUntilExist(page, `${sel} c 欄降冪`, (s) => document.querySelector(s).getAttribute('aria-sort') === 'descending', { timeout: 10000, arg: head })
        await waitColumnTexts(page, sel, 'c', ['c1', 'c0'])
    },
}

//p5Rows, p5 貼上後之預期: 只列有變之儲存格, 其餘為原值
let p5Rows = (chg) => [0, 1, 2, 3].map((i) => Object.assign({ a: `a${i}`, b: `b${i}`, c: `c${i}` }, chg[i]))

//每案: { id, title, sel, text(剪貼簿), start(起點格: 畫面列序、欄 id), pre, leaveEditor(false 為編輯器開啟中直接貼上), optRows(預期宿主 opt.rows), screen(預期畫面各欄文字,依畫面列序), rowsChange(true 者驗 opt.rowsChange 送出之值) }
//opt.rows 與元件數據(getNowData)在本檔之列只有 keys 內之欄, 故兩者相同
let cases = [
    {
        id: 'PT1_plain',
        title: '自第 0 列 a 欄貼上 2×2:依序寫入 a、b 兩欄兩列',
        sel: '#p1',
        text: '1\t2\n3\t4',
        start: [0, 'a'],
        optRows: [{ a: '1', b: '2', c: 'c0' }, { a: '3', b: '4', c: 'c1' }],
        screen: { a: ['1', '3'], b: ['2', '4'], c: ['c0', 'c1'] },
    },
    {
        id: 'PT2_sorted',
        title: '點 c 表頭排成降冪後自畫面第 0 列貼上:寫入畫面上第 0 列(原第 1 列)',
        sel: '#p2',
        text: '9',
        start: [0, 'a'],
        pre: 'sortDescByC',
        optRows: [{ a: 'a0', b: 'b0', c: 'c0' }, { a: '9', b: 'b1', c: 'c1' }],
        screen: { a: ['9', 'a0'], b: ['b1', 'b0'], c: ['c1', 'c0'] },
    },
    {
        id: 'PT3_hiddenCol',
        title: 'b 隱藏時貼上 2 欄:略過 b,寫入 a、c',
        sel: '#p3',
        text: '1\t2',
        start: [0, 'a'],
        optRows: [{ a: '1', b: 'b0', c: '2' }, { a: 'a1', b: 'b1', c: 'c1' }],
        screen: { a: ['1', 'a1'], c: ['2', 'c1'] },
    },
    {
        id: 'PT4_readonlyCol',
        title: 'b 不可編輯時貼上 3 欄:b 不變,a、c 依位置寫入',
        sel: '#p4',
        text: '1\t2\t3',
        start: [0, 'a'],
        optRows: [{ a: '1', b: 'b0', c: '3' }, { a: 'a1', b: 'b1', c: 'c1' }],
        screen: { a: ['1', 'a1'], b: ['b0', 'b1'], c: ['3', 'c1'] },
    },
    {
        id: 'PT19_firstBlank',
        title: '首欄為空白儲存格(首列與中間列):該列其餘各值留在自己之欄, 首欄清為空白',
        sel: '#p5',
        text: '\tP1\tP2\r\nQ0\tQ1\tQ2\r\n\tR1\tR2\r\n',
        start: [0, 'a'],
        optRows: p5Rows({ 0: { a: '', b: 'P1', c: 'P2' }, 1: { a: 'Q0', b: 'Q1', c: 'Q2' }, 2: { a: '', b: 'R1', c: 'R2' } }),
        screen: { a: ['', 'Q0', '', 'a3'], b: ['P1', 'Q1', 'R1', 'b3'], c: ['P2', 'Q2', 'R2', 'c3'] },
        rowsChange: true,
    },
    {
        id: 'PT20_tailBlank',
        title: '列尾為空白儲存格(首列與末列):該欄清為空白, 不保留原值',
        sel: '#p5',
        text: 'P0\tP1\t\r\nQ0\tQ1\tQ2\r\nR0\t\t\r\n',
        start: [0, 'a'],
        optRows: p5Rows({ 0: { a: 'P0', b: 'P1', c: '' }, 1: { a: 'Q0', b: 'Q1', c: 'Q2' }, 2: { a: 'R0', b: '', c: '' } }),
        screen: { a: ['P0', 'Q0', 'R0', 'a3'], b: ['P1', 'Q1', '', 'b3'], c: ['', 'Q2', '', 'c3'] },
        rowsChange: true,
    },
    {
        id: 'PT21_blankRow',
        title: '單欄之中間空白列:該列儲存格清為空白, 其後各列不上移',
        sel: '#p5',
        text: 'P0\r\n\r\nR0\r\n',
        start: [0, 'b'],
        optRows: p5Rows({ 0: { b: 'P0' }, 1: { b: '' }, 2: { b: 'R0' } }),
        screen: { a: ['a0', 'a1', 'a2', 'a3'], b: ['P0', '', 'R0', 'b3'], c: ['c0', 'c1', 'c2', 'c3'] },
        rowsChange: true,
    },
    {
        id: 'PT21_blankRowMulti',
        title: '多欄之中間空白列(只有 Tab):該列各欄清為空白, 其後各列不上移',
        sel: '#p5',
        text: 'P0\tP1\r\n\t\r\nR0\tR1\r\n',
        start: [0, 'a'],
        optRows: p5Rows({ 0: { a: 'P0', b: 'P1' }, 1: { a: '', b: '' }, 2: { a: 'R0', b: 'R1' } }),
        screen: { a: ['P0', '', 'R0', 'a3'], b: ['P1', '', 'R1', 'b3'], c: ['c0', 'c1', 'c2', 'c3'] },
        rowsChange: true,
    },
    {
        id: 'PT22_newlineCell',
        title: '含換行或 Tab 之儲存格(剪貼簿以雙引號包住):寫入一個儲存格且去外層引號, 其後各值不錯位',
        sel: '#p5',
        text: '"P0\nx ""q"" y"\tP1\nQ0\t"Q1\tz"\n"R0"\tR1\n',
        start: [0, 'a'],
        optRows: p5Rows({ 0: { a: `P0${clipLf}x "q" y`, b: 'P1' }, 1: { a: 'Q0', b: 'Q1\tz' }, 2: { a: '"R0"', b: 'R1' } }),
        screen: { a: ['P0 x "q" y', 'Q0', '"R0"', 'a3'], b: ['P1', 'Q1 z', 'R1', 'b3'], c: ['c0', 'c1', 'c2', 'c3'] }, //儲存格不換行, 換行與 Tab 顯示為一個空白
        rowsChange: true,
    },
    {
        id: 'PT23_shortFirstRow',
        title: '首列欄數較其後各列少:其後各列多出之欄照貼, 各列沒有之欄不動',
        sel: '#p5',
        text: 'P0\nQ0\tQ1\tQ2\nR0\tR1\n',
        start: [0, 'a'],
        optRows: p5Rows({ 0: { a: 'P0' }, 1: { a: 'Q0', b: 'Q1', c: 'Q2' }, 2: { a: 'R0', b: 'R1' } }),
        screen: { a: ['P0', 'Q0', 'R0', 'a3'], b: ['b0', 'Q1', 'R1', 'b3'], c: ['c0', 'Q2', 'c2', 'c3'] },
        rowsChange: true,
    },
    {
        id: 'PT24_typesBlank',
        title: '各型別之欄(文字、數字、日期、日期字串、布林、物件)貼入空白儲存格:一律寫入空字串, 不轉型',
        sel: '#p6',
        text: '\t\t\t\t\t\n',
        start: [0, 's'],
        optRows: [{ s: '', n: '', d: '', ds: '', k: '', o: '' }, { s: 's1', n: 2.5, d: '2026-01-02T00:00:00.000Z', ds: '2026-01-11', k: false, o: { v: 1 } }],
        screen: { s: ['', 's1'], n: ['', '2.5'], d: ['', '"2026-01-02T00:00:00.000Z"'], ds: ['', '2026-01-11'], k: ['', 'false'], o: ['', '{"v":1}'] },
        rowsChange: true,
    },
    {
        id: 'PT25_editorOpen',
        title: '單擊後編輯器開啟中直接貼上首欄空白之資料:首欄清為空白, 不留下編輯器收到之文字',
        sel: '#p5',
        text: '\tP1\n\tQ1\n',
        start: [0, 'a'],
        leaveEditor: false,
        optRows: p5Rows({ 0: { a: '', b: 'P1' }, 1: { a: '', b: 'Q1' } }),
        screen: { a: ['', '', 'a2', 'a3'], b: ['P1', 'Q1', 'b2', 'b3'], c: ['c0', 'c1', 'c2', 'c3'] },
        rowsChange: true,
    },
    {
        id: 'PT26_tooManyRows',
        title: '自第 2 列貼上 3 列(檔尾一個列分隔):超出表格之列不貼, 表格列數不變',
        sel: '#p5',
        text: 'P0\r\nQ0\r\nR0\r\n',
        start: [2, 'c'],
        optRows: p5Rows({ 2: { c: 'P0' }, 3: { c: 'Q0' } }),
        screen: { a: ['a0', 'a1', 'a2', 'a3'], b: ['b0', 'b1', 'b2', 'b3'], c: ['c0', 'c1', 'P0', 'Q0'] },
        rowsChange: true,
    },
    {
        id: 'PT27_tailOneSep',
        title: '檔尾恰一個列分隔(Excel 複製儲存格所得)不算一列:其下一列不被清為空白',
        sel: '#p5',
        text: 'P0\tP1\r\nQ0\tQ1\r\n',
        start: [0, 'a'],
        optRows: p5Rows({ 0: { a: 'P0', b: 'P1' }, 1: { a: 'Q0', b: 'Q1' } }),
        screen: { a: ['P0', 'Q0', 'a2', 'a3'], b: ['P1', 'Q1', 'b2', 'b3'], c: ['c0', 'c1', 'c2', 'c3'] },
        rowsChange: true,
    },
]

describe('e2e-pasteText:使用者貼上(Ctrl+V)', function() {
    let ctx = null
    let fpDist = null

    before(async function() {
        this.timeout(BUILD_TIMEOUT)
        fpDist = await buildSrcDist(tmp.dir)
    })

    after(function() {
        tmp.clean()
    })

    beforeEach(async function() {
        ctx = await openPage(pageUrl('pasteText.html'), { minCells: 20, fpDist })
        //setup: 授權頁面讀寫(headless 瀏覽器之)剪貼簿
        await ctx.page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
        }
        ctx = null
    })

    for (let c of cases) {
        it(`${c.id} ${c.title}`, async function() {
            let { page } = ctx
            let key = c.sel.slice(1)
            //宿主頁含多張表, 開頁之等待不保證目標表已渲染, 故先等目標表靜止
            await waitGridIdle(page, { scope: c.sel })
            if (c.pre) {
                await pre[c.pre](page, c.sel)
                await waitGridIdle(page, { scope: c.sel })
            }
            //貼上前之畫面操作不得有錯
            assertNoErrors(ctx)

            //act: 真滑鼠單擊起點格 + 真鍵盤 Ctrl+V
            await pasteByKeyboard(page, c.sel, c.text, c.start[0], c.start[1], { leaveEditor: c.leaveEditor !== false })

            //assert: 等宿主 opt.rows 達預期終態, 靜止後再確認未有後續變動
            await waitRows(page, key, c.optRows)
            await waitGridIdle(page, { scope: c.sel })
            assert.deepStrictEqual(await hostRows(page, key), c.optRows, '宿主之 opt.rows')
            assert.deepStrictEqual(await nowRows(page, key), c.optRows, '元件之數據')
            //使用者看得到的結果: 畫面各欄儲存格文字
            for (let col of Object.keys(c.screen)) {
                assert.deepStrictEqual(await columnTexts(page, c.sel, col), c.screen[col], `畫面 ${col} 欄`)
            }
            //使用端收到的結果: opt.rowsChange 最後一次送出之 rows
            if (c.rowsChange) {
                let rc = await page.evaluate((k) => window.__rc[k], key)
                assert.ok(rc.length > 0, '應觸發 rowsChange')
                assert.deepStrictEqual(JSON.parse(rc[rc.length - 1]), c.optRows, 'opt.rowsChange 送出之 rows')
            }
            assertNoErrors(ctx)
        })
    }

    it('PT28_blockedPaste 宿主攔下 paste 事件之 Ctrl+V 不貼上前一次之內容, 解除攔截後照常貼上', async function() {
        let { page } = ctx
        let sel = '#p5'
        await waitGridIdle(page, { scope: sel })

        //act: 先貼一次; 宿主攔下後於第 1 列再按 Ctrl+V; 解除後於第 3 列貼上另一內容(後者完成即表示前者之處理已結束)
        await pasteByKeyboard(page, sel, 'X0', 0, 'a')
        await waitRows(page, 'p5', p5Rows({ 0: { a: 'X0' } }))
        await waitGridIdle(page, { scope: sel })
        await page.evaluate(() => {
            window.__block = (e) => {
                window.__nBlock = (window.__nBlock || 0) + 1
                e.stopImmediatePropagation()
            }
            window.addEventListener('paste', window.__block, true)
        })
        await pasteByKeyboard(page, sel, 'X1', 1, 'a')
        await waitUntilExist(page, '宿主攔下 paste 事件', () => window.__nBlock > 0, { timeout: 10000 })
        assert.deepStrictEqual(await page.evaluate(() => {
            window.removeEventListener('paste', window.__block, true)
            return window.__nBlock
        }), 1, '宿主攔下一次')
        await pasteByKeyboard(page, sel, 'X3', 3, 'a')

        //assert: 第 1 列不變
        await waitRows(page, 'p5', p5Rows({ 0: { a: 'X0' }, 3: { a: 'X3' } }))
        await waitGridIdle(page, { scope: sel })
        assert.deepStrictEqual(await columnTexts(page, sel, 'a'), ['X0', 'a1', 'a2', 'X3'], '畫面 a 欄')
        assertNoErrors(ctx)
    })

})
