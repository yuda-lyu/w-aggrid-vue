import cstr from 'wsemi/src/cstr.mjs'
import isstr from 'wsemi/src/isstr.mjs'


/**
 * 產生依欄位key查找ag-grid之Column物件之函數，對照表只於呼叫本函數時建一次，供逐欄查找者於迴圈外呼叫，不於每次查找時重掃全部欄
 *
 * 查找規則：
 * 1. 取欄位key相同之全部欄，依cols之順序，key重複時有多欄；查找之key為字串或有限數值時以文字比對，故數值key與其文字(如1與'1')為同一欄，其餘型別以原值比對
 * 2. 無對應者退回以colId比對(呼叫端可能給予經getApi取得之colId)
 * 3. 皆無時為空陣列
 *
 * @param {Array} cols 輸入Column物件陣列，null與undefined視為沒有任何欄
 * @param {Function} getKey 輸入取Column物件之欄位key之函數
 * @returns {Function} 回傳查找函數，傳入key，回傳Column物件陣列
 */
function genFindColumns(cols, getKey) {

    //add
    let add = (kp, k, col) => {
        if (!kp.has(k)) {
            kp.set(k, [])
        }
        kp.get(k).push(col)
    }

    //kpKey, kpText, kpId, 分別以欄位key之原值、文字與colId為鍵
    let kpKey = new Map()
    let kpText = new Map()
    let kpId = new Map()
    for (let col of cols || []) {
        let k = getKey(col)
        add(kpKey, k, col)
        add(kpText, cstr(k), col)
        add(kpId, col.getColId(), col)
    }

    return (key) => {
        if (isstr(key) || Number.isFinite(key)) {
            let t = cstr(key)
            return kpText.get(t) || kpId.get(t) || []
        }
        return kpKey.get(key) || []
    }
}


export default genFindColumns
