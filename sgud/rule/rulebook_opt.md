# 規則帳本:欄位 key、全表過濾、提示與選項有效值

本檔為 `rulebook.md` 之分冊,總說明與〈分冊索引〉見該檔.`F` 指 `src/components/WAggridVue.vue`.本檔各條晚於 2.1.108 起適用.

### R32 欄位 key 為字面鍵名,查找只認自有鍵

- **規則**:
  1. 以欄位 key 查對照表(`opt.kp*`、`kpConvertKeysWhenUploadData`、下載之 `kpColumnFormat`、語系字典)一律用 `getOwn(o, key, def)`:只認自有鍵,查無者為 def;**有此鍵者照原值回傳,值為 null、undefined 時亦然,不改為 def**.其後如何處置由各站點之判斷決定,逐項見下列〈值為 null 或 undefined 之結果〉.
  2. 取列之值一律用共用之 `w-component-vue/src/js/getRowValue.mjs`(晚於 2.1.109;原為本套件自寫一份):字面鍵名,不解析「.」;key 與物件內建成員同名(`constructor`、`toString` 等)時只認自有鍵,該列沒有即為 undefined(顯示空白).其餘鍵名照 `row[key]`,使以類別建立之列其 getter 仍可取值(與共用函數 `filterRowsByAll` 一致).列為原始值(字串、數字、布林)者一律 undefined;陣列同物件,照取索引與 `length`.原始值之列於畫面仍由 ag-grid 以 `data[field]` 取值(字串之列顯示字元與長度),只有本元件自取者(`getNowData`、下載、過濾、列樣式)為空.
  3. 寫列之值一律用 `setRowValue(row, key, v)`(wsemi `setOwnKey`):寫為自有鍵,不改變列之原型.
  4. `changeOpt` 依 `opt.keys` 整理之對照表(`setobj`)與 `localeText` 為無原型物件,各 key 皆有值,此後可直接以 `[key]` 取值;不得改為 `{}`.
  5. 不得以 lodash `get`、wsemi `haskey`、`obj[key]` 用變數 key 查使用端給予之物件.
  6. ag-grid 之欄以 `column.getColDef().field` 對應 key,不用 colId:key 重複或與內建成員同名時 colId 為 `<key>_1`.由 key 找一欄用 `findColumn`;於迴圈內逐 key 找欄者(showKeys、getFilters、pasteText),於迴圈外呼叫一次 `genFindColumnsByApi(api)` 取得查找函數,不逐次重掃全部欄.一個 key 可對應多欄(重複之 key);兩端皆以文字比對,故 `opt.keys` 給數值者以數值或其文字皆可查得;查無對應者退回以 colId 比對.交給 ag-grid 之方法時給 Column 物件或其 colId.
  7. gridOptions 設 `suppressFieldDotNotation`,ag-grid 亦以字面鍵讀寫.內建成員名之欄另給 `valueGetter`、`valueSetter`(ag-grid 自身以 `data[field]` 取值).
  8. 元件所持之 `vo.keys` 為 `opt.keys` 之副本;就地改動 `opt.keys` 仍會更新表格(`vo.keysOpt` 供偵測).
  9. **值為 null、undefined 者等同未給**(晚於 2.1.110):`kpHead`、`kpHeadAlignH`、`kpCellAlignH`、`kpHeadSort`、`kpConvertKeysWhenUploadData`.前四者於 `changeOpt` 之 `setobj` 給第 4 引數 `emptyAsDef`,使整理後之值即為預設,畫面與下載同一來源;後者於 `uploadData` 以 `isGiven` 判斷.其餘對照表以 null 表示關閉或沿用各自之判準,不改.
  10. **數值之 key**(晚於 2.1.110):`opt.keys` 可含有限數值.交給 ag-grid 之 `field` 為其文字(`cvKeyText`);原值存於 colDef 之 `cellRendererParams.key`,由 `getDefKey` 取回,故各回呼、事件、slot 與 `getDisplayDataKeys` 交出之 `key` 為 `opt.keys` 所給之原值(與 w-smptable-vue 一致).不存於 colDef 之 `context`:ag-grid 會印警告.各對照表、`showKeys`、`setHeadFilter`、`clearHeadFilter`、`pasteText` 之起點欄、上傳表頭以數值或其文字給予皆對得上;`kpHead` 未給者表頭為其文字.`getFilters` 交出之過濾模型不含 key.同時給 `1` 與 `'1'` 者為重複之欄:各顯示一欄,由 key 找一欄者取第一欄.NaN、Infinity 與其他型別不在此條(第 9 節).
- **值為 null 或 undefined 之結果**(如 `kpHeadFilter: { a: null }`;兩者結果相同,皆不拋錯;2027-01-02 以真瀏覽器逐項比較{未給、null、undefined、有效值}四種,由 `e2e-kpEmpty` 釘住):

  | 對照表 | 該欄之結果 | 與未給 |
  |---|---|---|
  | `kpHeadFilter` | 關閉過濾,無過濾輸入框 | 不同 |
  | `kpCellEditable` | 不可編輯 | 不同 |
  | `kpHeadDrag` | 不可拖曳調整欄序 | 不同 |
  | `kpHeadFocusHighlight` | 不顯示聚焦框 | 不同 |
  | `kpHeadSortMethod` | 不用 `defHeadSortMethod`,改用 ag-grid 內建比較 | 不同 |
  | `kpHeadSort` | 依 `defHeadSort`;要關閉須給 `false` | 相同(規則 9) |
  | `kpHead` | 表頭為該 key;下載之表頭(`useHead: true`)相同 | 相同(規則 9) |
  | `kpHeadAlignH`、`kpCellAlignH` | 依 `defHeadAlignH`、`defCellAlignH` | 相同(規則 9) |
  | `kpHeadHide`、`kpHeadFixLeft`、`kpHeadFilterType`、`kpHeadCheckBox`、`kpHeadWidth`、`kpRowDrag`、`kpRowStyle`、`kpColStyle`、`kpColSpan`、`kpCellFormat` | 同未給 | 相同 |
  | `localeText` | 用內建文字(R24);`opt.debug` 為 `true` 時提示無效 | 只多提示 |
  | 下載之 `kpColumnFormat` | 不給格式 | 相同 |
  | `kpConvertKeysWhenUploadData` | 該表頭不轉換 | 相同(規則 9) |
- **單一擁有者**:`src/js/getOwn.mjs`、`src/js/setRowValue.mjs`、`src/js/genFindColumns.mjs`,共用之 `w-component-vue/src/js/getRowValue.mjs`;F 模組層 `cvKeyText`、`getDefKey`、`getColumnKey`、`genFindColumnsByApi`、`findColumn`.
- **盤點**:`git grep -nE '\bget\(|haskey\(|\[(key|k|colKey|field)\]' -- src/components src/js`;判準由 `unit-ownKeys` 之 UK7 逐站釘住(lodash `get` 之路徑只有固定字串或索引;`haskey` 只有 2 處且鍵為固定名稱;`[key]` 只對無原型對照表,`[k]` 只對 `Object.keys` 所得者).
- **站點**:表頭名稱、欄寬、對齊、排序、過濾、拖曳、核選、隱藏、列樣式、欄樣式、欄合併、可編輯、格式化、下載表頭與格式、上傳表頭轉換、語系字典、投影、貼上寫入、下載取值、上傳檢查:皆已套.
- **測試**:`test/unit-ownKeys.test.mjs` 之 UK1～UK3、UK7;`test/unit-vueFuns.test.mjs` 之 VF15、VF16(查找欄位之對照與逐 key 不重掃)、VF24(貼上之起點欄與 key 重複之欄);`test/e2e-ownKeys.test.mjs` 之 OK1～OK12(5 個特殊鍵各走顯示、編輯、貼上、上傳、下載、過濾、showKeys;含「.」之鍵;重複之鍵);`test/unit-getLangText.test.mjs` 之 UG4;`test/e2e-kpEmpty.test.mjs` 之 KE1(19 個對照表 × 4 種狀態)～KE4(規則 9);`test/e2e-numKeys.test.mjs` 之 NK1～NK11(規則 10);`test/unit-rowsFrom.test.mjs` 之 RU10(上傳表頭之轉換).上傳檔之表頭為 `__proto__` 者由上游讀檔時遺失,不在測試內(〈回饋〉已記).
- **來源**:2026-12-30 ag1876 外審.

### R33 filterall 逐欄比對顯示文字,是否過濾與實際過濾同一判準

- **規則**:
  1. 過濾一律用 `w-component-vue/src/js/filterRowsByAll.mjs`,`keys` 給 `vo.keys`(含隱藏欄,不含不在 keys 內者),`getText` 給 `genGetCellText`:文字同畫面(`cvCellTextByParams`,有 kpCellFormat 者為格式化後之文字;函數之 params 為 null).逐欄比對,任一欄含關鍵字即保留,區分大小寫,不跨欄;陣列為任一關鍵字.
  2. 有效關鍵字為非空字串與數字(NaN 除外);其餘視同未給.`hasFilterall` 以同一共用函數對空陣列之回傳是否為同一參照判斷(無有效關鍵字時回傳輸入之同一陣列),不另寫有效性判斷;它同時決定列拖曳停用(`suppressRowDrag`)、寫回守門(R23 規則 5、6)與 `filterChange` 之 isFilter.
  3. 格式化函數拋錯時該格以原值比對,同一次過濾同一欄提示一次(R28).讀取欄位值即拋錯者(列以取值函數提供該欄)該欄視為空文字,其餘欄照常比對,同一次過濾只提示一次(第一個拋錯之欄);以共用函數之 `onError` 接手,不另寫 `try/catch`.此處只保證過濾本身不中斷.下列三處於過濾之外亦會讀取,拋錯者表格仍無法正常顯示(新舊相同,2027-01-01 真瀏覽器實測):①第一列(ag-grid 以它推斷欄之型別);②未凍結之列之自有取值函數(Vue 走訪列之自有鍵);③顯示中之欄(ag-grid 繪製該格).故可用者為隱藏欄,且取值函數由類別定義或列已凍結.
  4. 列數據與 filterall 皆未變而結果相同時沿用前次之陣列(`vo.filterLast`):給 ag-grid 新陣列即重新載入數據並觸發 rowsChange,使用端於 rowsChange 內重繪並給新 opt 者會反覆觸發.列數據是否改變以 `rowsMark` 判斷(讀各列全部欄位,就地改值亦偵測得到).
- **單一擁有者**:F 之 computed `filterRows`、`hasFilterall`、`rowsMark`,模組層 `genGetCellText`.
- **盤點**:`git grep -nE 'filterRowsByAll\(|hasFilterall|vo\.filterall' -- src/components/WAggridVue.vue`.
- **測試**:`test/e2e-filterall.test.mjs` 之 FA1～FA12;`test/unit-vueFuns.test.mjs` 之 VF22(讀取拋錯)、VF25(相依之登記讀到各列全部欄位);`test/unit-ownKeys.test.mjs` 之 UK5、UK8;`test/e2e-rowDragFilter.test.mjs`(列拖曳).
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
  3. **[當時]以呼叫 showKeys 當下之 `opt` 為準**(晚於 2.1.109):`changeOpt` 於下一次更新才執行,同一更新週期內先改 `keys` 或 `kpHeadHide` 再呼叫 showKeys 者,表格仍為舊欄位;`showKeys` 以 `getShownBase` 讀當下之 `opt`,與已套用者不同時改依新設定推得結果並記為所依之設定,其後之 `changeOpt` 判為內容未變而沿用.反之先呼叫 showKeys 再改者,`changeOpt` 判為內容改變而以新設定為準.`opt` 無效而不更新表格者,以已套用之設定為準.
  4. **限制**:宿主整個換新 `opt` 物件者,元件之 prop 於宿主下一次更新才改變,同一週期內呼叫 showKeys 時元件無從得知新設定;須於 `$nextTick` 後再呼叫(JSDoc、README 已載).
- **單一擁有者**:F 之方法 `syncShown`、`showKeys` 與模組層 `getShownBase`,套用於 `keys2columns`.
- **盤點**:`git grep -nE 'vo\.shown(Base)?\b|syncShown\(' -- src/components/WAggridVue.vue`(11 筆)、`git grep -n 'getShownBase(' -- src/components/WAggridVue.vue`(3 筆:定義 1、syncShown 1、showKeys 1).
- **測試**:`test/e2e-optKeep.test.mjs` 之 KP1～KP3、KP10(兩種次序各改 `keys`、`kpHeadHide`)、KP11(換新物件後於 `$nextTick` 呼叫);`test/unit-vueFuns.test.mjs`(getShownBase 與同週期各案).
- **來源**:2026-12-30 ag1876 外審;2027-01-01 ag2014 複審.

### R36 選項之有效值:過濾器種類、欄寬、欄合併;排序之 'auto'

- **規則**:
  1. 過濾器種類只有 `num`、`text`、`time`(`HEAD_FILTER_TYPES`).`defHeadFilterType` 無效時為 `num`,`kpHeadFilterType` 各欄未給或無效時為 `defHeadFilterType`;有給而無效者於 `opt.debug` 為 `true` 時提示(R01).`set` 須 ag-grid 企業版,社群版只出現無法輸入之過濾框,故不列為有效值.
  2. `defHeadMinWidth`、`defHeadMaxWidth`、`kpHeadWidth` 皆經 `cvWidth`:0 以上之有限數值或其數字字串,其餘視為未給.不用 wsemi `cdbl`(Infinity 會轉為最大有限值).
  3. `kpColSpan` 函數之回傳值為 1 以上之整數(含整數字串)才採用,其餘為 1.
  4. 排序之 `'auto'` 直接用 `w-component-vue/src/js/autoComparator.mjs`,不自寫;含千分位符號或組合字元之文字依文字排序(JSDoc 已載).
  5. 元件銷毀時取消未執行之去抖動任務(`vo.dbc`、`vo.dbcFade`).
  6. 儲存格編輯後之重繪(`refresh`)於 `redrawRows` 之後立即執行 ag-grid 已排定之繪製(`flushAllAnimationFrames`),使該列不出現空白之一幀.
- **單一擁有者**:F 之 `changeOpt`、`keys2columns`、`refresh`、`beforeDestroy`;`src/js/cvWidth.mjs`.
- **盤點**:`git grep -nE 'HEAD_FILTER_TYPES|cvWidth\(|ispint\(|autoComparator|dbc(Fade)?\.cancel|flushAllAnimationFrames' -- src/components/WAggridVue.vue`.
- **測試**:`test/e2e-optKeep.test.mjs` 之 KP4～KP9;`test/unit-ownKeys.test.mjs` 之 UK4、UK6.
- **來源**:2026-12-30 ag1876 外審.

### R37 使用端函數拋錯或回傳不合約定時之處置

- **規則**(晚於 2.1.109;跨套件原則:使用端函數失敗時只影響其所涉之處):
  1. 顯示所用之使用端函數拋錯時,只有所涉之處改用替代結果,表格其餘照常顯示,錯誤不外傳:

     | 選項 | 拋錯 | 回傳不合約定 |
     |---|---|---|
     | `kpCellFormat`(畫面) | 該格顯示原值(同回傳 null) | 不檢查,原樣交給 ag-grid(R07) |
     | `kpRowStyle` | 該列不套任何樣式,含其他鍵之函數已給者 | 不檢查 |
     | `genRowsPinnTop`、`genRowsPinnBottom`(後者晚於 2.1.110) | 視為沒有該側之列(該側既有之列清除),另一側照常 | 非陣列者同左;回傳 Promise 者另接手其失敗 |

  2. 各以 `console.error` 提示一次,寫明選項名(`logFunThrew`、`logFunReturn`);同一則提示於同一份設定(自上次 `changeOpt` 起)只輸出一次,換 `opt` 後重新計次(`vo.funIssues`).此等函數逐格或逐列呼叫,不去重則大量列時洗版.
  3. 提示之內容依 R28:只含欄位 key 與錯誤類別或值之形狀;拋出之錯誤本身經 `opt.logDetail`、`opt.funLog` 交出.
  4. **不適用**:下載時之 `kpCellFormat`、三個下載掛鉤、`beforeUpload` 拋錯者原樣傳出(R02:呼叫端可接收);filterall 比對時依 R33;事件回呼(rowClick、cellChange 等)與 `kpColStyle`、`kpColSpan`、排序函數不在本條.
  5. 必須當場取得結果者用 `try/catch`,不用 `pm2resolve`;`genRowsPinnTop`、`genRowsPinnBottom` 誤給 async 函數者,拒收前以 `pm2resolve` 接手其失敗,不成為未處理之 rejection.
- **單一擁有者**:F 模組層 `isFirstFunIssue`、`logFunThrew`、`logFunReturn`;站點為 `keys2columns` 之 valueFormatter、`agGetRowStyle`、`applyRowsPinn`(置頂與置底共用,R29).
- **盤點**:`git grep -nE '\blogFun(Threw|Return)\(vo,' -- src/components/WAggridVue.vue`(6 筆:定義 2、呼叫 4).
- **測試**:`test/e2e-funThrew.test.mjs` 之 FT1～FT6;`test/e2e-pinnedRows.test.mjs` 之 PN20、PN22、PN23;`test/unit-vueFuns.test.mjs`;`test/unit-diagSites.test.mjs` 之 DS3、DS4.
- **來源**:2027-01-01 ag2014(主控裁定).
