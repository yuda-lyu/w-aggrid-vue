import isestr from 'wsemi/src/isestr.mjs'


//字元碼
let cTab = 9 //\t
let cLf = 10 //\n
let cCr = 13 //\r
let cQuote = 34 //"
let cBom = 65279 //U+FEFF, 位元組順序記號


//isBreak, 是否為列分隔或欄分隔
function isBreak(c) {
    return c === cTab || c === cLf || c === cCr
}


//pickQuoted, 自 text 之 i(為 ")起取一個以引號包住之儲存格, 不符條件時回傳 null
//  引號內之 "" 為一個引號; 單獨之 " 為結尾引號, 其後須緊接分隔或全文結尾, 且引號內須含分隔, 才算以引號包住
//  於第一個單獨之 " 即停止, 故各儲存格之掃描範圍不重疊到平方級: 前一格停在何處, 其間各格之引號皆成對而於自己之格內即停止
function pickQuoted(text, i) {
    let b = false //引號內是否含分隔
    for (let j = i + 1; j < text.length; j++) {
        let c = text.charCodeAt(j)
        if (c !== cQuote) {
            b = b || isBreak(c)
            continue
        }
        let end = j + 1
        if (text.charCodeAt(end) === cQuote) {
            j = end
            continue
        }
        if (!b || !(end === text.length || isBreak(text.charCodeAt(end)))) {
            return null
        }
        return {
            value: text.slice(i + 1, j).replace(/""/g, '"'),
            end,
        }
    }
    return null
}


/**
 * 解析自試算表(Excel、LibreOffice、Google 試算表等)複製儲存格所得之純文字，回傳二維陣列，供貼上至表格使用
 *
 * 規則：
 *   - 全文起首之位元組順序記號(U+FEFF)不屬儲存格內容，去除之
 *   - 列分隔為 \r\n、\n、\r 皆可，欄分隔為 \t，各列欄數可不同
 *   - 全文結尾恰一個列分隔不算一列；其餘空白列皆保留為一列，該列為一個空白儲存格
 *   - 儲存格之頭尾空白與空白儲存格原樣保留，不去空白
 *   - 以 " 起首、其後有成對之結尾 "(緊接 \t、列分隔或全文結尾)，且引號內含列分隔或 \t 者，去除外層引號並將 "" 還原為 "；其餘儲存格之 " 照原文
 *   - 不是字串，或為空字串時回傳空陣列
 *
 * @param {String} text 輸入剪貼簿之純文字字串
 * @returns {Array} 回傳二維陣列，各列為字串陣列，沒有資料時回傳空陣列
 * @example
 *
 * console.log(parsePasteText('a\tb\r\n\tc\r\n'))
 * // => [ [ 'a', 'b' ], [ '', 'c' ] ]
 *
 * console.log(parsePasteText('a\n\nb\n'))
 * // => [ [ 'a' ], [ '' ], [ 'b' ] ]
 *
 * console.log(parsePasteText('"line1\nline2"\t"abc"'))
 * // => [ [ 'line1\nline2', '"abc"' ] ]
 *
 * console.log(parsePasteText(''))
 * // => []
 *
 */
function parsePasteText(text) {

    //check
    if (!isestr(text)) {
        return []
    }

    //bom, 去除後沒有文字者視同空字串
    if (text.charCodeAt(0) === cBom) {
        text = text.slice(1)
        if (text === '') {
            return []
        }
    }

    let n = text.length
    let rows = []
    let row = []
    let i = 0
    while (true) {

        //cell
        let q = text.charCodeAt(i) === cQuote ? pickQuoted(text, i) : null
        if (q) {
            row.push(q.value)
            i = q.end
        }
        else {
            let j = i
            while (j < n && !isBreak(text.charCodeAt(j))) {
                j++
            }
            row.push(text.slice(i, j))
            i = j
        }

        //欄分隔, 其後必有下一個儲存格
        if (text.charCodeAt(i) === cTab) {
            i++
            continue
        }

        //列結束
        rows.push(row)
        row = []

        //跳過一個列分隔, 其後沒有文字者即結束, 故結尾之列分隔不另算一列
        i += (text.charCodeAt(i) === cCr && text.charCodeAt(i + 1) === cLf) ? 2 : 1
        if (i >= n) {
            break
        }

    }

    return rows
}


export default parsePasteText
