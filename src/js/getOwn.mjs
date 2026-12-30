
/**
 * 取物件自有鍵之值，無此自有鍵時回傳預設值
 *
 * 供以欄位key查對照表(如opt.kpCellFormat)：key與物件內建成員同名(如'constructor'、'toString')而表內未給者，須視為未給，不可取到內建成員
 *
 * @param {*} o 輸入物件，null與undefined視為無任何鍵
 * @param {String|Number} key 輸入鍵，為字面鍵名，不解析為路徑
 * @param {*} [def=undefined] 輸入無此自有鍵時之回傳值，預設undefined
 * @returns {*} 回傳自有鍵之值(值為undefined者亦照原樣回傳)，或預設值
 */
function getOwn(o, key, def) {
    if (o === null || o === undefined) {
        return def
    }
    return Object.prototype.hasOwnProperty.call(o, key) ? o[key] : def
}


export default getOwn
