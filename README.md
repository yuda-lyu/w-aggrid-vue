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

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-aggrid-vue/module-WAggridVue.html).
