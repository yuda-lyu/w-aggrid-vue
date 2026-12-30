# 規則帳本:欄位 key、全表過濾、提示與選項有效值

本檔為 `rulebook.md` 之分冊,總說明與〈分冊索引〉見該檔.`F` 指 `src/components/WAggridVue.vue`.本檔各條晚於 2.1.108 起適用.

### R32 欄位 key 為字面鍵名,查找只認自有鍵

- **規則**:
  1. 以欄位 key 查對照表(`opt.kp*`、`kpConvertKeysWhenUploadData`、下載之 `kpColumnFormat`、語系字典)一律用 `getOwn(o, key, def)`:只認自有鍵,查無或值為 null、undefined 者為 def.
  2. 取列之值一律用 `getRowValue(row, key)`:字面鍵名,不解析「.」;key 與物件內建成員同名(`constructor`、`toString` 等)時只認自有鍵,該列沒有即為 undefined(顯示空白).其餘鍵名照 `row[key]`,使以類別建立之列其 getter 仍可取值(與共用函數 `filterRowsByAll` 一致).
  3. 寫列之值一律用 `setRowValue(row, key, v)`(wsemi `setOwnKey`):寫為自有鍵,不改變列之原型.
  4. `changeOpt` 依 `opt.keys` 整理之對照表(`setobj`)與 `localeText` 為無原型物件,各 key 皆有值,此後可直接以 `[key]` 取值;不得改為 `{}`.
  5. 不得以 lodash `get`、wsemi `haskey`、`obj[key]` 用變數 key 查使用端給予之物件.
  6. ag-grid 之欄以 `column.getColDef().field` 對應 key,不用 colId:key 重複或與內建成員同名時 colId 為 `<key>_1`.由 key 找欄用 `findColumn`、`findColumns`;交給 ag-grid 之方法時給 Column 物件或其 colId.
  7. gridOptions 設 `suppressFieldDotNotation`,ag-grid 亦以字面鍵讀寫.內建成員名之欄另給 `valueGetter`、`valueSetter`(ag-grid 自身以 `data[field]` 取值).
  8. 元件所持之 `vo.keys` 為 `opt.keys` 之副本;就地改動 `opt.keys` 仍會更新表格(`vo.keysOpt` 供偵測).
- **單一擁有者**:`src/js/getOwn.mjs`、`src/js/getRowValue.mjs`、`src/js/setRowValue.mjs`;F 模組層 `getColumnKey`、`findColumn`、`findColumns`.
- **盤點**:`git grep -nE '\bget\(|haskey\(|\[(key|k|colKey|field)\]' -- src/components src/js`;判準由 `unit-ownKeys` 之 UK7 逐站釘住(lodash `get` 之路徑只有固定字串或索引;`haskey` 只有 2 處且鍵為固定名稱;`[key]` 只對無原型對照表,`[k]` 只對 `Object.keys` 所得者).
- **站點**:表頭名稱、欄寬、對齊、排序、過濾、拖曳、核選、隱藏、列樣式、欄樣式、欄合併、可編輯、格式化、下載表頭與格式、上傳表頭轉換、語系字典、投影、貼上寫入、下載取值、上傳檢查:皆已套.
- **測試**:`test/unit-ownKeys.test.mjs` 之 UK1～UK3、UK7;`test/e2e-ownKeys.test.mjs` 之 OK1～OK12(5 個特殊鍵各走顯示、編輯、貼上、上傳、下載、過濾、showKeys;含「.」之鍵;重複之鍵);`test/unit-getLangText.test.mjs` 之 UG4.上傳檔之表頭為 `__proto__` 者由上游讀檔時遺失,不在測試內(〈回饋〉已記).
- **來源**:2026-12-30 ag1876 外審.

### R33 filterall 逐欄比對顯示文字,是否過濾與實際過濾同一判準

- **規則**:
  1. 過濾一律用 `w-component-vue/src/js/filterRowsByAll.mjs`,`keys` 給 `vo.keys`(含隱藏欄,不含不在 keys 內者),`getText` 給 `genGetCellText`:文字同畫面(`cvCellTextByParams`,有 kpCellFormat 者為格式化後之文字;函數之 params 為 null).逐欄比對,任一欄含關鍵字即保留,區分大小寫,不跨欄;陣列為任一關鍵字.
  2. 有效關鍵字為非空字串與數字(NaN 除外);其餘視同未給.`hasFilterall` 以同一共用函數對空陣列之回傳是否為同一參照判斷(無有效關鍵字時回傳輸入之同一陣列),不另寫有效性判斷;它同時決定列拖曳停用(`suppressRowDrag`)、寫回守門(R23 規則 5、6)與 `filterChange` 之 isFilter.
  3. 格式化函數拋錯時該格以原值比對,同一次過濾同一欄提示一次(R28).
  4. 列數據與 filterall 皆未變而結果相同時沿用前次之陣列(`vo.filterLast`):給 ag-grid 新陣列即重新載入數據並觸發 rowsChange,使用端於 rowsChange 內重繪並給新 opt 者會反覆觸發.列數據是否改變以 `rowsMark` 判斷(讀各列全部欄位,就地改值亦偵測得到).
- **單一擁有者**:F 之 computed `filterRows`、`hasFilterall`、`rowsMark`,模組層 `genGetCellText`.
- **盤點**:`git grep -nE 'filterRowsByAll\(|hasFilterall|vo\.filterall' -- src/components/WAggridVue.vue`.
- **測試**:`test/e2e-filterall.test.mjs` 之 FA1～FA11;`test/unit-ownKeys.test.mjs` 之 UK5、UK8;`test/e2e-rowDragFilter.test.mjs`(列拖曳).
- **來源**:2026-12-30 ag1876 外審.

### R34 提示內容由各元素自己之監聽函數持有

- **規則**:
  1. cell-tooltip、head-tooltip 之內容只存在於該儲存格或表頭元素之 `onmouseenter` 監聽函數(property)內;不得使用全域函數、模組層內容表、行內事件屬性(頁面之內容安全政策可禁止行內事件;同頁載入兩份套件時全域函數互相覆蓋;內容表只增不減).
  2. 內容於 slot 掛載時取靜態 HTML 快照;為空字串時不掛監聽(wsemi `domTooltip` 於內容為空時改取元素自身之 HTML).
  3. 儲存格被回收(換列、捲出、隱藏該欄、銷毀表格)與表頭組件銷毀時,移除監聽並收起顯示中之提示.儲存格之渲染組件於值更新、開始編輯時亦會銷毀,該兩者不移除:故於下一個 microtask 判斷監聽函數仍為自己且非編輯中才移除.
- **單一擁有者**:F 模組層 `bindTooltip`、`unbindTooltip`、`getTooltipHtml`.
- **盤點**:`git grep -nE 'bindTooltip\(|domTooltip\(|onmouseenter|window\.[a-zA-Z]+ *=' -- src/components/WAggridVue.vue`(`window.… =` 須為 0).
- **測試**:`test/e2e-tooltip.test.mjs` 之 TT1～TT9.
- **來源**:2026-12-30 ag1876 外審.

### R35 showKeys 之結果於無關設定變更時保留

- **規則**:
  1. opt 任一變更都會重給 ag-grid 欄位定義;`keys` 與 `kpHeadHide` 之內容皆與最近一次 showKeys 當時相同者,沿用其顯示、隱藏與欄序(`vo.shown`);任一內容改變(依內容比對,不依參照;含就地改動)即以新設定為準並捨棄.
  2. 所沿用者只有顯示與欄序;欄寬、排序等狀態之處置同改前.
- **單一擁有者**:F 之方法 `syncShown`、`showKeys`,套用於 `keys2columns`.
- **盤點**:`git grep -nE 'vo\.shown(Base)?\b|syncShown\(' -- src/components/WAggridVue.vue`.
- **測試**:`test/e2e-optKeep.test.mjs` 之 KP1～KP3.
- **來源**:2026-12-30 ag1876 外審.

### R36 選項之有效值:過濾器種類、欄寬、欄合併;排序之 'auto'

- **規則**:
  1. 過濾器種類只有 `num`、`text`、`time`(`HEAD_FILTER_TYPES`).`defHeadFilterType` 無效時為 `num`,`kpHeadFilterType` 各欄未給或無效時為 `defHeadFilterType`;有給而無效者提示(R01).`set` 須 ag-grid 企業版,社群版只出現無法輸入之過濾框,故不列為有效值.
  2. `defHeadMinWidth`、`defHeadMaxWidth`、`kpHeadWidth` 皆經 `cvWidth`:0 以上之有限數值或其數字字串,其餘視為未給.不用 wsemi `cdbl`(Infinity 會轉為最大有限值).
  3. `kpColSpan` 函數之回傳值為 1 以上之整數(含整數字串)才採用,其餘為 1.
  4. 排序之 `'auto'` 直接用 `w-component-vue/src/js/autoComparator.mjs`,不自寫;含千分位符號或組合字元之文字依文字排序(JSDoc 已載).
  5. 元件銷毀時取消未執行之去抖動任務(`vo.dbc`、`vo.dbcFade`).
  6. 儲存格編輯後之重繪(`refresh`)於 `redrawRows` 之後立即執行 ag-grid 已排定之繪製(`flushAllAnimationFrames`),使該列不出現空白之一幀.
- **單一擁有者**:F 之 `changeOpt`、`keys2columns`、`refresh`、`beforeDestroy`;`src/js/cvWidth.mjs`.
- **盤點**:`git grep -nE 'HEAD_FILTER_TYPES|cvWidth\(|ispint\(|autoComparator|dbc(Fade)?\.cancel|flushAllAnimationFrames' -- src/components/WAggridVue.vue`.
- **測試**:`test/e2e-optKeep.test.mjs` 之 KP4～KP9;`test/unit-ownKeys.test.mjs` 之 UK4、UK6.
- **來源**:2026-12-30 ag1876 外審.
