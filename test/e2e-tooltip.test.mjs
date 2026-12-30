//cell-tooltip 與 head-tooltip 之提示(規則帳本 R34): 內容由各元素自己之監聽函數持有, 不用全域函數、不用共用之內容表、不寫行內事件屬性
//使用者路徑: ①開宿主頁 mount.html ②真滑鼠停留於儲存格或表頭 ③看提示內容 ④移開後提示消失
//受測之元件由 before 自現行 src 打包(test/tools/srcDist.mjs), 不依賴 dist/ 已重建
import assert from 'assert/strict'
import fs from 'fs'
import path from 'path'
import { pageUrl, testDir, useTmpDir, assertNoErrors } from './tools/e2e-setup.mjs'
import { waitUntilExist, waitGridIdle } from './tools/e2eLib.mjs'
import { buildSrcDist, BUILD_TIMEOUT } from './tools/srcDist.mjs'
import { openMount, waitCells, cellAt, editCell, waitEditor, frames } from './tools/mountLib.mjs'

let tmp = useTmpDir('e2e-tooltip')

describe('e2e-tooltip:提示內容由各元素持有(R34)', function() {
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

    //tips, 顯示中各提示之 slot 內容(提示外層為 wsemi domTooltip 之對齊用元素, 其內為宿主頁 slot 之根元素)
    let tips = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-tippy-root] .tippy-content')).map((e) => (e.querySelector(':scope > div > div') || e).innerHTML))
    let away = async (page) => {
        await page.mouse.move(1390, 890)
        await waitUntilExist(page, '提示消失', () => document.querySelectorAll('[data-tippy-root]').length === 0, { timeout: 5000 })
    }
    //hoverTip, 真滑鼠停留後等提示出現, 回傳全部提示之內容, 再移開並等提示消失
    let hoverTip = async (page, loc) => {
        await loc.hover()
        await waitUntilExist(page, '提示出現', () => document.querySelectorAll('[data-tippy-root] .tippy-content').length > 0, { timeout: 5000 })
        let r = await tips(page)
        await away(page)
        return r
    }
    let head = (page, id, n) => page.locator(`#${id} .ag-header-cell .ag-cell-label-container`).nth(n)

    let cfg = () => [
        { id: 'g1', opt: { keys: ['a', 'b'], defHeadFilterType: 'text', defCellEditable: true, rows: [{ a: 1, b: 2 }, { a: 3, b: 4 }] }, slots: { 'cell-tooltip': (p) => `<b>tip1-${p.value}</b>`, 'head-tooltip': (p) => `<i>head1-${p.key}</i>` } },
        { id: 'g2', opt: { keys: ['a', 'b'], defHeadFilterType: 'text', rows: [{ a: 1, b: 2 }] }, slots: { 'cell-tooltip': (p) => (p.value === 2 ? '' : `tip2-${p.value}`), 'head-tooltip': (p) => `head2-${p.key}` } },
    ]

    it('TT1 停留時顯示該格 slot 之內容, 移開即消失; 同頁兩個表格各自顯示自己之內容', async function() {
        let page = await open(cfg)
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g1', 0, 0)), ['<b>tip1-1</b>'])
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g1', 1, 1)), ['<b>tip1-4</b>'])
        assert.deepEqual(await hoverTip(page, head(page, 'g1', 1)), ['<i>head1-b</i>'])
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g2', 0, 0)), ['tip2-1'])
        assert.deepEqual(await hoverTip(page, head(page, 'g2', 0)), ['head2-a'])
        assertNoErrors(ctx)
    })

    it('TT2 slot 內容為空者不顯示提示', async function() {
        let page = await open(cfg)
        await cellAt(page, 'g2', 0, 1).hover()
        await page.waitForTimeout(600)
        assert.deepEqual(await tips(page), [])
        //對照: 同一表格之另一格會顯示
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g2', 0, 0)), ['tip2-1'])
    })

    it('TT3 不新增全域名稱, 元素上沒有行內事件屬性', async function() {
        //__names, 載入任何腳本前之全域名稱
        let before = () => {
            window.__names = Object.keys(window)
        }
        let page = await open(cfg, { before })
        //儲存格與表頭皆已畫出且提示確實可顯示後才檢查, 否則恆為 0
        await waitCells(page, 'g1', [['1', '2'], ['3', '4']])
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g1', 0, 0)), ['<b>tip1-1</b>'])
        assert.deepEqual(await hoverTip(page, head(page, 'g1', 0)), ['<i>head1-a</i>'])
        let r = await page.evaluate(() => ({
            names: Object.keys(window).filter((k) => window.__names.indexOf(k) < 0 && !/^__(names|cfg|ev|raw|vm|g)$/.test(k)).sort(),
            attrs: Array.from(document.querySelectorAll('body *')).filter((e) => Array.from(e.attributes).some((a) => /^on/.test(a.name))).length,
        }))
        assert.deepEqual(r, { names: ['Vue', 'w-aggrid-vue'], attrs: 0 })
    })

    it('TT4 頁面之內容安全政策禁止行內事件時, 提示照常顯示', async function() {
        let html = fs.readFileSync(path.join(testDir, 'pages', 'mount.html'), 'utf8')
        let body = html.replace('<meta charset="UTF-8" />', '<meta charset="UTF-8" /><meta http-equiv="Content-Security-Policy" content="script-src-attr \'none\'" />')
        assert.notEqual(body, html)
        fs.writeFileSync(tmp.file('csp.html'), body.replaceAll('../../', '../../../')) //test/_tmp/e2e-tooltip/ 較 test/pages/ 深一層
        let page = await open(cfg)
        await page.goto(new URL('../_tmp/e2e-tooltip/csp.html', pageUrl('mount.html')).href)
        await waitGridIdle(page, { minCells: 1, timeout: 30000 })
        //對照: 該頁之行內事件確實不執行
        await page.evaluate(() => {
            let e = document.createElement('i')
            e.setAttribute('onclick', 'window.__inline = 1')
            document.body.appendChild(e)
            e.click()
        })
        assert.equal(await page.evaluate(() => window.__inline), undefined)
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g1', 0, 0)), ['<b>tip1-1</b>'])
        assert.deepEqual(await hoverTip(page, head(page, 'g1', 0)), ['<i>head1-a</i>'])
    })

    it('TT5 同一頁面載入兩份套件時, 各自之提示皆為自己之內容', async function() {
        let page = await open(() => [{ id: 'g1', opt: { keys: ['a'], defHeadFilterType: 'text', rows: [{ a: 1 }] }, slots: { 'cell-tooltip': (p) => `first-${p.value}`, 'head-tooltip': () => 'first-head' } }])
        await page.addScriptTag({ url: new URL('../../dist/w-aggrid-vue.umd.js', pageUrl('mount.html')).href })
        await page.evaluate(() => {
            window.Vue.component('w-aggrid-vue2', window['w-aggrid-vue'])
            window.__vm.gs.push({ id: 'g2', comp: 'w-aggrid-vue2', opt: { keys: ['a'], defHeadFilterType: 'text', rows: [{ a: 2 }] }, slots: { 'cell-tooltip': (p) => `second-${p.value}`, 'head-tooltip': () => 'second-head' } })
        })
        await waitCells(page, 'g2', [['2']])
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g1', 0, 0)), ['first-1'])
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g2', 0, 0)), ['second-2'])
        assert.deepEqual(await hoverTip(page, head(page, 'g1', 0)), ['first-head'])
        assert.deepEqual(await hoverTip(page, head(page, 'g2', 0)), ['second-head'])
    })

    it('TT6 換列與編輯後提示為新值; 編輯中移入該格仍顯示提示', async function() {
        let page = await open(cfg)
        await page.evaluate(() => {
            window.__vm.gs[0].opt.rows = [{ a: 'new', b: 2 }, { a: 3, b: 4 }]
        })
        await waitCells(page, 'g1', [['new', '2'], ['3', '4']])
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g1', 0, 0)), ['<b>tip1-new</b>'])
        await editCell(page, 'g1', 1, 0, 'ed')
        await waitCells(page, 'g1', [['new', '2'], ['ed', '4']])
        await away(page)
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g1', 1, 0)), ['<b>tip1-ed</b>'])
        await cellAt(page, 'g1', 1, 1).dblclick()
        await waitEditor(page, 'g1')
        await away(page)
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g1', 1, 1)), ['<b>tip1-4</b>'])
        assertNoErrors(ctx)
    })

    //watchBinds, 記錄目前掛有 onmouseenter 監聽函數之元素(掛上即加入, 移除即刪除)
    let watchBinds = () => {
        let d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'onmouseenter')
        window.__binds = new Set()
        Object.defineProperty(HTMLElement.prototype, 'onmouseenter', {
            configurable: true,
            enumerable: true,
            get: d.get,
            set: function(f) {
                d.set.call(this, f)
                if (f) {
                    window.__binds.add(this)
                }
                else {
                    window.__binds.delete(this)
                }
            },
        })
    }

    it('TT7 反覆換列 200 次, 掛有提示之元素數不增加且皆在畫面上; 銷毀後為 0', async function() {
        let page = await open(cfg, { before: watchBinds })
        let count = () => page.evaluate(() => [window.__binds.size, Array.from(window.__binds).filter((e) => !e.isConnected).length])
        //g1 之 4 格與 2 個表頭, g2 之 1 格(另一格內容為空)與 2 個表頭
        assert.deepEqual(await count(), [9, 0])
        await page.evaluate(async () => {
            for (let i = 0; i < 200; i++) {
                window.__vm.gs[0].opt.rows = [{ a: `r${i}`, b: 2 }, { a: 3, b: `s${i}` }]
                await window.__vm.$nextTick()
                await new Promise((resolve) => setTimeout(resolve, 0))
            }
        })
        await waitCells(page, 'g1', [['r199', '2'], ['3', 's199']])
        await waitUntilExist(page, '掛有提示之元素數回到 9', () => window.__binds.size === 9, { timeout: 5000 }).catch(() => null)
        assert.deepEqual(await count(), [9, 0])
        await page.evaluate(() => {
            window.__vm.gs = []
        })
        await waitUntilExist(page, '銷毀後掛有提示之元素數為 0', () => window.__binds.size === 0, { timeout: 5000 }).catch(() => null)
        assert.deepEqual(await count(), [0, 0])
    })

    it('TT8 提示顯示中換掉該列、隱藏該欄或銷毀表格, 提示一併收起', async function() {
        let cases = {
            '換成空表': () => {
                window.__vm.gs[0].opt.rows = []
            },
            '隱藏該欄': () => window.__g('g1').showKeys(['b']),
            '銷毀表格': () => {
                window.__vm.gs = []
            },
        }
        for (let [name, act] of Object.entries(cases)) {
            let page = await open(cfg)
            await cellAt(page, 'g1', 0, 0).hover()
            await waitUntilExist(page, '提示出現', () => document.querySelectorAll('[data-tippy-root]').length === 1, { timeout: 5000 })
            await page.evaluate(act)
            await waitUntilExist(page, `${name}後提示收起`, () => document.querySelectorAll('[data-tippy-root]').length === 0, { timeout: 5000 })
            await frames(page)
            assert.deepEqual(await tips(page), [], name)
            await ctx.close()
        }
        ctx = null
    })

    it('TT9 提示 slot 內之組件於取得內容後即銷毀, 不殘留', async function() {
        let page = await open(() => [{ id: 'g0', opt: { keys: ['a'], defHeadFilterType: 'text', rows: [{ a: 0 }] } }])
        await page.evaluate(() => {
            window.__life = [0, 0]
            window.Vue.component('tip-inner', {
                render: (h) => h('div', 'inner'),
                created: () => {
                    window.__life[0] += 1
                },
                destroyed: () => {
                    window.__life[1] += 1
                },
            })
            window.Vue.component('tip-wrap', {
                props: ['opt'],
                render: function(h) {
                    let slot = () => [h('tip-inner')]
                    return h('w-aggrid-vue', { props: { opt: this.opt }, scopedSlots: { 'cell-tooltip': slot, 'head-tooltip': slot } })
                },
            })
            window.__vm.gs.push({ id: 'g1', comp: 'tip-wrap', opt: { keys: ['a'], defHeadFilterType: 'text', rows: [{ a: 1 }] } })
        })
        await waitCells(page, 'g1', [['1']])
        assert.deepEqual(await hoverTip(page, cellAt(page, 'g1', 0, 0)), ['inner'])
        assert.deepEqual(await hoverTip(page, head(page, 'g1', 0)), ['inner'])
        let [n, d] = await page.evaluate(() => window.__life)
        assert.ok(n >= 2, `建立 ${n}`)
        assert.equal(d, n)
        assertNoErrors(ctx)
    })

})
