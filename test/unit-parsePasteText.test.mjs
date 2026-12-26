//剪貼簿表格純文字之解析 parsePasteText(規則帳本 R30)
//unit 層: 純函數, 於 node 直接載入 src/js/parsePasteText.mjs, 不起瀏覽器; 貼上後之儲存格由 e2e-pasteText(PT19 起)驗
//規格: 來源為 Excel、LibreOffice、Google 試算表等複製儲存格所得之純文字; 列分隔為 \r\n、\n、\r, 欄分隔為 \t, 檔尾恰一個列分隔不算一列, 空白列與空白儲存格保留, 不去空白;
//  以 " 起首且有成對結尾而引號內含列分隔或 \t 者去引號, 其餘照原文; 非字串與空字串為沒有資料
import assert from 'assert/strict'
import vm from 'vm'
import parsePasteText from '../src/js/parsePasteText.mjs'


//每格: [代號, 說明, 輸入, 應然]
let cases = [
    //列分隔: \r\n、\n、\r 皆可, 全部處理
    ['PP1', '列分隔 \\r\\n', 'a\r\nb\r\nc', [['a'], ['b'], ['c']]],
    ['PP2', '列分隔 \\n', 'a\nb\nc', [['a'], ['b'], ['c']]],
    ['PP3', '列分隔 \\r', 'a\rb\rc', [['a'], ['b'], ['c']]],
    ['PP4', '三種列分隔混用', 'a\r\nb\nc\rd', [['a'], ['b'], ['c'], ['d']]],
    ['PP5', '\\n\\r 為兩個列分隔, 其間為一空白列', 'a\n\rb', [['a'], [''], ['b']]],
    //檔尾恰一個列分隔: 去掉, 不算一列
    ['PP6', '檔尾一個 \\r\\n 不算一列', 'a\tb\r\n', [['a', 'b']]],
    ['PP7', '檔尾一個 \\n 不算一列', 'a\n', [['a']]],
    ['PP8', '檔尾一個 \\r 不算一列', 'a\r', [['a']]],
    //空白列: 保留為一列, 單欄時即一個空白儲存格; 檔尾第二個以後之列分隔亦為空白列
    ['PP9', '中間之空白列', 'a\n\n\nb', [['a'], [''], [''], ['b']]],
    ['PP10', '起首之空白列', '\r\na', [[''], ['a']]],
    ['PP11', '檔尾第二個以後之列分隔為空白列', 'a\r\n\r\n\r\n', [['a'], [''], ['']]],
    ['PP12', '只有一個列分隔: 一個空白儲存格(複製單一空白儲存格所得)', '\r\n', [['']]],
    ['PP13', '只有兩個列分隔: 兩個空白儲存格', '\n\n', [[''], ['']]],
    //儲存格頭尾空白、整格空白: 原樣保留
    ['PP14', '儲存格頭尾之空白保留', ' a \t　b　\u00a0', [[' a ', '　b　\u00a0']]],
    ['PP15', '整格空白保留', '   ', [['   ']]],
    ['PP16', '只有空白之列保留', 'a\n  \nb', [['a'], ['  '], ['b']]],
    //欄分隔 \t: 空白儲存格保留其位置, 各列欄數可不同
    ['PP17', '列首之空白儲存格', '\t\tc\n\tb', [['', '', 'c'], ['', 'b']]],
    ['PP18', '列尾之空白儲存格', 'a\t\t\nb\t', [['a', '', ''], ['b', '']]],
    ['PP19', '只有 \\t: 兩個空白儲存格', '\t', [['', '']]],
    ['PP20', '各列欄數不同', 'a\nb\tc\td\ne\tf', [['a'], ['b', 'c', 'd'], ['e', 'f']]],
    //全文起首之 U+FEFF(位元組順序記號)不屬內容; 他處者照原文
    ['PP51', '起首之 U+FEFF 去除', '\uFEFFa\tb\uFEFF\n\uFEFFc', [['a', 'b\uFEFF'], ['\uFEFFc']]],
    ['PP52', '起首之 U+FEFF 後為以引號包住之儲存格', '\uFEFF"a\nb"\tc', [['a\nb', 'c']]],
    ['PP53', '只有 U+FEFF: 沒有資料', '\uFEFF', []],
    //以 " 起首、有成對結尾且引號內含列分隔或 \t: 去外層引號, "" 還原為 ", 內含之列分隔與 \t 為內容
    ['PP21', '引號內含換行', '"a\nb"\tc\nd', [['a\nb', 'c'], ['d']]],
    ['PP22', '引號內含 \\r\\n 與 \\r 照原文', '"a\r\nb\rc"', [['a\r\nb\rc']]],
    ['PP23', '引號內含 \\t', 'x\t"a\tb"\ty', [['x', 'a\tb', 'y']]],
    ['PP24', '引號內含換行與 ""', '"a ""q""\nb"', [['a "q"\nb']]],
    ['PP25', '引號內以 "" 起訖', '"""a""\n""b"""\tc', [['"a"\n"b"', 'c']]],
    ['PP26', '引號後緊接三種列分隔', '"a\nb"\r\n"c\nd"\n"e\nf"\r"g\nh"', [['a\nb'], ['c\nd'], ['e\nf'], ['g\nh']]],
    ['PP27', '引號內只有換行', '"\n"\tb', [['\n', 'b']]],
    ['PP28', '引號內含空白列', '"a\n\nb"\nc', [['a\n\nb'], ['c']]],
    ['PP29', '引號內頭尾空白保留', '" a\nb "', [[' a\nb ']]],
    //以 " 起首而引號內沒有列分隔也沒有 \t, 或沒有結尾引號: 原樣為內容
    ['PP30', '引號內無列分隔與 \\t 者照原文', '"abc"\t"a""b"\t""', [['"abc"', '"a""b"', '""']]],
    ['PP31', '沒有結尾引號者照原文, 其後之分隔照常', '"abc\td\ne', [['"abc', 'd'], ['e']]],
    ['PP32', '結尾引號之後不是分隔者不成對, 照原文', '"a\tb"c\td', [['"a', 'b"c', 'd']]],
    ['PP50', '結尾引號之後只剩一個字元者亦同', '"a\tb"c', [['"a', 'b"c']]],
    ['PP33', '只有一個引號', '"', [['"']]],
    ['PP34', '不成對者不影響其後成對者', '"a\tb\n"c\nd"\te', [['"a', 'b'], ['c\nd', 'e']]],
    ['PP35', '引號不在起首者照原文', 'a"b\tc"\n 5"', [['a"b', 'c"'], [' 5"']]],
    ['PP36', '引號前有空白者不是以引號起首', ' "a\nb"', [[' "a'], ['b"']]],
    //空字串、undefined、null、非字串: 沒有資料
    ['PP37', '空字串', '', []],
    ['PP38', 'undefined', undefined, []],
    ['PP39', 'null', null, []],
    ['PP40', '數值', 123, []],
    ['PP41', '布林', true, []],
    ['PP42', '物件', { a: 1 }, []],
    ['PP43', '陣列', ['a\tb'], []],
    ['PP44', '函數', () => 'a', []],
    ['PP45', '無原型物件', Object.create(null), []],
    ['PP46', '字串包裝物件', new String('a'), []], // eslint-disable-line no-new-wrappers
]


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


//encode, 試算表複製儲存格時之寫法: 只有內含換行或 Tab 之儲存格以引號包住並把 " 寫成 "", 其餘原文; 每列之後皆有列分隔
function encode(mat, sep) {
    return mat.map((row) => row.map((c) => /[\r\n\t]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c).join('\t') + sep).join('')
}


describe('unit-parsePasteText:剪貼簿表格純文字之解析(R30)', function() {

    for (let [id, title, input, expected] of cases) {
        it(`${id} ${title}`, function() {
            assert.deepEqual(parsePasteText(input), expected)
        })
    }

    it('PP47 對拍: 隨機二維陣列依試算表之寫法編碼後再解析, 與原陣列相同(固定種子 3000 組)', function() {
        let r = rng(20261226)
        let pick = (arr) => arr[Math.floor(r() * arr.length)]
        let seps = ['\r\n', '\n', '\r']
        let used = new Set()
        for (let k = 0; k < 3000; k++) {
            let sep = pick(seps)
            //引號起首而不含換行之儲存格只取引號成對者: 不成對者(如 "a)與其後之 b" 併看時, 原文本身即有兩種讀法
            let vals = ['', '', ' ', 'a', ' b ', 'x"y', '5"', '"q"', '""', 'p\nq', 'p\r\n"q"\r\n', '\t', '"r"\ts', '\n"', '中文', '0']
            let mat = []
            let nr = 1 + Math.floor(r() * 6)
            for (let i = 0; i < nr; i++) {
                let row = []
                let nc = 1 + Math.floor(r() * 5)
                for (let j = 0; j < nc; j++) {
                    let v = pick(vals)
                    used.add(v)
                    row.push(v)
                }
                mat.push(row)
            }
            let text = encode(mat, sep)
            assert.deepEqual(parsePasteText(text), mat, JSON.stringify(text))
        }
        assert.equal(used.size, 15, '各種儲存格皆有用到')
    })

    //10 萬列 × 10 欄: 線性者約 0.1 秒; 平方級者需數百秒以上, 以 vm 之時限中止(mocha 之逾時中止不了同步迴圈)
    let NR = 100000
    let NC = 10
    let bigs = [
        ['PP48_plain', '一般文字', 'v', 'v'],
        ['PP48_openQuote', '每格皆以引號起首而無結尾', '"v', '"v'],
        ['PP48_evenQuotes', '每格皆為成對之空引號', '""', '""'],
        ['PP48_triple', '每格皆以三個引號起首', '"""v', '"""v'],
    ]
    for (let [id, title, cell, expected] of bigs) {
        it(`${id} 10 萬列 × 10 欄, ${title}: 於時限內完成且內容正確`, function() {
            this.timeout(60000)
            let text = (Array(NC).fill(cell).join('\t') + '\r\n').repeat(NR)
            let mat = vm.runInNewContext('f(v)', { f: parsePasteText, v: text }, { timeout: 20000 })
            assert.equal(mat.length, NR)
            assert.equal(mat.findIndex((row) => !(row.length === NC && row.every((c) => c === expected))), -1, '逐格皆相同')
        })
    }

    it('PP49 首格以引號起首而全文無結尾引號, 其後 10 萬列: 於時限內完成, 首格照原文', function() {
        this.timeout(60000)
        let text = '"a\n' + 'b\tc\n'.repeat(NR)
        let mat = vm.runInNewContext('f(v)', { f: parsePasteText, v: text }, { timeout: 20000 })
        assert.equal(mat.length, NR + 1)
        assert.deepEqual(mat[0], ['"a'])
        assert.equal(mat.findIndex((row, i) => i > 0 && !(row.length === 2 && row[0] === 'b' && row[1] === 'c')), -1, '其後各列皆正確')
    })

})
