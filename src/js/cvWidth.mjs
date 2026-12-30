import isnum from 'wsemi/src/isnum.mjs'


/**
 * 轉換欄寬設定，供opt.defHeadMinWidth、opt.defHeadMaxWidth與opt.kpHeadWidth共用同一判斷
 *
 * @param {*} v 輸入欄寬，有效者為0以上之有限數值或其數字字串(如150、'150')
 * @returns {Number|null} 回傳欄寬數值，無效(非數字、負數、Infinity、NaN等)時回傳null，代表視同未給
 */
function cvWidth(v) {
    if (!isnum(v)) {
        return null
    }
    let w = Number(v) //不使用wsemi之cdbl, 其將Infinity轉為最大有限值
    if (!Number.isFinite(w) || w < 0) {
        return null
    }
    return w
}


export default cvWidth
