import isarr from 'wsemi/src/isarr.mjs'


/**
 * 列拖曳寫回之列序合併: 以寫回當下之opt.rows(cur)為基準, 只依ag-grid之列序(full)重排兩邊共有之列
 *
 * 共有列為兩邊皆有之同一列物件(以參照比較, 非欄位值); 同一列物件於陣列內重複出現者以出現次數計(multiset), 共有次數為兩邊出現次數之較小值,
 * 取各陣列內最先出現之共有次數個
 * 結果為cur之複本, 其中共有列所占之各個位置依full之次序重新填入; 非共有列(使用端於拖曳期間新增者)留在cur內原位置; 已自cur移除之列不復原
 * 故結果恆為cur之排列(列數與各列出現次數皆同cur), 兩邊完全相同時逐位等於full; 時間與空間皆為線性
 *
 * @param {Array} cur 寫回當下之opt.rows, 不被修改
 * @param {Array} full ag-grid目前之列序(各節點之原列物件), 不被修改
 * @returns {Array} 新陣列; cur非陣列時回傳[], full非陣列時視為空陣列
 * @example
 * let a = { id: 'a' }
 * let b = { id: 'b' }
 * let c = { id: 'c' }
 * let n = { id: 'n' }
 *
 * mergeRowDragRows([a, b, c], [c, a, b])
 * // => [c, a, b]
 *
 * mergeRowDragRows([a, b, c, n], [c, a, b])
 * // => [c, a, b, n]
 *
 * mergeRowDragRows([a, n, b], [b, c, a])
 * // => [b, n, a]
 */
function mergeRowDragRows(cur, full) {

    //check
    if (!isarr(cur)) {
        return []
    }

    //rs
    let rs = cur.slice()

    //check
    if (!isarr(full)) {
        return rs
    }

    //cnt, full內各項之出現次數(Map以SameValueZero比較鍵, 列物件即為參照比較; 非物件之元素如undefined、null亦同)
    let cnt = new Map()
    full.forEach((v) => {
        cnt.set(v, (cnt.get(v) || 0) + 1)
    })

    //pos與take, 依序掃cur, 該項於full尚有餘額者為共有列: 記其位置並扣一次餘額, take記各項被取用之次數
    let pos = []
    let take = new Map()
    rs.forEach((v, i) => {
        let n = cnt.get(v)
        if (n > 0) {
            cnt.set(v, n - 1)
            pos.push(i)
            take.set(v, (take.get(v) || 0) + 1)
        }
    })

    //fill, 依序掃full, 依full之次序取出共有列(各項取到take次為止), 依序填回共有列所占之位置
    let k = 0
    full.forEach((v) => {
        let t = take.get(v)
        if (t > 0) {
            take.set(v, t - 1)
            rs[pos[k]] = v
            k++
        }
    })

    return rs
}


export default mergeRowDragRows
