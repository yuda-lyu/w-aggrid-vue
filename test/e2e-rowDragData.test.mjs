//列拖曳(kpRowDrag)寫回 opt.rows 時不得蓋掉拖曳期間之資料變更(規則帳本 R23 規則 8; 原已知限制①②③)
//規則(主控裁示): 寫回以「寫回當下之 opt.rows」(cur, 於 rowDragEnd/rowDragLeave 回呼之後讀取)為基準, 只依 ag-grid 之列序(full)重排兩邊共有之列(同一列物件):
//  結果=cur 之複本, 共有列所占之各位置依 full 之次序重新填入, 使用端新增之列(非共有列)留在原位置, 已自 cur 移除之列不復原;
//  被拖曳之列已不在 cur(使用端刪除該列或整批換成新物件)時不寫回、不觸發 rowDragChange(rowDragEnd/rowDragLeave 照常觸發);
//  rowDragChange 之 rows 為寫回後列序依「當下之 opt.keys」之投影, indTo 為被拖曳之列於寫回後陣列之位置(兩邊完全相同時等於 ag-grid 顯示位置, 同修前)
//寫回情形表(拖曳期間之資料變更 × 終止路徑 End/Leave, 共 13 × 2 = 26 格; 每格一案, 代號 RW<情形>_<end|leave>):
//  RW1 拖曳中 opt.rows 換成「原列物件 + 新增一列」之新陣列 / RW2 拖曳中就地 push / RW3 拖曳中就地移除非被拖曳列 / RW4 拖曳中就地移除被拖曳列 /
//  RW5 終止回呼內 opt.rows 換成「原列物件 + 新增一列」之新陣列 / RW6 終止回呼內就地 push / RW7 終止回呼內移除非被拖曳列(新陣列) / RW8 終止回呼內移除被拖曳列(新陣列) /
//  RW9 終止回呼內 opt.rows 換成全新物件 / RW10 終止回呼內使用端自行寫入已排好之陣列(含新增列) / RW11 終止回呼內改 opt.keys /
//  RW12 終止回呼內改 opt.keys 為含巢狀物件欄, 且 rowDragChange 內修改其 rows 之巢狀值(rows 須為深複本, opt.rows 不受影響) /
//  RW13 終止回呼內就地清空 opt.keys(使其無效; rows 沿用回呼前採用之 keys)
//每案之使用者路徑(6 步): ①開宿主頁 test/pages/rowDragData.html(5 列, a 欄可拖曳排序) ②真滑鼠按住第 0 列 a 欄把手 ③移動(End: 到第 2 列之位置; Leave: 到末列後移出表格)
//  ④[RW1~4]拖曳途中由宿主執行改動(真滑鼠按住中無法另行操作)⑤放開滑鼠(Leave 於移出表格之當下即觸發)[RW5~11 之改動於終止回呼內執行]
//  ⑥觀察: opt.rows 內各列之物件身分與次序、列數、rowDragChange 之次數與引數、畫面列序、rowsChange 與 ag-grid 載入數據之次數、console 與 pageerror
//標準圖: 本套件未產製標準圖(規則帳本 7.4/9, 待使用者裁示), 本檔不新增; 視覺面以畫面 a 欄文字之語意斷言代替
import assert from 'assert'
import { openPage, pageUrl, waitColumnTexts, assertNoErrors, useTmpDir } from './tools/e2e-setup.mjs'
import { waitGridIdle, waitUntilExist } from './tools/e2eLib.mjs'
import { dragRow } from './tools/dragLib.mjs'

let tmp = useTmpDir('e2e-rowDragData')

//標籤對欄位值: R<i>、c<i>(複製列)之 a=a<i>、b=b<i>; N(新增列)之 a=aN、b=bN
let aOf = (lab) => (lab === 'N' ? 'aN' : `a${lab.slice(1)}`)
let bOf = (lab) => (lab === 'N' ? 'bN' : `b${lab.slice(1)}`)
let projAB = (labs) => labs.map((l) => ({ a: aOf(l), b: bOf(l) }))
let projA = (labs) => labs.map((l) => ({ a: aOf(l) }))
//巢狀物件欄 o 之值: N(新增列)為 xN, 其餘 x<i>
let xOf = (lab) => (lab === 'N' ? 'xN' : `x${lab.slice(1)}`)
let projAO = (labs) => labs.map((l) => ({ a: aOf(l), o: { x: xOf(l) } }))
//R0(被拖曳之原列)之整列(含不在 keys 內之欄位)
let ROW0 = { a: 'a0', b: 'b0', k: 'p', note: 'n0', o: { x: 'x0' } }
//ag-grid 於拖曳後之列序: End=列 0 拖到第 2 列之位置; Leave=列 0 拖到末列後移出表格(移出表格下緣時 ag-grid 以末位置計)
let G = { end: ['R1', 'R2', 'R0', 'R3', 'R4'], leave: ['R1', 'R2', 'R3', 'R4', 'R0'] }
let ALL = ['R0', 'R1', 'R2', 'R3', 'R4']

//每情形: { id, title, where(mid 為拖曳途中, cb 為終止回呼內), act, 每終止路徑之預期 exp[kind] = { labels, change, rc } }
//  labels: 終態 opt.rows 之標籤序列; change: rowDragChange 次數; rc: rowsChange 與 ag-grid 載入數據各幾次(兩者須相等);
//  screen: 預期畫面 a 欄(null 為不斷言: 就地改動使主表與 opt.rows 不一致之既有限制); termRows: 終止回呼(rowDragEnd/Leave)收到之 rows 引數之標籤(預設為 G, 於回呼前取得)
let N = 'N'
let cases = [
    {
        id: 'RW1',
        where: 'mid',
        act: 'addRowNew',
        title: '拖曳途中宿主把 opt.rows 換成「原列物件 + 新增一列」之新陣列(ag-grid 隨之重新載入含新增列之數據)',
        exp: { end: { labels: null, change: null, rc: null }, leave: { labels: null, change: null, rc: null } },
    },
    {
        id: 'RW2',
        where: 'mid',
        act: 'push',
        title: '拖曳途中宿主就地 push 一列(ag-grid 以參照比對 rowData 不重新載入, 新增列不在 grid 節點內)',
        exp: {
            end: { labels: [...G.end, N], change: 1, rc: 1 },
            leave: { labels: [...G.leave, N], change: 1, rc: 1 },
        },
    },
    {
        id: 'RW3',
        where: 'mid',
        act: 'spliceR3',
        title: '拖曳途中宿主就地移除一列非被拖曳列(原列 3; grid 節點仍含該列, 不得復原)',
        exp: {
            end: { labels: G.end.filter((l) => l !== 'R3'), change: 1, rc: 1 },
            leave: { labels: G.leave.filter((l) => l !== 'R3'), change: 1, rc: 1 },
        },
    },
    {
        id: 'RW4',
        where: 'mid',
        act: 'spliceR0',
        title: '拖曳途中宿主就地移除被拖曳之列(原列 0): 不寫回、不觸發 rowDragChange, opt.rows 維持宿主之陣列(4 列、不含被拖曳列)',
        exp: {
            end: { labels: ['R1', 'R2', 'R3', 'R4'], change: 0, rc: 0, screen: null },
            leave: { labels: ['R1', 'R2', 'R3', 'R4'], change: 0, rc: 0, screen: null },
        },
    },
    {
        id: 'RW5',
        where: 'cb',
        act: 'addRowNew',
        title: '終止回呼內宿主把 opt.rows 換成「原列物件 + 新增一列」之新陣列: 新增列不得被蓋掉, 共有列依 grid 列序',
        exp: {
            end: { labels: [...G.end, N], change: 1, rc: 1 },
            leave: { labels: [...G.leave, N], change: 1, rc: 1 },
        },
    },
    {
        id: 'RW6',
        where: 'cb',
        act: 'push',
        title: '終止回呼內宿主就地 push 一列: 新增列不得被蓋掉',
        exp: {
            end: { labels: [...G.end, N], change: 1, rc: 1 },
            leave: { labels: [...G.leave, N], change: 1, rc: 1 },
        },
    },
    {
        id: 'RW7',
        where: 'cb',
        act: 'filterR3',
        title: '終止回呼內宿主把 opt.rows 換成不含原列 3 之新陣列: 已移除之列不得復原',
        exp: {
            end: { labels: G.end.filter((l) => l !== 'R3'), change: 1, rc: 1 },
            leave: { labels: G.leave.filter((l) => l !== 'R3'), change: 1, rc: 1 },
        },
    },
    {
        id: 'RW8',
        where: 'cb',
        act: 'filterR0',
        title: '終止回呼內宿主把 opt.rows 換成不含被拖曳列(原列 0)之新陣列: 不寫回、不觸發 rowDragChange, 被拖曳列不得復原',
        exp: {
            end: { labels: ['R1', 'R2', 'R3', 'R4'], change: 0, rc: 1 },
            leave: { labels: ['R1', 'R2', 'R3', 'R4'], change: 0, rc: 1 },
        },
    },
    {
        id: 'RW9',
        where: 'cb',
        act: 'cloneAll',
        title: '終止回呼內宿主把 opt.rows 整批換成全新物件(欄位值同、物件不同): 被拖曳列已不在 opt.rows, 不寫回、不觸發 rowDragChange, 宿主之新物件不得被舊物件蓋掉',
        exp: {
            end: { labels: ['c0', 'c1', 'c2', 'c3', 'c4'], change: 0, rc: 1 },
            leave: { labels: ['c0', 'c1', 'c2', 'c3', 'c4'], change: 0, rc: 1 },
        },
    },
    {
        id: 'RW10',
        where: 'cb',
        act: 'sortedWrite',
        title: '終止回呼內宿主自行寫入「已排好」之新陣列(同一批原列物件, 次序 R4、R3、N、R2、R1、R0, 含新增列 N): 共有列所占之位置依 grid 列序重填, 新增列 N 留在位置 2',
        exp: {
            end: { labels: ['R1', 'R2', N, 'R0', 'R3', 'R4'], change: 1, rc: 1 },
            leave: { labels: ['R1', 'R2', N, 'R3', 'R4', 'R0'], change: 1, rc: 1 },
        },
    },
    {
        id: 'RW11',
        where: 'cb',
        act: 'keysA',
        title: '終止回呼內宿主把 opt.keys 改為只有 a: rowDragChange 之 rows 依當下之 opt.keys 投影(只含 a), 終止回呼收到之 rows 仍為回呼前之投影(含 a、b)',
        keysA: true,
        exp: {
            end: { labels: G.end, change: 1, rc: 1 },
            leave: { labels: G.leave, change: 1, rc: 1 },
        },
    },
    {
        id: 'RW12',
        where: 'cb',
        act: 'keysAO',
        title: '終止回呼內宿主把 opt.keys 改為 a 與巢狀物件欄 o,且 rowDragChange 內修改其收到之 rows 之巢狀值: rows 為深複本(含 o),修改不得影響 opt.rows 之原列物件',
        keysAO: true,
        mutRows: true,
        exp: {
            end: { labels: G.end, change: 1, rc: 1 },
            leave: { labels: G.leave, change: 1, rc: 1 },
        },
    },
    {
        id: 'RW13',
        where: 'cb',
        act: 'keysClear',
        title: '終止回呼內宿主就地清空 opt.keys(splice(0),使其無效; 元件之 vo.keys 與 opt.keys 為同一陣列而一併被清空): rowDragChange 之 rows 沿用回呼前表格採用之 keys(a、b)之投影,不得為空陣列(外審 #2)',
        exp: {
            end: { labels: G.end, change: 1, rc: 1 },
            leave: { labels: G.leave, change: 1, rc: 1 },
        },
    },
]

let recs = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__rd)))
//labelsOf, 宿主 opt.rows 內各列之標籤(物件身分)
let labelsOf = (page) => page.evaluate(() => window.__vm.opt.d1.rows.map(window.__lab))
//settle, 讓 Vue 之更新與其觸發之 ag-grid 更新完成
let settle = (page) => page.evaluate(() => new Promise((resolve) => window.__vm.$nextTick(resolve)))

describe('e2e-rowDragData:列拖曳寫回不得蓋掉拖曳期間之資料變更', function() {
    let ctx = null

    before(function() {
        tmp.make()
    })

    after(function() {
        tmp.clean()
    })

    beforeEach(async function() {
        ctx = await openPage(pageUrl('rowDragData.html'), { minCells: 8, downloadsPath: tmp.dir })
        await waitGridIdle(ctx.page, { scope: '#d1' })
        await ctx.page.evaluate(() => window.__vm.attach())
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
        }
        ctx = null
    })

    for (let sc of cases) {
        for (let kind of ['end', 'leave']) {
            let ex = sc.exp[kind]
            it(`${sc.id}_${kind} ${kind === 'end' ? '表格內放開(rowDragEnd)' : '移出表格(rowDragLeave)'}: ${sc.title}`, async function() {
                let { page } = ctx
                //act: 真滑鼠拖曳列 0; 終止回呼內之改動(cb)預先指定, 拖曳途中之改動(mid)於 afterMove 由宿主執行
                if (sc.where === 'cb') {
                    await page.evaluate((a) => {
                        window.__act = a
                    }, sc.act)
                }
                if (sc.mutRows) {
                    await page.evaluate(() => {
                        window.__mutRows = true
                    })
                }
                let afterMove = null
                if (sc.where === 'mid') {
                    afterMove = async () => {
                        await page.evaluate((a) => window.__vm.act(a), sc.act)
                        await settle(page)
                        if (sc.id === 'RW1') {
                            await waitUntilExist(page, 'ag-grid 已載入 6 列', () => window.__vm.$refs.d1.getApi().getDisplayedRowCount() === 6, { timeout: 10000 })
                        }
                    }
                }
                if (kind === 'end') {
                    await dragRow(page, '#d1', 0, 2, { afterMove })
                }
                else {
                    await dragRow(page, '#d1', 0, 4, { outside: true, afterMove })
                }
                //終止回呼觸發為放開之訊號, 其後待靜止再確認未有後續變動
                await waitUntilExist(page, '終止回呼已觸發', (k) => window.__rd[k].length >= 1, { timeout: 10000, arg: kind })
                await page.waitForTimeout(700)
                await waitGridIdle(page, { scope: '#d1' })
                await page.waitForTimeout(300)
                let rd = await recs(page)
                let labs = await labelsOf(page)

                //終止回呼(rowDragEnd/Leave)恰 1 次, 另一路徑 0 次(確走該路徑)
                assert.strictEqual(rd[kind].length, 1, `${kind} 回呼次數`)
                assert.strictEqual(rd[kind === 'end' ? 'leave' : 'end'].length, 0, '另一終止路徑回呼 0 次')

                if (sc.id === 'RW1') {
                    //拖曳途中 grid 已重新載入(宿主換成含新增列之新陣列): 舊拖曳節點已被銷毀, ag-grid 31.3.4 對它仍回報過時之 rowIndex(實測 End 為 2、Leave 為 5, 各 3 次皆同; 升 ag-grid 須重驗本案)
                    //前提: 終止事件之 ind 異於 indFrom(0), 故 indFrom !== indTo 之閘門通過(寫回與 rowDragChange 由此而來; 前提不成立時本案須改寫, 不是產品缺陷)
                    assert.notStrictEqual(rd[kind][0].indTo, 0, `前提: 終止事件回報之 ind 為過時之非 0 值(ag-grid 行為): ${rd[kind][0].indTo}`)
                    //cur(宿主之新陣列, 原列 R0~R4 之後接新增列 N)與 full(重新載入後之 grid 列序)列序相同: 結果逐位等於 cur(規則 8: 兩邊相同時等於 full);
                    //各原列與新增列各恰 1 次(不少列、不多列、不復原; Leave 路徑 ag-grid 之節點序含 R0 兩次, 合併須以出現次數計)
                    assert.deepStrictEqual(labs, [...ALL, N], `RW1 opt.rows 逐位為宿主新陣列之列序: ${labs}`)
                    await waitColumnTexts(page, '#d1', 'a', labs.map(aOf))
                    //寫回確實發生: rowDragChange 恰 1 次(被拖曳之列 R0 於寫回後位於 0, indTo 取其位置而非過時之 ind), rowsChange 與 ag-grid 載入數據各 2 次(宿主換陣列 1 次 + 寫回之新陣列 1 次);
                    //漏掉寫回者為 0 次與各 1 次
                    assert.strictEqual(rd.change.length, 1, 'rowDragChange 恰 1 次')
                    assert.strictEqual(rd.change[0].indFrom, 0, 'indFrom 為拖曳起點')
                    assert.strictEqual(rd.change[0].indTo, labs.indexOf('R0'), 'indTo 為被拖曳之列於寫回後陣列之位置')
                    assert.deepStrictEqual(rd.change[0].rows, projAB(labs), 'rowDragChange 之 rows 為寫回後列序之投影')
                    assert.strictEqual(rd.rowsChange, 2, 'rowsChange 次數(宿主換陣列 + 寫回)')
                    assert.strictEqual(rd.dataUpdated, 2, 'ag-grid 載入數據次數(宿主換陣列 + 寫回)')
                    assertNoErrors(ctx)
                    return
                }

                //opt.rows: 物件身分與次序、列數
                assert.deepStrictEqual(labs, ex.labels, `opt.rows 各列(物件身分與次序): ${labs}`)
                assert.strictEqual(labs.length, ex.labels.length, 'opt.rows 列數')

                //rowDragChange: 次數與引數
                assert.strictEqual(rd.change.length, ex.change, 'rowDragChange 次數')
                if (ex.change === 1) {
                    let c = rd.change[0]
                    assert.strictEqual(c.indFrom, 0, 'indFrom 為拖曳起點')
                    assert.strictEqual(c.indTo, labs.indexOf('R0'), 'indTo 為被拖曳之列於寫回後陣列之位置')
                    assert.deepStrictEqual(c.row, ROW0, 'row 為被拖曳之整列(含不在 keys 內之欄位)')
                    let proj = projAB
                    if (sc.keysA) {
                        proj = projA
                    }
                    else if (sc.keysAO) {
                        proj = projAO
                    }
                    assert.deepStrictEqual(c.rows, proj(labs), 'rows 為寫回後列序依當下 opt.keys 之投影')
                }

                //rows 為深複本: rowDragChange 內修改其 rows 之巢狀值(o.x), opt.rows 內各原列物件之巢狀值不受影響(RW12)
                if (sc.mutRows) {
                    let xs = await page.evaluate(() => window.__vm.opt.d1.rows.map((r) => r.o.x))
                    assert.deepStrictEqual(xs, labs.map(xOf), 'opt.rows 內各列之巢狀值 o.x 不受 rowDragChange 內修改 rows 之影響')
                }

                //終止回呼收到之 rows 引數維持回呼前之投影(依回呼前之 keys、grid 列序)
                if (sc.where === 'cb' || sc.act === 'push' || sc.act === 'spliceR3' || sc.act === 'spliceR0') {
                    assert.deepStrictEqual(rd[kind][0].rows, projAB(G[kind]), `${kind} 回呼收到之 rows(回呼前之投影)`)
                }

                //次數: rowsChange 與 ag-grid 載入數據各 rc 次
                assert.strictEqual(rd.rowsChange, ex.rc, 'rowsChange 次數')
                assert.strictEqual(rd.dataUpdated, ex.rc, 'ag-grid rowDataUpdated 次數')

                //畫面列序與 opt.rows 一致(就地改動而不寫回者主表與 opt.rows 本即不一致, 不斷言)
                if (ex.screen !== null) {
                    await waitColumnTexts(page, '#d1', 'a', labs.map(aOf))
                }

                //不寫回之案: opt.rows 仍為宿主所給之陣列(RW4 為就地移除後之原陣列; 其餘不得被換成 grid 列序之新陣列已由 labels 斷言)
                if (sc.id === 'RW4') {
                    assert.strictEqual(await page.evaluate(() => window.__vm.opt.d1.rows === window.__orig), true, 'RW4 opt.rows 仍為宿主之原陣列(未被寫回)')
                }
                //RW8、RW9: 宿主於回呼內換成新陣列後不寫回, opt.rows 須仍為宿主所給之那一個陣列(不得被複製成別的陣列寫回, 外審 #3)
                if (sc.id === 'RW8' || sc.id === 'RW9') {
                    assert.strictEqual(await page.evaluate(() => window.__vm.opt.d1.rows === window.__hostArr), true, `${sc.id} opt.rows 仍為宿主所給之陣列(未被寫回)`)
                }
                //不寫回之案(RW4、RW8、RW9)不輸出任何 console 訊息(規則 8: 不輸出 console; 外審 #3: assertNoErrors 只擋 error)
                if (ex.change === 0) {
                    assert.deepStrictEqual(ctx.logs, [], '不寫回之案不輸出 console 訊息')
                }
                assertNoErrors(ctx)
            })
        }
    }

})
