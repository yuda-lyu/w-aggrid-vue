//儲存格文字化 cvCellText、cvCellTextByParams 之單元測試(規則帳本 R06)
//層級 unit-: cvCellText 為元件碼所匯入之 w-component-vue 共用函數(匯入由 unit-ownKeys 之 UK8 釘住), 直接載入; cvCellTextByParams 為 WAggridVue.vue 之模組層函數而未匯出, 經 test/tools/vueScript.mjs 執行該檔取得(node, 不起瀏覽器); 畫面渲染由 e2e-display-objcell、e2e-kpCellFormat 驗
import assert from 'assert/strict'
import cvCellText from 'w-component-vue/src/js/cvCellText.mjs'
import { loadVueScript } from './tools/vueScript.mjs'


describe('unit-cellText:儲存格文字化(R06)', function() {

    let cvCellTextByParams = null

    before(async function() {
        this.timeout(60000)
        let r = await loadVueScript(['cvCellTextByParams'])
        cvCellTextByParams = r.cvCellTextByParams
    })

    //R06: null、undefined 為 '', 字串與數值原樣
    it('CT1 空值為空字串, 字串與數值原樣(含 Infinity)', function() {
        let cases = [[null, ''], [undefined, ''], ['', ''], ['abc', 'abc'], [' a ', ' a '], [0, '0'], [12.5, '12.5'], ['12.50', '12.50'], [Infinity, 'Infinity'], [-Infinity, '-Infinity']]
        for (let [v, e] of cases) {
            assert.equal(cvCellText(v), e, String(v))
        }
    })

    //R06: 物件、陣列、布林等為 JSON 字串; 轉換拋錯(循環參照)為 ''; BigInt 為十進位文字
    it('CT2 物件、陣列、布林為JSON字串, 轉換拋錯者為空字串, BigInt為十進位文字', function() {
        let c = { a: 1 }
        c.c = c
        let cases = [
            ['物件', { a: 1 }, '{"a":1}'],
            ['陣列', [1, 'a', { b: 2 }], '[1,"a",{"b":2}]'],
            ['空物件', {}, '{}'],
            ['空陣列', [], '[]'],
            ['true', true, 'true'],
            ['false', false, 'false'],
            ['toJSON回傳字串', { toJSON: () => 'x' }, '"x"'],
            ['循環參照', c, ''],
            ['BigInt', 5n, '5'],
        ]
        for (let [name, v, e] of cases) {
            assert.equal(cvCellText(v), e, name)
        }
    })

    //R06: 回傳值恆為字串; JSON.stringify 得 undefined 者(函數、Symbol、toJSON 回傳 undefined 或函數)同循環參照退為空字串, 不得回傳 undefined
    it('CT3 無法轉為JSON字串者為空字串, 不為undefined', function() {
        let cases = [
            ['函數', () => {}],
            ['類別', class {}],
            ['Symbol', Symbol('q')],
            ['toJSON回傳undefined', { toJSON: () => undefined }],
            ['toJSON回傳函數', { toJSON: () => () => {} }],
        ]
        for (let [name, v] of cases) {
            assert.equal(cvCellText(v), '', name)
        }
    })

    //R06: NaN 照原樣顯示, 不得為 JSON 之 'null'; 與下載檔之文字表示一致(R14 第 5 點)
    it('CT4 NaN顯示為NaN, 不為null', function() {
        assert.equal(cvCellText(NaN), 'NaN')
        assert.equal(cvCellText('NaN'), 'NaN')
        assert.equal(cvCellText('null'), 'null')
    })

    //R06: cvCellTextByParams 為預設 renderer 與 slot fallback 之入口: 有 kpCellFormat(bCellFormat 為 true)才用 valueFormatted, 兩來源皆經 cvCellText
    it('CT5 經cvCellTextByParams之兩個來源(原值、kpCellFormat之回傳值)規則相同', function() {
        assert.equal(cvCellTextByParams({ value: NaN }), 'NaN')
        assert.equal(cvCellTextByParams({ value: () => {} }), '')
        assert.equal(cvCellTextByParams({ value: 1, bCellFormat: true, valueFormatted: NaN }), 'NaN')
        assert.equal(cvCellTextByParams({ value: 1, bCellFormat: true, valueFormatted: Symbol('q') }), '')
        assert.equal(cvCellTextByParams({ value: 1, bCellFormat: true, valueFormatted: '1.00' }), '1.00')
        assert.equal(cvCellTextByParams({ value: 1, bCellFormat: true, valueFormatted: undefined }), '1', '未回傳者用原值')
        assert.equal(cvCellTextByParams({ value: { a: 1 }, valueFormatted: '[object Object]' }), '{"a":1}', '無 kpCellFormat 者不採用 ag-grid 自帶之 valueFormatted')
    })

})
