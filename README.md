# w-aggrid-vue
A wrapper for ag-grid-vue.

![language](https://img.shields.io/badge/language-JavaScript-orange.svg) 
[![language](https://img.shields.io/badge/vue-2.x-brightgreen.svg)](https://github.com/vuejs/vue) 
[![npm version](http://img.shields.io/npm/v/w-aggrid-vue.svg?style=flat)](https://npmjs.org/package/w-aggrid-vue) 
[![license](https://img.shields.io/npm/l/w-aggrid-vue.svg?style=flat)](https://npmjs.org/package/w-aggrid-vue) 
[![npm download](https://img.shields.io/npm/dt/w-aggrid-vue.svg)](https://npmjs.org/package/w-aggrid-vue) 
[![npm download](https://img.shields.io/npm/dm/w-aggrid-vue.svg)](https://npmjs.org/package/w-aggrid-vue) 
[![jsdelivr download](https://img.shields.io/jsdelivr/npm/hm/w-aggrid-vue.svg)](https://www.jsdelivr.com/package/npm/w-aggrid-vue)

## 定位

以ag-grid呈現排序、過濾與編輯表格之Vue2元件

## 何時用 / 不適用

- 適用:以 `opt`(`keys` 欄位、`rows` 資料)顯示資料表,需要表頭排序與過濾(num、text、time)、儲存格編輯、核選方塊、列拖曳、固定欄
- 適用:需要置頂或置底列、欄合併(col span)、貼上文字,或以元件方法把表格下載為 Excel、由 Excel 上傳取代或附加資料
- 不適用:要現成的資料名稱與說明欄、新增與刪除列、Excel 上傳下載按鈕之編輯表格,請用 w-table-vue
- 不適用:只要把 JSON 以巢狀表格展示者,請用 w-jsonview-table

## API 一覽

<!-- wpt:api:start files=components/WAggridVue.vue -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| WAggridVue | [opt], opt.keys, opt.rows, [opt.kpHead], [opt.defHeadMinWidth], [opt.defHeadMaxWidth], [opt.kpHeadWidth], [opt.defHeadAlignH], [opt.kpHeadAlignH], [opt.defHeadSort], [opt.kpHeadSort], [opt.defHeadSortMethod], [opt.kpHeadSortMethod], [opt.kpHeadFixLeft], [opt.defHeadFilter], [opt.kpHeadFilter], [opt.defHeadFilterType], [opt.kpHeadFilterType], [opt.defHeadDrag], [opt.kpHeadDrag], [opt.kpHeadCheckBox], [opt.kpHeadFocusHighlight], [opt.kpHeadHide], [opt.kpRowStyle], [opt.kpRowDrag], [opt.genRowsPinnTop], [opt.genRowsPinnBottom], [opt.kpColStyle], [opt.kpColSpan], [opt.defCellAlignH], [opt.kpCellAlignH], [opt.defCellEditable], [opt.kpCellEditable], [opt.kpCellFormat], [opt.kpConvertKeysWhenUploadData], [opt.rowsChange], [opt.rowClick], [opt.rowDbClick], [opt.rowChange], [opt.rowChecked], [opt.rowMouseEnter], [opt.rowMouseLeave], [opt.cellClick], [opt.cellDbClick], [opt.cellChange], [opt.cellMouseEnter], [opt.cellMouseLeave], [opt.filterChange], [opt.autoFitColumn], [opt.language], [opt.localeText], [opt.showOverlayWhenFilteredEmpty], [opt.logDetail], [opt.funLog], [height], [filterall] |  |

<!-- wpt:api:end -->

## Example
To view some examples for more understanding, visit examples:

> **all examples:** [web](https://yuda-lyu.github.io/w-aggrid-vue/examples/app.html) [[source code](https://github.com/yuda-lyu/w-aggrid-vue/blob/master/docs/examples/app.html)]

## Installation

### Using npm(ES6 module):
```alias
npm i w-aggrid-vue
```

### In a browser(UMD module):

Add script for vue.
```alias
<script src="https://cdn.jsdelivr.net/npm/vue@2.x/dist/vue.min.js"></script>
```

Add script for w-aggrid-vue, ag-grid-community and ag-grid-vue have been bundled into the umd file(css included), only vue is required.
```alias
<script src="https://yuda-lyu.github.io/w-aggrid-vue/dist/w-aggrid-vue.umd.js"></script>
```

## 用法

單一元件,以 `opt` 傳入欄位與資料(取自 `src/AppSimpleData.vue`,資料改為內嵌三列):

```vue
<template>
    <w-aggrid-vue style="width:620px;" :opt="opt"></w-aggrid-vue>
</template>

<script>
import WAggridVue from 'w-aggrid-vue'

export default {
    components: { WAggridVue },
    data: function() {
        return {
            opt: {
                keys: ['make', 'model', 'price'],
                kpHeadFilterType: { make: 'text', model: 'text', price: 'num' },
                rows: [
                    { make: 'Toyota', model: 'Celica', price: 35000 },
                    { make: 'Ford', model: 'Mondeo', price: 32000 },
                    { make: 'Porsche', model: 'Boxter', price: 72000 },
                ],
            },
        }
    },
}
</script>
```

## Breaking changes

版本晚於 2.1.108:

- **`filterall` 改為逐欄比對畫面顯示之文字**:任一欄之文字含關鍵字即保留該列(區分大小寫);原本把各欄之值接成一段文字比對,跨兩欄才成立之關鍵字也會命中.只比對 `opt.keys` 內之欄位(含隱藏欄),有 `opt.kpCellFormat` 之欄以格式化後之文字比對.給陣列時任一關鍵字命中即保留,給數字時以其文字比對,其他無效值(如 `null`)視同未給而顯示全部列.
- **欄位 key 一律為字面鍵名**:含 `.` 之 key(如 `'a.b'`)讀寫列之 `'a.b'` 鍵,不再解析為巢狀路徑.要顯示巢狀值者,請先攤平為單層欄位再給予 `opt.rows`.
- **`opt.defHeadFilterType` 與 `opt.kpHeadFilterType` 不再接受 `'set'`**:可用值為 `'num'`、`'text'`、`'time'`.`opt.defHeadFilterType` 無效時為 `'num'`,`opt.kpHeadFilterType` 之某欄無效時為 `opt.defHeadFilterType`,並於 console 提示.
- **`showKeys` 切換之欄位於其他設定變更後保留**:原本改變 `opt` 之任一設定都會還原為 `opt.kpHeadHide` 之顯示.要還原者請改變 `opt.keys` 或 `opt.kpHeadHide` 之內容,或再次呼叫 `showKeys`.
- **`opt.keys` 有重複之 key 時,slot 之 `key` 與 `getDisplayDataKeys` 皆為原 key**:原本第二欄為 `<key>_1`.
- **欄寬與欄合併之無效值採預設**:`opt.defHeadMinWidth`、`opt.defHeadMaxWidth`、`opt.kpHeadWidth` 須為 0 以上之有限數值或其數字字串,其餘視為未給;`opt.kpColSpan` 函數之回傳值須為 1 以上之整數,其餘視為 1(原本小數會取整).
- **以鍵盤貼上時,只採用發生於該表格內之貼上**:先在頁面他處貼上之文字不再用於表格.

版本晚於 2.1.107:

- **儲存格一律顯示為文字,不解析為 HTML**:沒有使用 `cell-render` slot 之欄,資料值與 `opt.kpCellFormat` 之回傳值一律照原文顯示(`<b>a</b>` 顯示為這 8 個字元),與只使用 `cell-tooltip` slot 時相同.要顯示元素、樣式或連結者改用 `cell-render` slot.

版本晚於 2.1.105:

- **下載之 `opt.funGetKeysHook` 回傳含 `Infinity` 或 `-Infinity` 之陣列時同步拋錯**(`funGetKeysHook must return an array of non-empty strings`):原本照常產檔,但該欄之後各欄之資料左移一欄,與表頭不符.請自陣列移除該元素.

版本晚於 2.1.103:

- **貼上(Ctrl+V 與 `pasteText`)保留空白儲存格、空白列與儲存格之頭尾空白**:原本先去除全文與各列之頭尾空白(含 `\t`)並捨棄空白列,使首欄空白之列左移一欄、列尾空白之儲存格不變更、空白列之後各列上移.現在空白儲存格寫入空字串(清除該格原值);整列空白之列,複製多欄者該列仍有 `\t`,各欄皆清除,沒有 `\t` 者只有一個空白儲存格,只清除起點欄;文字結尾恰一個換行不算一列,其後每多一個換行即多一列空白列.
- **含換行或 `\t` 之儲存格貼為一格**:試算表以 `"` 包住之儲存格會去除外層引號並將 `""` 還原為 `"`;原本拆成多列或多欄且留下引號.引號內沒有換行也沒有 `\t` 者(如 `"abc"`)仍照原文貼上.
- **各列欄數可不同**:依各列自己之欄數寫入,該列沒有給予之欄不變更;原本以首列之欄數為準,後續列較長者被截,較短者寫入 `undefined`.
- **沒有可寫入之儲存格時不更新表格**:文字為空、所對之儲存格皆不可編輯或超出表格者,不再觸發表格更新,也不改動宿主之 `opt.rows`.
- **每次複製貼上之文字只用一次**:按下 Ctrl+V 而表格沒有收到貼上事件時(如宿主攔下該事件),不再貼上前一次之內容.
- **`pasteText` 之文字非字串時不變更任何儲存格**:原本數值、布林、物件等會轉為字串貼上(如 `123` 貼為 `'123'`),請先自行轉為字串.

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-aggrid-vue/module-WAggridVue.html).
