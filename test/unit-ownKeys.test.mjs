//欄位 key 查找之共用函數(規則帳本 R32)與欄寬、過濾、排序之接線(R33、R36)
//層級 unit-: getOwn、setRowValue、cvWidth 直接載入, 取列值之 getRowValue 為 w-component-vue 之共用函數(其行為由該套件驗, 此處驗接線); 元件碼之站點以讀原始碼核對(node, 不起瀏覽器); 畫面行為由 e2e-ownKeys、e2e-filterall、e2e-optKeep 驗
import assert from 'assert/strict'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import autoComparator from 'w-component-vue/src/js/autoComparator.mjs'
import filterRowsByAll from 'w-component-vue/src/js/filterRowsByAll.mjs'
import getRowValue from 'w-component-vue/src/js/getRowValue.mjs'
import getOwn from '../src/js/getOwn.mjs'
import setRowValue from '../src/js/setRowValue.mjs'
import cvWidth from '../src/js/cvWidth.mjs'
import { loadVueScript } from './tools/vueScript.mjs'

let root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
let vue = fs.readFileSync(path.join(root, 'src', 'components', 'WAggridVue.vue'), 'utf8').replace(/\r\n/g, '\n')
let script = vue.slice(vue.indexOf('<script>'), vue.lastIndexOf('</script>'))

//code, 去除整列註解與列尾註解(元件碼之註解一律為 // 或 JSDoc 區塊; 字串內之 // 只有網址, 本檔所查之樣式不含之)
let code = script.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n')

//BUILTINS, 物件內建成員名
let BUILTINS = ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__']

//own, 以自有鍵建物件
let own = (pairs) => {
    let r = {}
    pairs.forEach(([k, v]) => Object.defineProperty(r, k, { value: v, enumerable: true, configurable: true, writable: true }))
    return r
}

describe('unit-ownKeys:欄位 key 之查找(R32、R33、R36)', function() {

    //R32: 對照表只認自有鍵, 查無或值為 null、undefined 者為預設
    it('UK1 getOwn 只認自有鍵, 查無為預設值; 自有鍵之值原樣回傳', function() {
        for (let k of BUILTINS) {
            assert.equal(getOwn({}, k, 'def'), 'def', k)
            assert.equal(getOwn(own([[k, 'v']]), k, 'def'), 'v', k)
            assert.equal(getOwn(Object.create(own([[k, 'v']])), k, 'def'), 'def', `繼承而來之 ${k}`)
        }
        assert.equal(getOwn({ a: 0 }, 'a', 'def'), 0)
        assert.equal(getOwn({ a: false }, 'a', 'def'), false)
        assert.equal(getOwn({ a: '' }, 'a', 'def'), '')
        assert.equal(getOwn({ a: { b: 1 } }, 'a.b', 'def'), 'def', '含「.」者不解析為路徑')
        assert.equal(getOwn({ 'a.b': 2 }, 'a.b', 'def'), 2)
        for (let o of [null, undefined]) {
            assert.equal(getOwn(o, 'a', 'def'), 'def')
        }
        assert.equal(getOwn({ a: 1 }, 'b'), undefined)
    })

    //R32: 取列值之單一擁有者為 w-component-vue 之 getRowValue, 本套件不自寫; 元件碼各站點經同一函數
    it('UK2 取列值匯入 w-component-vue 之 getRowValue, src 無自寫者; 各站點實際呼叫該函數', async function() {
        assert.equal(code.split('import getRowValue from \'w-component-vue/src/js/getRowValue.mjs\'').length - 1, 1)
        assert.ok(!fs.existsSync(path.join(root, 'src', 'js', 'getRowValue.mjs')), 'src/js 不得有自寫之 getRowValue')
        assert.equal((code.match(/function getRowValue\(|let getRowValue =/g) || []).length, 0)
        assert.equal((code.match(/\bgetRowValue\(/g) || []).length, 9, '站點數(規則帳本 R32)')
        //以替身取代該匯入, 確認元件碼之取值即其回傳值
        let calls = []
        let { component } = await loadVueScript([], {
            getRowValue: (row, key) => {
                calls.push(key)
                return `<${key}>`
            },
            downloadExcelFileFromData: async () => ({}),
        })
        let mat = component.methods.downloadData.call({ opt: {}, keys: ['a', 'constructor'], rows: [{ a: 1 }], kpHead: {}, kpCellFormat: {} }, {})
        assert.deepEqual(mat, [['a', 'constructor'], ['<a>', '<constructor>']])
        assert.ok(calls.includes('a') && calls.includes('constructor'))
    })

    //R32: 寫列為自有鍵, 不改變列之原型
    it('UK3 setRowValue 寫入自有鍵, 列之原型不變; 可再由 getRowValue 取回', function() {
        for (let k of [...BUILTINS, 'a', 'a.b', 3]) {
            let r = {}
            setRowValue(r, k, { x: 1 })
            assert.deepEqual(Object.keys(r), [String(k)])
            assert.equal(Object.getPrototypeOf(r), Object.prototype)
            assert.deepEqual(getRowValue(r, k), { x: 1 }, String(k))
            setRowValue(r, k, 'again')
            assert.equal(getRowValue(r, k), 'again', String(k))
        }
    })

    //R36: 欄寬為 0 以上之有限數值或其數字字串
    it('UK4 cvWidth 有效者為數值, 其餘為 null', function() {
        let cases = [[0, 0], [150, 150], [12.5, 12.5], ['150', 150], ['0', 0], [-1, null], ['-1', null], [NaN, null], [Infinity, null], ['Infinity', null], [-Infinity, null], ['', null], ['x', null], ['10px', null], [null, null], [undefined, null], [true, null], [[], null], [{}, null]]
        for (let [v, e] of cases) {
            assert.equal(cvWidth(v), e, String(JSON.stringify(v)))
        }
    })

    //R33: 是否過濾與實際過濾同一判準之前提: 無有效關鍵字時共用函數回傳輸入之同一陣列, 有效時為新陣列
    it('UK5 共用之過濾函數於無有效關鍵字時回傳輸入之同一陣列, 有效時不為同一陣列(含空陣列輸入)', function() {
        let rows = []
        for (let f of [null, undefined, '', NaN, true, {}, [], [''], [null]]) {
            assert.ok(filterRowsByAll(rows, f) === rows, JSON.stringify(f))
        }
        for (let f of ['a', 0, 12, ['a'], ['', 'a']]) {
            assert.ok(filterRowsByAll(rows, f) !== rows, JSON.stringify(f))
        }
    })

    //R20: auto 排序之規則
    it('UK6 auto 排序: 空值、數值與數字字串、其餘字串、日期之次序; 千分位文字依字串規則', function() {
        let d = new Date(0)
        let vs = [d, '1,200', 'b', '10', 9, null, 'ab', '2', Infinity]
        assert.deepEqual([...vs].sort(autoComparator), [null, '2', 9, '10', Infinity, 'b', 'ab', '1,200', d])
        assert.deepEqual([...vs].reverse().sort(autoComparator), [null, '2', 9, '10', Infinity, 'b', 'ab', '1,200', d])
    })

    //R32 站點: 元件碼不以會取到內建成員或解析路徑之方式, 用變數 key 查找
    it('UK7 元件碼以變數 key 查找者皆經 getOwn、getRowValue、setRowValue 或無原型之對照表', function() {
        let hits = (re) => [...code.matchAll(re)].map((m) => m[0])

        //lodash get 之路徑引數只有固定字串、索引(不含 Map 之 .get)
        let gets = hits(/(?<![.\w])get\((?:[^()]|\([^()]*\))*\)/g)
        assert.ok(gets.length > 30, `掃描失效: ${gets.length}`)
        assert.deepEqual(gets.filter((s) => !/^get\([\w.$]+(?:\([^()]*\))*, (?:'[^']*'|`\$\{parseSheetInd\}\.data`|0)(?:, .+)?\)$/.test(s)), [])

        //haskey 之鍵只有固定字串與固定鍵名表之 k
        assert.deepEqual(hits(/\bhaskey\([^()]*\)/g).sort(), ['haskey(r, \'error\')', 'haskey(vo.opt, k)'])

        //以 [key] 取值者只有 changeOpt 所整理之無原型對照表(setobj 之產物)與語系字典(先以自有鍵判斷)
        let names = new Set(hits(/[\w.$]+\[(?:key|k|colKey|field)\]/g))
        let allow = /^vo\.(?:kpHeadAlignH|kpHeadSort|kpHeadSortMethod|kpHeadFilter|kpHeadFilterType|kpHeadDrag|kpHeadCheckBox|kpHeadFocusHighlight|kpHeadHide|kpHead|kpHeadWidth|kpCellAlignH|kpCellEditable|kpRowDrag|localeText)\[key\]$/
        let rest = [...names].filter((n) => !allow.test(n)).sort()
        assert.deepEqual(rest, [
            'kpHeadFilterType[key]', 'localeText[k]', 'o[key]', //changeOpt 內建立中之無原型對照表
            'row[k]', 'vo.kpRowStyle[k]', 'vo.opt.localeText[k]', //k 為 Object.keys 所得之自有鍵
        ])
        assert.equal(code.split('Object.create(null)').length - 1, 2, 'setobj 與 localeText 皆為無原型物件')

        //由 key 找欄者經 genFindColumns: 逐欄查找者(showKeys、getFilters、pasteText)於迴圈外建一次, 其餘 2 站(setHeadFilter、clearHeadFilter)只查一欄
        assert.equal(hits(/\bgenFindColumns\(/g).length, 1)
        assert.equal(hits(/let findColumns = genFindColumnsByApi\(api\)/g).length, 3)
        assert.equal(hits(/\bgenFindColumnsByApi\(/g).length, 5, '上列 3 站、findColumn 1 處與其定義')
        assert.equal(hits(/\bfindColumn\(api, key\)/g).length, 3, '定義 1 處與使用 2 站')
    })

    //R33、R20、R06 接線: 過濾、排序、文字化皆用共用函數, 不自寫
    it('UK8 過濾、auto 排序、文字化、依 key 取列匯入 w-component-vue 之共用函數, src 無自寫者', function() {
        for (let n of ['filterRowsByAll', 'autoComparator', 'cvCellText', 'getRowValue', 'pickRowsByKeys']) {
            assert.equal(code.split(`import ${n} from 'w-component-vue/src/js/${n}.mjs'`).length - 1, 1, n)
            assert.equal((code.match(new RegExp(`function ${n}\\(|let ${n} =`, 'g')) || []).length, 0, n)
        }
        assert.ok(!/window\.\w+ =/.test(code), '不新增全域名稱')
    })

})
