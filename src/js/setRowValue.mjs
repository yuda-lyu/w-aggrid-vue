import setOwnKey from 'wsemi/src/setOwnKey.mjs'


/**
 * 依欄位key寫入資料列之值，任何鍵名(含'__proto__')皆寫為列之自有鍵
 *
 * @param {Object} row 輸入資料列，就地改動
 * @param {String|Number} key 輸入欄位key，為字面鍵名；wsemi之setOwnKey只收字串與Symbol，故其餘型別先轉字串(同一般物件之鍵)
 * @param {*} v 輸入值
 * @returns {undefined} 回傳undefined
 */
function setRowValue(row, key, v) {
    setOwnKey(row, typeof key === 'symbol' ? key : String(key), v)
}


export default setRowValue
