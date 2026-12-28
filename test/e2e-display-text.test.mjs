//儲存格一律顯示為文字 4 項(規則帳本 R06): 資料值與格式化回傳值含標籤或實體時原樣顯示, 不解析為 HTML
//使用者路徑: ①開宿主頁(兩張表格: 無 slot、只給 cell-tooltip) ②看儲存格文字; 宿主更新數據後再看; 雙擊儲存格以真鍵盤輸入含標籤之文字並按 Enter
//③看到與資料相同之文字 ④真鍵盤輸入 ⑤比對文字與儲存格內之元素 ⑥無副作用
import assert from 'assert/strict'
import { openPage, pageUrl, columnTexts, waitColumnTexts, assertNoErrors } from './tools/e2e-setup.mjs'

let TEXTS = ['<b>a</b>', 'a & b &amp; c', '<hr class="x">c', '']
let FORMATTED = ['<i>x</i>', '<i>y</i>', '<i>z</i>', '<i></i>']

//innerTags, 儲存格內除包覆文字之 span 與 ag-grid 自身之 div 外之元素(文字被解析為 HTML 時才會出現)
async function innerTags(page, sel) {
    return page.evaluate((sel) => Array.from(document.querySelectorAll(`${sel} .ag-center-cols-container .ag-cell *`)).map((e) => e.tagName).filter((t) => t !== 'SPAN' && t !== 'DIV'), sel)
}

describe('e2e-display-text:儲存格一律顯示為文字', function() {
    let ctx = null

    beforeEach(async function() {
        ctx = await openPage(pageUrl('displayText.html'), { viewport: { width: 1200, height: 900 } })
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
        }
        ctx = null
    })

    let check = async (texts, formatted) => {
        for (let sel of ['#g1', '#g2']) {
            assert.deepEqual(await columnTexts(ctx.page, sel, 't'), texts, sel)
            assert.deepEqual(await columnTexts(ctx.page, sel, 'f'), formatted, sel)
            assert.deepEqual(await innerTags(ctx.page, sel), [], sel)
        }
        assertNoErrors(ctx)
    }

    it('DT1 資料值與格式化回傳值含標籤、實體者原樣顯示, 有無 cell-tooltip slot 皆同(R06)', async function() {
        await check(TEXTS, FORMATTED)
    })

    it('DT2 兩條路徑之儲存格內容 DOM 相同, 文字皆在單一 span 內(R06)', async function() {
        let doms = (sel) => ctx.page.evaluate((sel) => Array.from(document.querySelectorAll(`${sel} .ag-center-cols-container .ag-cell`)).map((e) => {
            return Array.from(e.querySelectorAll('span')).filter((s) => s.children.length === 0).map((s) => s.outerHTML).join('')
        }), sel)
        let r = await doms('#g1')
        assert.equal(r.length, 8)
        assert.equal(r[0], '<span>&lt;b&gt;a&lt;/b&gt;</span>')
        assert.deepEqual(r, await doms('#g2'))
    })

    it('DT3 宿主更新數據後仍原樣顯示(R06)', async function() {
        await ctx.page.evaluate(() => {
            for (let k of ['opt1', 'opt2']) {
                window.__vm[k].rows = [{ t: '<u>new</u>', f: '<s>' }]
            }
        })
        await waitColumnTexts(ctx.page, '#g1', 't', ['<u>new</u>'])
        await waitColumnTexts(ctx.page, '#g2', 't', ['<u>new</u>'])
        await check(['<u>new</u>'], ['<i><s></i>'])
    })

    it('DT4 於儲存格輸入含標籤之文字, 編輯後原樣顯示(R06)', async function() {
        let cell = ctx.page.locator('#g1 .ag-center-cols-container .ag-cell[col-id="t"]').first()
        await cell.dblclick()
        await ctx.page.keyboard.press('Control+A')
        await ctx.page.keyboard.type('<h1>e</h1>')
        await ctx.page.keyboard.press('Enter')
        await waitColumnTexts(ctx.page, '#g1', 't', ['<h1>e</h1>', ...TEXTS.slice(1)])
        assert.deepEqual(await innerTags(ctx.page, '#g1'), [])
        assertNoErrors(ctx)
    })

})
