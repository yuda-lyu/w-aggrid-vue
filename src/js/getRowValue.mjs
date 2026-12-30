
/**
 * 依欄位key取資料列之值，取不到為undefined
 *
 * 規則：
 * 1. key為字面鍵名，含'.'者亦不解析為路徑(同ag-grid之suppressFieldDotNotation)
 * 2. key與物件內建成員同名(如'constructor'、'toString'、'__proto__')者只認列之自有鍵，列無此鍵即為undefined，不可取到內建成員
 * 3. 其餘key照常取值，含由類別所定義之getter，與ag-grid畫面所取之值相同
 *
 * @param {Object} row 輸入資料列，null與undefined視為無任何鍵
 * @param {String|Number} key 輸入欄位key
 * @returns {*} 回傳欄位值
 */
function getRowValue(row, key) {
    if (row === null || row === undefined) {
        return undefined
    }
    if (key in Object.prototype && !Object.prototype.hasOwnProperty.call(row, key)) {
        return undefined
    }
    return row[key]
}


export default getRowValue
