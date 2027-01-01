import cstr from 'wsemi/src/cstr.mjs'
import isstr from 'wsemi/src/isstr.mjs'


/**
 * 產生依欄位key查找ag-grid之Column物件之函數，對照表只於呼叫本函數時建一次，供逐欄查找者於迴圈外呼叫，不於每次查找時重掃全部欄
 *
 * 查找規則：
 * 1. 取欄位key(colDef.field)相同之全部欄，依cols之順序，key重複時有多欄；查找之key為字串時以field轉文字後比對，使opt.keys所給之數值key亦可以其文字查得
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

    //kpField, kpText, kpId
    let kpField = new Map()
    let kpText = new Map()
    let kpId = new Map()
    for (let col of cols || []) {
        let field = getKey(col)
        add(kpField, field, col)
        add(kpText, cstr(field), col)
        add(kpId, col.getColId(), col)
    }

    return (key) => {
        let kp = isstr(key) ? kpText : kpField
        return kp.get(key) || kpId.get(key) || []
    }
}


export default genFindColumns
