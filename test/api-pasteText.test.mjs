//公開方法 pasteText(text, 畫面列索引, 欄 key)之契約(規則帳本 R13: 列依畫面列序、略過隱藏欄與不可編輯欄)
//層級: api-(以程式呼叫元件公開方法, 不經使用者貼上動作; ag-grid 需真瀏覽器之 DOM, 故於 Playwright 頁面內執行)
//呼叫方式同官方範例 ex-pasteText: 宿主頁(test/pages/pasteTextApi.html)按鈕之處理函數呼叫 comp.pasteText(text, 列索引, 欄 key), 測試以 runHostCase 真點擊該按鈕取得結果
//使用者按 Ctrl+V 貼上之真實操作(真滑鼠點擊儲存格 + 真鍵盤)見 e2e-pasteText.test.mjs(PT1–PT4)與 e2e-pasteEditable.test.mjs
//每格: ①開宿主頁(p1 一般、p2 供排序、p3 之 b 隱藏、p4 之 b 不可編輯) ②部分案例先以 grid API 排序(setup) ③點宿主按鈕以元件方法貼上 Tab 分隔之文字
//④比對畫面儲存格文字、元件之數據與宿主 opt.rows ⑤副作用: 宿主 opt.rows 被改寫(每格新頁面, 無殘留)
//未涵蓋: 固定欄之貼上規則,記於規則帳本 R13 為未驗
import assert from 'assert'
import { openPage, pageUrl, runHostCase, columnTexts, waitColumnTexts, assertNoErrors } from './tools/e2e-setup.mjs'
import { waitGridIdle } from './tools/e2eLib.mjs'

//前置狀態(setup)
let pre = {
    PA2_sorted: (page) => page.evaluate(() => window.__vm.$refs.p2.getApi().applyColumnState({ state: [{ colId: 'c', sort: 'desc' }] })),
}

//每格: [代號, 說明, 表格, 預期畫面各欄文字(依畫面列序), 預期元件數據]
let cases = [
    ['PA1_plain', '自第 0 列 a 欄貼上 2×2:依序寫入 a、b 兩欄兩列', '#p1',
        { a: ['1', '3'], b: ['2', '4'], c: ['c0', 'c1'] },
        [{ a: '1', b: '2', c: 'c0' }, { a: '3', b: '4', c: 'c1' }]],
    ['PA2_sorted', '依 c 降冪排序後自畫面第 0 列貼上:寫入畫面上第 0 列(原第 1 列)', '#p2',
        { a: ['9', 'a0'], b: ['b1', 'b0'], c: ['c1', 'c0'] },
        [{ a: 'a0', b: 'b0', c: 'c0' }, { a: '9', b: 'b1', c: 'c1' }]],
    ['PA3_hiddenCol', 'b 隱藏時貼上 2 欄:略過 b,寫入 a、c', '#p3',
        { a: ['1', 'a1'], c: ['2', 'c1'] },
        [{ a: '1', b: 'b0', c: '2' }, { a: 'a1', b: 'b1', c: 'c1' }]],
    ['PA4_readonlyCol', 'b 不可編輯時貼上 3 欄:b 不變,a、c 依位置寫入', '#p4',
        { a: ['1', 'a1'], b: ['b0', 'b1'], c: ['3', 'c1'] },
        [{ a: '1', b: 'b0', c: '3' }, { a: 'a1', b: 'b1', c: 'c1' }]],
    ['PA9_noStart', '未給起點列與起點欄時自首列首欄貼上', '#p1',
        { a: ['1', '3'], b: ['2', '4'], c: ['c0', 'c1'] },
        [{ a: '1', b: '2', c: 'c0' }, { a: '3', b: '4', c: 'c1' }]],
]

describe('api-pasteText:公開方法 pasteText 之契約', function() {
    let ctx = null

    beforeEach(async function() {
        ctx = await openPage(pageUrl('pasteTextApi.html'), { minCells: 20 })
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
        }
        ctx = null
    })

    for (let [id, title, sel, screen, now] of cases) {
        it(`${id} ${title}`, async function() {
            if (pre[id]) {
                await pre[id](ctx.page)
                await waitGridIdle(ctx.page, { scope: sel })
            }
            let r = await runHostCase(ctx, id)
            assert.ok(!r.out.threw, `不應拋錯: ${r.out.err}`)
            assert.deepStrictEqual(r.out.now, now, '元件之數據')
            assert.deepStrictEqual(r.out.optRows, now, '宿主之 opt.rows 同步更新')
            await waitGridIdle(ctx.page, { scope: sel })
            for (let col of Object.keys(screen)) {
                assert.deepStrictEqual(await columnTexts(ctx.page, sel, col), screen[col], `畫面 ${col} 欄`)
            }
            assertNoErrors(ctx)
        })
    }

    //起點列為整數字串者同其數值(R13): 2×1 之文字自第 1 列貼上, 只寫入第 1 列(第 2 列超出表格)
    for (let ri of [1, '1', '01']) {
        it(`PA11_rowText 起點列為 ${JSON.stringify(ri)}:自第 1 列貼上`, async function() {
            let { page } = ctx
            await waitGridIdle(page, { scope: '#p1' })
            await page.evaluate((ri) => window.__vm.$refs.p1.pasteText('x\ny', ri, 'a'), ri)
            await waitColumnTexts(page, '#p1', 'a', ['a0', 'x'])
            assert.deepStrictEqual(await page.evaluate(() => window.__vm.opt1.rows.map((r) => r.a)), ['a0', 'x'], '宿主之 opt.rows')
            assertNoErrors(ctx)
        })
    }

    //沒有可寫入之儲存格: 不更新表格, 亦不把宿主剛換之 opt.rows 蓋回舊值
    //起點列非非負整數者無對應之列, 同起點欄不存在(R13)
    let noWrites = [
        ...[-1, '-1', 0.5, '0.5', '', ' ', true, false, 'x', NaN, Infinity, 1e20, [], [0], {}].map((ri) => {
            let show = typeof ri === 'string' || typeof ri === 'object' ? JSON.stringify(ri) : String(ri)
            return [`PA12_badRow(${show})`, `起點列為 ${show} `, 'x', ri, 'a']
        }),
        ['PA5_emptyText', '文字為空', '', 0, 'a'],
        ['PA6_notString', '文字非字串', 123, 0, 'a'],
        ['PA7_readonly', '所對之儲存格皆不可編輯', 'x', 0, 'b'],
        ['PA8_outOfRows', '起點超出表格', 'x', 9, 'a'],
        ['PA10_unknownCol', '起點欄不存在', 'x', 0, 'zz'],
    ]
    for (let [id, title, text, ri, col] of noWrites) {
        it(`${id} ${title}時不變更: 宿主同一刻換上之 opt.rows 照常生效`, async function() {
            let { page } = ctx
            await waitGridIdle(page, { scope: '#p4' })
            let same = await page.evaluate(([text, ri, col]) => {
                let vm = window.__vm
                let rows = [{ a: 'n0', b: 'm0', c: 'k0' }, { a: 'n1', b: 'm1', c: 'k1' }]
                vm.opt4.rows = rows
                vm.$refs.p4.pasteText(text, ri, col)
                return vm.opt4.rows === rows
            }, [text, ri, col])
            assert.ok(same, '宿主之 opt.rows 未被改動')
            await waitColumnTexts(page, '#p4', 'a', ['n0', 'n1'])
            assert.deepStrictEqual(await columnTexts(page, '#p4', 'b'), ['m0', 'm1'], '畫面 b 欄')
            assertNoErrors(ctx)
        })
    }

})
