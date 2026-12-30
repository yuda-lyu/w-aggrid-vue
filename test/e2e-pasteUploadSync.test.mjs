//貼上之範圍與上傳完成之時點(規則帳本 R13、R17): 只採用發生於本表格內之貼上; Cmd+V 同 Ctrl+V; uploadData 完成時表格與元件數據皆已為新列
//使用者路徑: ①開宿主頁 mount.html ②真鍵盤貼上, 或經選檔視窗上傳 ③看儲存格文字與宿主 opt.rows
//Cmd 鍵之貼上: 非 macOS 之瀏覽器按 Meta+V 不發出貼上事件, 故以既有之貼上內容加合成 keydown 事件驗其入口(L5)
//受測之元件由 before 自現行 src 打包(test/tools/srcDist.mjs), 不依賴 dist/ 已重建
import assert from 'assert/strict'
import { useTmpDir, writeXlsx, assertNoErrors } from './tools/e2e-setup.mjs'
import { waitUntilExist, pollUntil } from './tools/e2eLib.mjs'
import { buildSrcDist, BUILD_TIMEOUT } from './tools/srcDist.mjs'
import { openMount, gridCells, waitCells, clickCell, setClipboard, frames } from './tools/mountLib.mjs'

let tmp = useTmpDir('e2e-pasteUploadSync')

describe('e2e-pasteUploadSync:貼上範圍與上傳完成時點(R13、R17)', function() {
    let ctx = null
    let fpDist = null
    let fp = null

    before(async function() {
        this.timeout(BUILD_TIMEOUT)
        tmp.make()
        fpDist = await buildSrcDist(tmp.file('dist'))
        fp = await writeXlsx(tmp.file('up.xlsx'), [['a', 'b'], ['n1', 'm1'], ['n2', 'm2']])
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

    let cfgPaste = () => [
        { id: 'g1', opt: { keys: ['a', 'b'], defHeadFilterType: 'text', kpCellEditable: { b: true }, rows: [{ a: '1', b: '2' }] } },
        { id: 'g2', opt: { keys: ['a'], defHeadFilterType: 'text', defCellEditable: true, rows: [{ a: '9' }] } },
    ]
    let pasted = (page) => page.evaluate(() => [window.__g('g1').dataPasted, window.__g('g2').dataPasted])

    it('PS1 於表格外之輸入框貼上, 各表格皆不採用', async function() {
        let page = await open(cfgPaste)
        await setClipboard(page, 'out')
        await page.locator('#outside').click()
        await page.keyboard.press('Control+V')
        await waitUntilExist(page, '輸入框收到貼上', () => document.querySelector('#outside').value === 'out', { timeout: 5000 })
        assert.deepEqual(await pasted(page), ['', ''])
        assert.deepEqual(await gridCells(page, 'g1'), [['1', '2']])
        assert.deepEqual(await gridCells(page, 'g2'), [['9']])
        assertNoErrors(ctx)
    })

    it('PS2 於某表格貼上只影響該表格', async function() {
        let page = await open(cfgPaste)
        await setClipboard(page, 'x\ty')
        await clickCell(page, 'g1', 0, 0)
        await page.keyboard.press('Control+V')
        await waitCells(page, 'g1', [['1', 'y']])
        await frames(page)
        assert.equal((await pasted(page))[1], '')
        assert.deepEqual(await gridCells(page, 'g2'), [['9']])
        await clickCell(page, 'g2', 0, 0)
        await page.keyboard.press('Control+V')
        await waitCells(page, 'g2', [['x']])
        assert.deepEqual(await gridCells(page, 'g1'), [['1', 'y']])
        assertNoErrors(ctx)
    })

    it('PS3 儲存格編輯器內之貼上文字只由本表格採用', async function() {
        let page = await open(cfgPaste)
        await setClipboard(page, 'in-editor')
        await page.locator('#g2 .ag-center-cols-container .ag-cell').first().click()
        await waitUntilExist(page, '編輯器開啟', () => !!document.querySelector('#g2 .ag-cell-inline-editing input'), { timeout: 5000 })
        let r = await page.evaluate(() => {
            //直接對編輯器派發貼上事件, 只驗採用之範圍
            let dt = new DataTransfer()
            dt.setData('text/plain', 'in-editor')
            document.querySelector('#g2 .ag-cell-inline-editing input').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, composed: true }))
            return [window.__g('g1').dataPasted, window.__g('g2').dataPasted]
        })
        assert.deepEqual(r, ['', 'in-editor'])
    })

    it('PS4 Cmd+V 與 Ctrl+V 皆貼上, 同時按 Alt 或 Shift 者結果與只按 Ctrl 相同規則', async function() {
        let page = await open(cfgPaste)
        await clickCell(page, 'g1', 0, 0)
        for (let [text, mod] of [['m', { metaKey: true }], ['c', { ctrlKey: true }]]) {
            await page.evaluate(({ text, mod }) => {
                window.__g('g1').dataPasted = `x\t${text}`
                document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'v', code: 'KeyV', bubbles: true, cancelable: true, ...mod }))
            }, { text, mod })
            await waitCells(page, 'g1', [['1', text]])
        }
        //對照: 未按 Cmd、Ctrl 者不貼上
        await page.evaluate(() => {
            window.__g('g1').dataPasted = 'x\tno'
            document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'v', code: 'KeyV', bubbles: true, cancelable: true }))
        })
        await page.waitForTimeout(300)
        assert.deepEqual((await gridCells(page, 'g1'))[0][1] === 'no', false)
    })

    //upload, 經選檔視窗上傳, 完成當下(同一微任務)即執行 act, 回傳其結果
    let upload = async (page, act, opt = {}) => {
        let [fc] = await Promise.all([page.waitForEvent('filechooser'), page.evaluate(({ act, opt }) => {
            window.__out = null
            window.__ord = []
            let fun = new Function(`return (${act})`)() // eslint-disable-line no-new-func
            let g = window.__g('g1')
            window.__opt = window.__raw.g1 || window.__vm.gs[0].opt
            g.uploadData(opt).then((rows) => {
                window.__ord.push('resolve')
                window.__out = fun(g, rows)
            }).catch((err) => {
                window.__out = `ERR ${err.message || JSON.stringify(err)}`
            })
        }, { act: act.toString(), opt })])
        await fc.setFiles(fp)
        await waitUntilExist(page, '上傳完成', () => window.__out !== null, { timeout: 20000 })
        return page.evaluate(() => window.__out)
    }

    //opt 為響應式與非響應式(父層以計算屬性等給予)各驗一次
    for (let raw of [false, true]) {
        let kind = raw ? '非響應式 opt' : '響應式 opt'
        let cfg = raw
            ? () => [{ id: 'g1', raw: true, opt: { keys: ['a', 'b'], defHeadFilterType: 'text', defCellEditable: true, rows: [{ a: 'old', b: 'old' }] } }]
            : () => [{ id: 'g1', opt: { keys: ['a', 'b'], defHeadFilterType: 'text', defCellEditable: true, rows: [{ a: 'old', b: 'old' }] } }]
        let N = [{ a: 'n1', b: 'm1' }, { a: 'n2', b: 'm2' }]

        it(`PS5 ${kind}: 上傳完成當下, 回傳值、opt.rows、getNowData、下載皆為新列`, async function() {
            let page = await open(cfg)
            let r = await upload(page, (g, rows) => JSON.parse(JSON.stringify({
                same: rows === window.__opt.rows,
                rows,
                now: g.getNowData(),
                data: g.downloadData({ fileName: 'a.xlsx' }),
                shown: g.downloadDisplayData({ fileName: 'b.xlsx' }),
            })))
            let mat = [['a', 'b'], ['n1', 'm1'], ['n2', 'm2']]
            assert.deepEqual(r, { same: true, rows: N, now: N, data: mat, shown: mat })
            await waitCells(page, 'g1', [['n1', 'm1'], ['n2', 'm2']])
            assertNoErrors(ctx)
        })

        it(`PS6 ${kind}: 上傳完成當下貼上, 寫入新列且不回復成上傳前之列`, async function() {
            let page = await open(cfg)
            await upload(page, (g) => {
                g.pasteText('P', 1, 'b')
                return 'ok'
            })
            await waitCells(page, 'g1', [['n1', 'm1'], ['n2', 'P']])
            assert.deepEqual(await page.evaluate(() => JSON.parse(JSON.stringify(window.__opt.rows))), [N[0], { a: 'n2', b: 'P' }])
            assertNoErrors(ctx)
        })

        it(`PS7 ${kind}: 連續附加上傳, 每次皆接在前一次之後`, async function() {
            let page = await open(cfg)
            await upload(page, (g, rows) => rows.length, { uploadMode: 'append' })
            let n = await upload(page, (g, rows) => rows.length, { uploadMode: 'append' })
            assert.equal(n, 5)
            await waitCells(page, 'g1', [['old', 'old'], ['n1', 'm1'], ['n2', 'm2'], ['n1', 'm1'], ['n2', 'm2']])
            assertNoErrors(ctx)
        })
    }

    it('PS8 選檔期間元件已銷毀者仍完成並寫入呼叫端之 opt.rows, 無錯誤', async function() {
        let page = await open(() => [{ id: 'g1', opt: { keys: ['a', 'b'], defHeadFilterType: 'text', rows: [{ a: 'old', b: 'old' }] } }])
        let [fc] = await Promise.all([page.waitForEvent('filechooser'), page.evaluate(() => {
            window.__out = null
            window.__opt = window.__vm.gs[0].opt
            window.__g('g1').uploadData().then((rows) => {
                window.__out = JSON.parse(JSON.stringify([rows, window.__opt.rows]))
            }, (err) => {
                window.__out = `ERR ${JSON.stringify(err)}`
            })
            window.__vm.gs = []
        })])
        await fc.setFiles(fp)
        await waitUntilExist(page, '上傳完成', () => window.__out !== null, { timeout: 20000 })
        let N = [{ a: 'n1', b: 'm1' }, { a: 'n2', b: 'm2' }]
        assert.deepEqual(await page.evaluate(() => window.__out), [N, N])
        assertNoErrors(ctx)
    })

    it('PS9 上傳後 rowsChange 觸發一次, 送出之列為新列', async function() {
        let page = await open(() => [{ id: 'g1', opt: { keys: ['a', 'b'], defHeadFilterType: 'text', rows: [{ a: 'old', b: 'old' }], rowsChange: (rows) => window.__ord && window.__ord.push(rows.length) } }])
        await upload(page, () => 'ok')
        await page.waitForTimeout(400)
        assert.deepEqual(await page.evaluate(() => window.__ord), ['resolve', 2])
    })

    it('PS10 前一次尚未選檔即再次呼叫: 兩次各自完成, 依完成先後寫入', async function() {
        let page = await open(() => [{ id: 'g1', opt: { keys: ['a', 'b'], defHeadFilterType: 'text', rows: [{ a: 'old', b: 'old' }] } }])
        let fcs = []
        page.on('filechooser', (fc) => fcs.push(fc))
        //一次使用者操作只能開一個選檔視窗, 故分兩次呼叫
        for (let [name, uploadMode] of [['first', 'replace'], ['second', 'append']]) {
            let n = fcs.length
            await page.evaluate(({ name, uploadMode }) => {
                window.__done = window.__done || []
                window.__g('g1').uploadData({ uploadMode }).then((rows) => window.__done.push([name, rows.length]), (err) => window.__done.push([name, JSON.stringify(err)]))
            }, { name, uploadMode })
            await pollUntil(`${name} 之選檔視窗`, () => fcs.length === n + 1, { timeout: 10000, interval: 50 })
        }
        await fcs[1].setFiles(fp)
        await waitUntilExist(page, '第二次完成', () => window.__done.length === 1, { timeout: 20000 })
        await waitCells(page, 'g1', [['old', 'old'], ['n1', 'm1'], ['n2', 'm2']])
        await fcs[0].setFiles(fp)
        await waitUntilExist(page, '第一次完成', () => window.__done.length === 2, { timeout: 20000 })
        assert.deepEqual(await page.evaluate(() => window.__done), [['second', 3], ['first', 2]])
        await waitCells(page, 'g1', [['n1', 'm1'], ['n2', 'm2']])
        assertNoErrors(ctx)
    })

})
