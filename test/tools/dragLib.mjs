//列拖曳之真滑鼠 act(L2): e2e-rowDrag、e2e-rowDragFilter、e2e-pinnedRows 共用, 同一 helper 只定義一次
//dragRow, 真滑鼠拖曳: 按住畫面第 from 列(由上而下、只計可見把手)拖曳把手(.ag-row-drag) → 分段移動到第 to 列把手之上緣或下緣(依方向越過其中線)
//  → [roundTrip 時分段移回第 from 列] → [afterMove 時執行宿主動作] → [outside 時繼續移出表格外: 向下拖移到表格下緣外, 向上拖移到表格上緣外] → 放開
//  moveOnly 時只移開 8px 即放開(不離開原列)
//  afterMove 為移到目標列之後、移出表格(outside)與放開之前執行之函數(例: 拖曳途中由程式改 filterall); 移出表格之 rowDragLeave 於移出之當下觸發, 故須於移出前執行者放此
//  beforeUp 為放開之前(含已移出表格)執行之函數
export async function dragRow(page, sel, from, to, { outside = false, moveOnly = false, roundTrip = false, afterMove = null, beforeUp = null } = {}) {
    let g = await page.locator(sel).boundingBox()
    //把手依畫面由上而下排序(只取可見者): 過濾、排序或換數據後 ag-grid 之列元素在 DOM 之順序不等於畫面順序, 不可直接以 nth 取
    let hs = page.locator(`${sel} .ag-row-drag`)
    let n = await hs.count()
    let boxes = []
    for (let i = 0; i < n; i++) {
        let bb = await hs.nth(i).boundingBox()
        if (bb) {
            boxes.push(bb)
        }
    }
    boxes.sort((p, q) => p.y - q.y)
    let b0 = boxes[from]
    let b1 = boxes[to]
    let x = b0.x + b0.width / 2
    let y = b0.y + b0.height / 2
    let dir = to > from ? 1 : -1
    await page.mouse.move(x, y)
    await page.mouse.down()
    //先移開一小段才算開始拖曳
    await page.mouse.move(x, y + dir * 8, { steps: 4 })
    if (!moveOnly) {
        await page.mouse.move(x, b1.y + b1.height / 2 + dir * 10, { steps: 12 })
    }
    if (roundTrip) {
        await page.mouse.move(x, y, { steps: 12 })
    }
    if (afterMove) {
        await afterMove()
    }
    if (outside) {
        await page.mouse.move(x, dir > 0 ? g.y + g.height + 12 : Math.max(2, g.y - 12), { steps: 12 })
    }
    if (beforeUp) {
        await beforeUp()
    }
    await page.mouse.up()
}
