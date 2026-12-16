//列拖曳寫回之列序合併 mergeRowDragRows(規則帳本 R23 規則 8; 第 6 節原已知限制①②③)
//unit 層: 純函式, 於 node 直接載入 src/components/mergeRowDragRows.mjs, 不起瀏覽器
//規格(主控裁示): cur=寫回當下之 opt.rows, full=ag-grid 之列序; 共有列=兩邊皆有之同一列物件(以參照比, 非欄位值);
//  結果=cur 之複本, 共有列所占之各個位置依 full 之次序重新填入; 非共有列留在原位置; 已自 cur 移除者不復原; 兩邊完全相同時逐位等於 full;
//  同一列物件重複出現者以出現次數計(multiset), 不得多列或少列
import assert from 'assert'
import mergeRowDragRows from '../src/components/mergeRowDragRows.mjs'

//mk, 建列物件(各列欄位值逐筆相異, 以 id 辨識; 比較一律用物件參照)
let mk = (n) => {
    let rs = []
    for (let i = 0; i < n; i++) {
        rs.push({ id: `r${i}`, v: i * 10 + 3, w: `w${i}` })
    }
    return rs
}
//ids, 結果之 id 序列(供斷言訊息易讀; 身分另以 same 驗)
let ids = (rs) => rs.map((r) => r.id)
//same, 兩陣列長度與各位置之參照皆同
let same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])

//ref, 參考解(寫法與被測物不同: 以串列移除法配對 multiset, 不用計數表)
//  共有配對: 掃 cur, 於 full 之剩餘串列找同一物件, 找到即移除該次(得共有位置); 共有次序: 掃 full, 以共有串列為預算, 命中即由預算移除一個並取出
function ref(cur, full) {
    let pool = full.slice()
    let commonList = []
    let positions = []
    cur.forEach((x, i) => {
        let j = pool.indexOf(x)
        if (j >= 0) {
            pool.splice(j, 1)
            commonList.push(x)
            positions.push(i)
        }
    })
    let budget = commonList.slice()
    let seq = []
    full.forEach((x) => {
        let j = budget.indexOf(x)
        if (j >= 0) {
            budget.splice(j, 1)
            seq.push(x)
        }
    })
    let out = cur.slice()
    positions.forEach((p, k) => {
        out[p] = seq[k]
    })
    return out
}

//mulberry32, 固定種子之亂數(可重現)
function rng(seed) {
    let a = seed >>> 0
    return () => {
        a = (a + 0x6D2B79F5) >>> 0
        let t = a
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

describe('unit-rowDragMerge:列拖曳寫回之列序合併(只重排兩邊共有之列)', function() {

    it('UM1 兩邊完全相同: 結果逐位等於 full(同現行行為), 為新陣列且不改動輸入', function() {
        let [a, b, c, d, e] = mk(5)
        let cur = [a, b, c, d, e]
        let full = [b, c, a, d, e]
        let curCopy = cur.slice()
        let fullCopy = full.slice()
        //兩邊相同集合(cur 為拖曳前之 opt.rows, full 為拖曳後之節點序)
        let rs = mergeRowDragRows(cur, full)
        assert.ok(same(rs, full), `結果應逐位等於 full: ${ids(rs)}`)
        assert.ok(rs !== cur && rs !== full, '結果為新陣列(不是 cur 或 full 本身)')
        assert.ok(same(cur, curCopy) && same(full, fullCopy), '輸入不被修改')
        //兩邊序列完全相同時
        let rs2 = mergeRowDragRows(full, full)
        assert.ok(same(rs2, full) && rs2 !== full, `完全相同: ${ids(rs2)}`)
    })

    it('UM2 僅 cur 多列(拖曳期間新增): 新增列留在 cur 內原位置, 共有列依 full 之次序填入共有列之位置', function() {
        let [a, b, c, d, e, n] = mk(6)
        //新增列在末端
        assert.deepStrictEqual(ids(mergeRowDragRows([a, b, c, d, e, n], [b, c, a, d, e])), ids([b, c, a, d, e, n]), '新增列在末端')
        //新增列在中間: 共有位置 0、2、3、4、5 依 full 填入
        assert.deepStrictEqual(ids(mergeRowDragRows([a, n, b, c, d, e], [b, c, a, d, e])), ids([b, n, c, a, d, e]), '新增列在中間(原位置 1 不動)')
        //新增列在最前
        assert.deepStrictEqual(ids(mergeRowDragRows([n, a, b, c, d, e], [e, a, b, c, d])), ids([n, e, a, b, c, d]), '新增列在最前')
        //結果之新增列為同一物件
        let rs = mergeRowDragRows([a, n, b], [b, a])
        assert.ok(rs[1] === n, '新增列為原物件')
    })

    it('UM3 僅 cur 缺列(拖曳期間移除): 已移除之列不復原, 其餘依 full 之次序', function() {
        let [a, b, c, d, e] = mk(5)
        let rs = mergeRowDragRows([a, b, d, e], [b, c, a, d, e])
        assert.deepStrictEqual(ids(rs), ids([b, a, d, e]), '移除 c 後不復原, 其餘依 full 之次序')
        assert.strictEqual(rs.indexOf(c), -1, 'c 不在結果內')
        //移除到只剩一列
        assert.deepStrictEqual(ids(mergeRowDragRows([e], [b, c, a, d, e])), ids([e]), '只剩 1 列')
    })

    it('UM4 cur 增刪並存: 新增列留原位, 缺列不復原, 共有列依 full 之次序', function() {
        let [a, b, c, d, e, n1, n2] = mk(7)
        //cur 缺 c、多 n1(位置 1)與 n2(末端); 共有位置 0、2、3、4(a、b、d、e 之位置)
        let cur = [a, n1, b, d, e, n2]
        let full = [b, c, a, d, e]
        let rs = mergeRowDragRows(cur, full)
        //full 去掉 c 之共有次序 b、a、d、e 填入位置 0、2、3、4
        assert.deepStrictEqual(ids(rs), ids([b, n1, a, d, e, n2]))
        assert.ok(rs[1] === n1 && rs[5] === n2, '新增列為原物件且在原位置')
    })

    it('UM5 無共有列: 結果等於 cur 之複本(非 full)', function() {
        let [a, b, c, x, y] = mk(5)
        let cur = [x, y]
        let rs = mergeRowDragRows(cur, [c, b, a])
        assert.ok(same(rs, cur) && rs !== cur, `無共有列: ${ids(rs)}`)
        //欄位值相同但為另一物件者不算共有(以參照比, 非欄位值)
        let clone = { id: a.id, v: a.v, w: a.w }
        let rs2 = mergeRowDragRows([clone, b], [b, a])
        assert.ok(same(rs2, [clone, b]), '欄位值相同之另一物件不算共有列, 結果同 cur')
    })

    it('UM6 重複之同一列物件(multiset): 各共有次數取兩邊較小值, 結果之列數與各列出現次數恆同 cur', function() {
        let [a, b, c, n] = mk(4)
        //cur 內 a 出現 2 次、full 內 a 出現 2 次: 兩次皆為共有
        let r1 = mergeRowDragRows([a, b, a], [a, a, b])
        assert.ok(same(r1, [a, a, b]), `雙方皆 2 次: ${ids(r1)}`)
        //cur 內 a 出現 3 次、full 內 2 次: 只有前 2 次(cur 位置 0、1)為共有, 第 3 次留在原位置
        let r2 = mergeRowDragRows([a, a, b, a], [b, a, a])
        assert.ok(same(r2, [b, a, a, a]), `cur 3 次 full 2 次: ${ids(r2)}`)
        assert.strictEqual(r2.filter((x) => x === a).length, 3, 'a 仍為 3 次(不少列)')
        //cur 內 a 出現 1 次、full 內 2 次: 只取 1 次, 不得多列
        let r3 = mergeRowDragRows([b, a, c], [a, a, b, c])
        assert.ok(same(r3, [a, b, c]) && r3.length === 3, `cur 1 次 full 2 次: ${ids(r3)}`)
        //重複之新增列
        let r4 = mergeRowDragRows([n, a, n, b], [b, a])
        assert.ok(same(r4, [n, b, n, a]), `重複新增列留原位: ${ids(r4)}`)
    })

    it('UM7 空陣列與無效輸入', function() {
        let [a, b] = mk(2)
        assert.deepStrictEqual(mergeRowDragRows([], []), [], '兩邊皆空')
        assert.deepStrictEqual(mergeRowDragRows([], [a, b]), [], 'cur 空: 不復原任何列')
        let r = mergeRowDragRows([a, b], [])
        assert.ok(same(r, [a, b]) && r !== null, 'full 空: 同 cur 之複本')
        //無效輸入: cur 非陣列回 [], full 非陣列視為空
        assert.deepStrictEqual(mergeRowDragRows(null, [a]), [], 'cur 為 null')
        assert.deepStrictEqual(mergeRowDragRows(undefined, [a]), [], 'cur 為 undefined')
        assert.deepStrictEqual(mergeRowDragRows('ab', [a]), [], 'cur 為字串')
        assert.ok(same(mergeRowDragRows([a, b], null), [a, b]), 'full 為 null')
        assert.ok(same(mergeRowDragRows([a, b], { length: 2 }), [a, b]), 'full 為類陣列物件')
    })

    it('UM10 非物件之元素(undefined、null、原始值)依同一規則(SameValueZero)處理: 僅一邊有者不被當成共有列, 兩邊皆有者依 full 之次序', function() {
        let [a, b] = mk(2)
        //undefined 僅在 cur: 非共有, 留原位置
        assert.ok(same(mergeRowDragRows([a, undefined, b], [b, a]), [b, undefined, a]), 'undefined 僅在 cur')
        //undefined 僅在 full: 不憑空多出, 結果仍只含 cur 之元素
        assert.ok(same(mergeRowDragRows([a, b], [b, undefined, a]), [b, a]), 'undefined 僅在 full')
        //undefined 兩邊皆有: 為共有, 依 full 之次序(位於 b 與 a 之間, 占 cur 之位置 1)
        assert.ok(same(mergeRowDragRows([a, undefined, b], [b, undefined, a]), [b, undefined, a]), 'undefined 兩邊皆有')
        assert.ok(same(mergeRowDragRows([undefined, a, b], [b, a, undefined]), [b, a, undefined]), 'undefined 兩邊皆有(位置互換)')
        //null 同
        assert.ok(same(mergeRowDragRows([a, null, b], [b, null, a]), [b, null, a]), 'null 兩邊皆有')
        assert.ok(same(mergeRowDragRows([null, a], [a]), [null, a]), 'null 僅在 cur')
        //原始值(數字、字串)為共有者依 full 之次序
        assert.ok(same(mergeRowDragRows([a, 5, b, 'x'], ['x', b, 5]), [a, 'x', b, 5]), '原始值為共有列')
    })

    it('UM11 full 為 cur 之子集(例如 ag-grid 僅載入過濾後之子集): 不遺失任何列, 只有共有列依 full 之次序重排, 其餘列留原位置', function() {
        let [a, b, c, d, e] = mk(5)
        let r1 = mergeRowDragRows([a, b, c, d, e], [d, a])
        assert.ok(same(r1, [d, b, c, a, e]), `子集 [d,a]: ${ids(r1)}`)
        assert.strictEqual(r1.length, 5, '不少列')
        let r2 = mergeRowDragRows([a, b, c, d, e], [c])
        assert.ok(same(r2, [a, b, c, d, e]), `子集僅 1 列: ${ids(r2)}`)
    })

    it('UM8 隨機資料對拍參考解: 結果等於參考解, 且為 cur 之排列、非共有列原位不動、cur 為 full 之排列時等於 full', function() {
        let rand = rng(20261215)
        let nCase = 0
        let nDup = 0
        let nCommonDiff = 0
        for (let t = 0; t < 600; t++) {
            let m = 1 + Math.floor(rand() * 8)
            let pool = mk(m)
            let extraCur = mk(3).map((x, i) => ({ id: `c${i}` }))
            let extraFull = mk(3).map((x, i) => ({ id: `f${i}` }))
            let pick = (arr) => arr[Math.floor(rand() * arr.length)]
            let lenCur = Math.floor(rand() * 13)
            let lenFull = Math.floor(rand() * 13)
            let cur = []
            let full = []
            for (let i = 0; i < lenCur; i++) {
                cur.push(rand() < 0.2 ? pick(extraCur) : pick(pool))
            }
            for (let i = 0; i < lenFull; i++) {
                full.push(rand() < 0.2 ? pick(extraFull) : pick(pool))
            }
            let curCopy = cur.slice()
            let fullCopy = full.slice()
            let rs = mergeRowDragRows(cur, full)
            let exp = ref(cur, full)
            assert.ok(same(rs, exp), `case ${t} 與參考解不同: cur=${ids(cur)} full=${ids(full)} 得 ${ids(rs)} 應 ${ids(exp)}`)
            //不變式: 為 cur 之排列(列數與各物件出現次數皆同)
            assert.strictEqual(rs.length, cur.length, `case ${t} 列數`)
            let cnt = (arr, x) => arr.filter((y) => y === x).length
            let all = pool.concat(extraCur, extraFull)
            for (let x of all) {
                assert.strictEqual(cnt(rs, x), cnt(cur, x), `case ${t} ${x.id} 出現次數`)
            }
            //不變式: 輸入不被修改
            assert.ok(same(cur, curCopy) && same(full, fullCopy), `case ${t} 輸入被修改`)
            //不變式: cur 內不在 full 之物件(非共有列)原位不動
            for (let i = 0; i < cur.length; i++) {
                if (cnt(full, cur[i]) === 0) {
                    assert.ok(rs[i] === cur[i], `case ${t} 非共有列位置 ${i} 被動到`)
                }
            }
            nCase++
            if (all.some((x) => cnt(cur, x) > 1 && cnt(full, x) > 0)) {
                nDup++
            }
            if (!same(rs, cur)) {
                nCommonDiff++
            }
        }
        //資料鑑別力: 隨機資料須含重複物件之案與「結果異於 cur」之案(不成立即令測試失敗, 提示調整資料或種子)
        assert.ok(nDup >= 100, `重複物件之案不足(${nDup}/${nCase}), 請調整隨機資料`)
        assert.ok(nCommonDiff >= 150, `結果異於 cur 之案不足(${nCommonDiff}/${nCase}), 請調整隨機資料`)

        //cur 為 full 之排列(完全相同之集合)時結果逐位等於 full
        for (let t = 0; t < 200; t++) {
            let full = mk(1 + Math.floor(rand() * 10))
            //含重複
            if (rand() < 0.5 && full.length > 1) {
                full.push(full[0])
            }
            let cur = full.slice().sort(() => rand() - 0.5)
            let rs = mergeRowDragRows(cur, full)
            assert.ok(same(rs, full), `排列案 ${t}: ${ids(rs)} 應等於 ${ids(full)}`)
        }
    })

    it('UM9 10 萬列(拖曳期間末端新增 1000 列、前段移除 1000 列、中段 100 列移到後段):結果正確且於寬鬆上限內完成(防二次方時間;線性之量測見報告)', function() {
        let n = 100000
        let rows = mk(n)
        let news = []
        for (let i = 0; i < 1000; i++) {
            news.push({ id: `n${i}` })
        }
        //被移動之 100 列取自未被移除之中段(第 5000 起), 使共有列之次序確實異於 cur(取自前段者會落在被移除之範圍內, 次序不變而失去鑑別力)
        let full = rows.slice()
        let moved = full.splice(5000, 100)
        full.splice(60000, 0, ...moved)
        let removed = new Set(rows.slice(0, 1000))
        let cur = rows.slice(1000).concat(news)
        let t0 = process.hrtime.bigint()
        let rs = mergeRowDragRows(cur, full)
        let dt = Number(process.hrtime.bigint() - t0) / 1e6
        //結果性質: 列數同 cur; 末端 1000 個新增列原位不動; 共有列之次序為 full 去掉已移除者
        assert.strictEqual(rs.length, cur.length, '列數同 cur')
        let nc = cur.length - 1000
        assert.ok(rs.slice(nc).every((x, i) => x === news[i]), '新增列原位不動')
        let fullCommon = full.filter((x) => !removed.has(x))
        assert.ok(same(rs.slice(0, nc), fullCommon), '共有列之次序為 full 去掉已移除者')
        //鑑別前提: 共有列之次序確實異於 cur(否則回傳 cur 之複本亦通過, 見外審 #7)
        assert.ok(!same(fullCommon, cur.slice(0, nc)), '資料前提: full 去掉已移除者之次序須異於 cur')
        assert.ok(!same(rs.slice(0, nc), cur.slice(0, nc)), '結果之共有列次序須異於 cur(確有重排)')
        //二次方時間於 10 萬列需數十秒, 線性約數十毫秒, 上限取 3 秒以免負載下誤報
        assert.ok(dt < 3000, `10 萬列耗時 ${dt.toFixed(1)}ms`)
    })

})
