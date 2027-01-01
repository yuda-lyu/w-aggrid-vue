# 規則帳本:儲存格、表頭、過濾與覆蓋層

本檔為 `rulebook.md` 之分冊(2026-12-26 起,只搬移),總說明與〈分冊索引〉見該檔.內文之「本檔」「上節」「下表」等為拆分前之說法,所引之條號與節依〈分冊索引〉找到所在之檔.

### R06 儲存格文字只經 cvCellText;valueFormatted 以 bCellFormat 門控

- **規則**:預設 cellRenderer 與 CellSlotRenderer 之 fallback 一律經 `cvCellTextByParams` → `cvCellText`:null、undefined 為 '',字串與數值(含 ±Infinity)為 cstr,NaN(以 wsemi `isnan` 判)為 'NaN'(`JSON.stringify` 會得 'null',與空值及字串 'null' 無從分辨),BigInt 為十進位文字,其餘(物件、陣列、布林等)為 `JSON.stringify`,無法轉為 JSON 字串者(循環參照而拋錯;函數、Symbol、toJSON 回 undefined 者得 undefined)為 '';**回傳值恆為字串**.`cvCellText` 晚於 2.1.108 起匯入共用之 `w-component-vue/src/js/cvCellText.mjs`,本套件不自寫.**文字只以文字節點輸出**:預設 cellRenderer 回傳 `<span>` 元素並以 `textContent` 寫入,不得回傳字串(ag-grid 會解析為 HTML),也不得回傳元素以外之物件(ag-grid 會當 DOM 節點 appendChild 而拋錯,並中斷整表渲染);fallback 由 Vue 之 `h('span', 文字)` 輸出,兩路徑之 DOM 相同.只有該欄有 kpCellFormat 時(cellRendererParams.bCellFormat 為 true)才採用 valueFormatted;slot props 之 valueFormatted 亦同,否則 ag-grid 對推斷為物件之欄自帶之 '[object Object]' 會流入.
- **單一擁有者**:w-component-vue 之 `cvCellText`;F 模組層 `cvCellTextByParams`、`genGetCellText`(供 filterall 取同一文字,R33).
- **盤點**:`git grep -nE 'cvCellText(ByParams)?\(|bCellFormat' -- src/components/WAggridVue.vue`(12 筆)
- **站點**:預設 renderer 2621、CellSlotRenderer fallback 538、cell-render slot props 532、cell-tooltip slot props 545、cellRendererParams 2616 與 2624:皆已套.
- **對稱**:下載之 null 亦輸出 ''、NaN 亦輸出 'NaN'(R14),與畫面一致.
- **已知限制**:無效日期(`new Date(NaN)`)之 toJSON 回傳 null,仍顯示 'null'.
- **測試**:`test/unit-cellText.test.mjs` 之 CT1–CT5(匯入共用之 cvCellText,並取元件原始碼之 `cvCellTextByParams` 以 node 執行:空值、字串與數值、物件與陣列、無法轉為 JSON 字串者、NaN,及經 `cvCellTextByParams` 之兩個來源)、`test/e2e-display-objcell.test.mjs` 之 OC1(16 格)、`test/e2e-display-text.test.mjs` 之 DT1～DT4(含標籤與實體之文字於顯示、格式化、更新、編輯後皆原樣)、`test/e2e-display-slots.test.mjs` 之 S1、`test/e2e-kpCellFormat.test.mjs`(無 kpCellFormat 之物件欄仍顯示 JSON 字串).
- **來源**:2026-09-04 提交 d5a8d81、2026-09-05 提交 9ce2e47.

### R07 kpCellFormat 之作用範圍與簽名

- **規則**:`opt.kpCellFormat[key](value, key, row, params)` 作用於畫面顯示(colDef.valueFormatter)、下載(useFormat 為 true 時)與 filterall 之比對文字(R33,params 為 null);排序與表頭過濾依原值.row 一律為該列完整數據(畫面為 params.data,下載為完整來源列),下載時 params 為 null.回傳值原樣使用,套件不檢查、不轉換(含 Promise);回傳 null、undefined 代表不格式化.所有原值(含空值)原樣傳入,空值如何呈現由呼叫端決定.函數拋錯時:畫面該格顯示原值並提示(R37),filterall 該格以原值比對(R33),下載則原樣拋出而不產檔(R02).
- **單一擁有者**:畫面為 keys2columns 之 valueFormatter;下載為 downloadCore 之提取段;filterall 為 `genGetCellText`.
- **盤點**:`git grep -n 'funCellFormat(' -- src/components/WAggridVue.vue`(3 筆:filterall、下載、畫面各 1)
- **站點**:三筆皆已套.
- **測試**:`test/e2e-kpCellFormat.test.mjs` 之 F1–F11;下載 F_rowDep_raw_exclMake、F_rowDep_disp_exclMake、F_rowDep_raw、F_order_raw、F_order_raw_reorder、K_dupFmt(重複 key 不重複格式化)、L_addRowsNoSource(掛鉤新增之列不再格式化)、F_throw_raw、F_formatDisplayExclude、F_formatOff.
- **來源**:2026-09-05 提交 9ce2e47;使用者裁示「回傳值由呼叫端負責」;2026-10-06 下載複審 R10、R21.

### R08 自訂表頭補齊預設表頭之互動指示;監聽成對移除

- **規則**:HeaderSlotRenderer(head-render、head-tooltip slot 時使用)須自行實作 ag-grid 預設 HeaderComp 之:filter 圖示(聽 column 之 filterChanged,未過濾時 ag-hidden)、選單鈕常駐(gridOption suppressMenuHide 時加 ag-header-menu-always-show)、排序箭頭與多欄排序序號(聽 grid 層級之 sortChanged).凡 addEventListener 或 on 必有對應之 removeEventListener 或 clear,於 beforeDestroy 執行;grid 可能已銷毀時先檢查 isDestroyed 並 try/catch.
- **單一擁有者**:HeaderSlotRenderer(463–664).
- **盤點**:`git grep -nE 'addEventListener\(|removeEventListener\(|\.de\.(on|clear)\(' -- src/components/WAggridVue.vue`(14 筆,須兩兩成對)
- **站點**:sortChanged 616 與 658、filterChanged 624 與 651、window paste 902 與 917、domDetect 884 與 911、標頭容器 scroll(R21)1352 與 1356:皆成對,已套.
- **slot 之 `key`**:head-render、head-tooltip、cell-render、cell-tooltip 收到之 `key` 皆為該欄之 `colDef.field`(即 `opt.keys` 之原鍵);鍵重複之第二欄、與物件內建成員同名者之 colId 為 `<key>_1`,不得以之為 `key`(R32 規則 6;`e2e-ownKeys` 之 OK1、OK10).提示之監聽見 R34.
- **測試**:`test/e2e-display-slots.test.mjs` 之 S2(選單鈕常駐)、S3、S4(過濾圖示)、S6(排序圖示)、S8(Shift 多欄排序之序號,預設表頭與 head-render 表頭對稱);監聽成對移除以本條盤點指令靜態核對,無動態測試.
- **來源**:2026-09-04 提交 d5a8d81、58b2d36.

### R09 焦點框 CSS 同時涵蓋 :focus 與 :focus-within

- **規則**:opt.kpHeadFocusHighlight[key] 為 false 之欄,cellClass 為 'no-border';其 CSS 選擇器須同時有 `.no-border.ag-cell:focus` 與 `.no-border.ag-cell:focus-within`.ag-grid 31 之焦點框規則為 `.ag-cell-focus:focus-within`,儲存格內子控制項(tabindex 元素、input、button)取得焦點時,儲存格只符合 :focus-within.
- **盤點**:`git grep -n 'no-border' -- src/components/WAggridVue.vue`(3 筆:1833、3115、3116)
- **站點**:已套.
- **測試**:`test/e2e-focus.test.mjs` 之 FO1–FO4(原 tmp 腳本以注入規則重驗之 4 格未遷移:其驗的是 CSS 規則本身,與 FO2–FO4 之結果相同).
- **來源**:2026-09-16 提交 d91f842.

### R10 已移除之 opt 鍵只警告一次

- **規則**:opt 含 2.0.56 移除之 kpCellRender、kpCellTooltip、kpHeadRender、kpHeadTooltip 時,每個實例於首次 changeOpt 以 console.warn 對各鍵警告一次並指出對應 slot 名,不改行為.
- **盤點**:`git grep -nE 'kpRemoved|bWarnedRemovedKeys' -- src/components/WAggridVue.vue`(5 筆)
- **站點**:changeOpt(2025–2038),已套.
- **測試**:`test/e2e-display-slots.test.mjs` 之 S5(4 個鍵各警告 1 次)、S7(重新設定 opt 不再警告).
- **來源**:2026-09-04 提交 d5a8d81.

### R11 showKeys 只傳最小欄位狀態

- **規則**:`applyColumnState` 只給 `{ colId, hide }`(colId 取自依 key 找得之 Column,R32),不回灌 getColumnState 之 width、sort、pinned;其後 opt 變更時結果之保留見 R35;opt.applyOrder 預設 true(依 keys_new 重排),false 時只切換顯示並保留目前欄序(含使用者拖曳後之順序);固定欄(pinned)不論順序一律在左區.
- **盤點**:`git grep -nE 'applyColumnState\(|applyOrder' -- src/components/WAggridVue.vue`(9 筆,皆在 showKeys)
- **站點**:showKeys,已套;applyOrder、opt 無效時之提示屬 R01,keys 之契約屬 R02.
- **測試**:`test/e2e-showKeys.test.mjs`(SK1–SK19);範例 SKX1、SKX2、AL-*(`test/e2e-examples-display.test.mjs`).
- **來源**:2026-09-16 提交 673d2b3(外部建議文件之建議二).

### R20 過濾狀態以同步之 getFilterModel 取得;filterChange 每次變更恰 1 次、表格不存在不發

- **規則**:
  1. getFilters 先 `await $nextTick()`(首次 render 中由 computed changeFilterall 觸發時子組件 ag-grid 尚未建立),再以 getApiOrThrow(R19)取 api,以同步之 `getFilterModel()` 取生效中之模型(含隱藏欄),依 opt.keys 之順序,以該 key 之欄(`findColumn`)之 colId 自 fm 收 iseobj 者(getFilterModel 以 colId 為鍵,鍵序為過濾器建立順序).不使用 `getColumnFilterInstance`(對未啟用過濾之欄與不存在之 key 永不 resolve),不讀非公開之 appliedModel.
  2. opt.filterChange 於掛載與 filterall 變更(from 'filterall')、表頭過濾變更(from 'heads',含 setHeadFilter、clearHeadFilter、clearHeadFilterAll 與使用者於浮動過濾之輸入)各發 1 次;flts 為觸發後下一個更新週期讀取之狀態;各事件依觸發順序發出.
  3. 表格不可用時不發事件(取得過濾狀態之前或之後銷毀皆然);表格可用而取得失敗時以 `[w-aggrid-vue] triggerFilterChange:` 記錄且不發,不以錯誤之過濾狀態通知呼叫端.呼叫端之 filterChange 自身拋錯則原樣傳出(R02 第 4 項).
  4. clearHeadFilterAll:有生效過濾時由 ag-grid 之 setFilterModel 觸發 onFilterChanged(不再自行觸發),無生效過濾時自行觸發,皆恰 1 次.
  5. computed changeFilterall 只應依賴 filterall:triggerFilterChange 於同步段只讀 filterall,vo.keys 由 getFilters 於 await 之後讀取(否則 opt 換成新 keys 陣列時 computed 重算而多發 filterall 事件).
- **單一擁有者**:getFilters、triggerFilterChange、clearHeadFilterAll.
- **盤點**:`git grep -nE 'getColumnFilterInstance|getFilterModel\(|onFilterChanged\(|triggerFilterChange\(' -- src/components/WAggridVue.vue`(10 行,其中 getColumnFilterInstance 只在註解)
- **站點**:

| 位置 | 處置 | 狀態 |
|---|---|---|
| getFilters | getFilterModel + 依 keys 收集 | 已套(2026-10-07) |
| triggerFilterChange 之呼叫:computed changeFilterall、agFilterChanged | 掛載與 filterall、表頭過濾 | 已套 |
| clearHeadFilterAll | 依有無生效過濾決定是否自行觸發 | 已套(2026-10-07) |
| setHeadFilter、clearHeadFilter | await setColumnFilterModel 後自行觸發 1 次(setColumnFilterModel 不觸發) | 已套 |
| HeaderSlotRenderer 之 onFilterChanged | 表頭元件自身之方法(過濾圖示) | 範圍外(R08) |

- **測試**:`test/e2e-filters.test.mjs` 之 FL1–FL14(getFilters 與過濾方法,含複合、數值、多欄之鍵序、隱藏且關閉、空表之排隊)、FC1–FC12(事件之有無、內容與筆數,筆數以靜止窗確認未多發);範例 EXF1;E05、X05(表格不可用).
- **來源**:2026-10-06 盤點(getFilters 永不結束、有關閉過濾欄時 filterChange 全不觸發,w-table-vue 之「下載過濾後數據」鈕因此不出現);2026-10-07 三方複審(isDestroyed、事件數、keys 依賴、時序).

### R24 opt.localeText:覆寫表格文字之字典,先查覆寫字典、查無再走內建字典

- **成因(2026-10-30,Gitea issue #26,使用端提出)**:`getLocaleText: vo.agGetLocaleText` 一律取 `getLangText.mjs` 之內建字典,`opt` 只能選語系(`opt.language`),呼叫端無法讓表格之空表文字與全站其他清單一致(修前實測:`localeText={noRowsToShow:'無數據'}` 被忽略,文字掛鉤仍回「無資料可顯示」,tmp/run01/probe-head.json `o7_head`).
- **規則**:
  1. `opt.localeText` 為物件,鍵同 ag-grid 之 locale 鍵(另有本套件新增之 `noRowsToShowFiltered`,見 R25),值為字串(**空字串有效**).`agGetLocaleText` 先以自有屬性判斷查覆寫字典(`Object.prototype.hasOwnProperty.call`,不取原型鏈),查無再走 `getLangText(opt.language, 鍵, ag-grid 給的預設)`;**未給時對所有鍵之回傳與修前逐字相同**(AL1:三語系 8 個鍵,期望值為修前 dist 實測之 golden).
  2. 覆寫字串原樣回傳,不代入 ag-grid 之 `${variable}` 佔位(與內建字典一致;內建字典亦不代入).
  3. 型別檢核(R01 風格,prop 無方法名,前綴 `[w-aggrid-vue] opt.<鍵>`,R03):未給(null、undefined)不提示;`localeText` 非物件(含陣列、字串)→ `[w-aggrid-vue] opt.localeText is invalid[<值或型態>], use default {}` 並視為未給;值非字串之鍵 → `[w-aggrid-vue] opt.localeText[<鍵>] is invalid[<值或型態>], use default text`,該鍵略過(用內建),其餘鍵照用.每次 `changeOpt` 重新檢核(opt 換新時再提示).
  4. 執行中變更 `opt.localeText` 或 `opt.language`:文字掛鉤隨之更新(`vo.localeText` 為 `changeOpt` 每次重算,非掛載時快照);已顯示中之空表/過濾 0 筆覆蓋層文字於 `$nextTick` 後同步更新(`syncOverlay(true)`,OV20、OV22).
- **單一擁有者**:F `agGetLocaleText`(1059);型別檢核在 `changeOpt`(2743 起),提示函數 `logUseDefaultOpt`(195).內建字典:`getLangText.mjs`.
- **盤點**:`git grep -nE "getLocaleText|agGetLocaleText|localeText" -- src/components/WAggridVue.vue`(`getLocaleText: vo.agGetLocaleText` 1 處為唯一接入 ag-grid 之點;不得另設 `localeText` gridOption 與之並存,否則 ag-grid 不會走覆寫字典);`git grep -n "noRowsToShow" -- src/components`(getLangText.mjs 三語系各 1 個 noRowsToShow 與 1 個 noRowsToShowFiltered)
- **測試**:unit-getLangText UG1–UG3;api-localeText AL1–AL4、AL6、AL7;e2e-overlay OV1–OV5(空表文字、未給不變、en/zh-cn、資料為空時搜尋不換文字、其他鍵〔loadingOoo〕覆寫)、OV12–OV13(Filtered 覆寫)、OV20、OV22、OV26–OV28、OV30(執行中變更 localeText/language 即時更新,含空字串為有效覆寫)、OV23–OV24(無效值)、OV25(仿 WTableEdit 組 opt).
- **對 w-table-vue**:`WTableEdit.vue` 之 `useOpt = { ...vo.opt, language: vo.language, rows, keys, ... }`,其後對 `cloneDeep(vo.opt)` 之鍵逐一覆蓋(排除 keys、rows、kpHead、editable、rowChecked、filterChange),整份 `useOpt` 以 `:opt="useOpt"` 原樣給 WAggridVue(`WTableEdit.vue:967–1050、228–232`);故 `localeText` 與 `showOverlayWhenFilteredEmpty` 原樣到達,`language` 先取 WTableEdit 自己的 `language` prop,`opt.language` 有給時以後者為準(不在排除清單).仿照所測之 OV25 非在 w-table-vue 內執行.
- **來源**:2026-10-30 Gitea issue #26 第 1 點;主控 2026-10-30 裁定(新增 `opt.localeText`,選項型別檢核依本套件慣例).

### R25 數據列數大於 0 而顯示列數為 0(過濾使然)時顯示覆蓋層,預設開啟;與 ag-grid 原生覆蓋層互不干擾

- **成因(2026-10-30,Gitea issue #26 第 2 點)**:ag-grid 31.3.4 之 `OverlayService.showOrHideOverlay` 只由 `rowDataUpdated` 觸發,以 `paginationProxy.isEmpty()` 判斷;clientSide 模型之 `isEmpty()` 為 `rootNode.allLeafChildren` 為空(**未過濾之全部列**)或欄位未就緒(`ag-grid-community.js` 約 49829–49837、760–763).故表頭過濾使顯示列為 0 時不觸發,表格只剩表頭與空白(修前實測:tmp/run01/probe-head.json `o5_filtered`,rows=0、`.ag-overlay` 為 `ag-hidden`);filterall 使給 ag-grid 之 rowData 為空時,ag-grid 自行顯示 noRows 覆蓋層,文字為 `noRowsToShow`(「無資料」,與真的無資料無從區分).
- **規則**:
  1. 狀態分類(`getEmptyKind`):顯示列數 `api.getDisplayedRowCount()` > 0 → `''`;否則 `size(vo.rows)===0` → `data`(數據本身為空,維持 `noRowsToShow`);否則 ag-grid 實際採用之 `api.getGridOption('rowData')` 為空 → `filterall`(ag-grid 自行顯示 noRows 覆蓋層);否則 → `header`(表頭過濾使然,ag-grid 不顯示覆蓋層,由本元件補).
  2. 文字:ag-grid 取 `noRowsToShow`(其 NoRowsOverlay 於 `setTimeout` 內才取文字,故以取文字當下之狀態判定)時,若 `opt.showOverlayWhenFilteredEmpty` 為 true 且狀態為 `filterall` 或 `header`,改取 `noRowsToShowFiltered`(內建:zh-tw「無符合過濾條件之資料」、en `No Rows Match The Filter`、zh-cn「无符合过滤条件的数据」;可經 R24 覆寫);其餘取 `noRowsToShow`.
  3. 顯示與隱藏(`syncOverlay`,由 ag-grid 的 `modelUpdated` 事件〔表頭過濾、filterall、數據更新、排序皆會觸發〕與 `changeOpt` 後的 `$nextTick` 觸發):狀態為 `header` 且選項為 true → `api.showNoRowsOverlay()`(已是 noRows 覆蓋層則不重複顯示);顯示列數回到 > 0(或選項改為 false)→ **只隱藏本元件顯示者**(`bOwnOverlay`)的 noRows 覆蓋層.
  4. **不蓋掉載入中**:呼叫端經 `getApi().showLoadingOverlay()` 顯示之載入中覆蓋層(`.ag-overlay-loading-wrapper`),狀態為 `header` 時不被換成過濾 0 筆文字(OV16);本元件顯示過濾 0 筆後呼叫端改顯示載入中,其後清空過濾時載入中**不被本元件隱藏**(OV17,只隱藏 noRows 種類).
  5. **不殘留**:顯示列回到 > 0 即隱藏(OV6–OV10);數據換成空陣列 → 文字換成 `noRowsToShow`、換成仍被過濾為 0 之另一批 → 換回過濾 0 筆文字、換成有符合者 → 隱藏(OV18、OV19);執行中把選項改為 false 即隱藏、改回 true 即再顯示(OV21).
  6. `opt.showOverlayWhenFilteredEmpty`(Boolean,預設 true):false → 完全回到修前行為(表頭過濾 0 筆不提示;filterall 使數據為空時 ag-grid 顯示 `noRowsToShow`;OV14、OV15);非布林值 → `[w-aggrid-vue] opt.showOverlayWhenFilteredEmpty is invalid[<值>], use default true` 並用預設 true(R01).
  7. 呼叫端經 `getApi().hideOverlay()` 隱藏後,過濾狀態未改變前不會自動重現(下一次 `modelUpdated` 才重新判斷),見第 6 節 #24.
  8. **覆蓋層之辨識限定為本表自己者**(`getOverlayState`:取本表 `.ag-root-wrapper` 內「其最近之 `.ag-root-wrapper` 祖先即本表」之 `.ag-overlay`,不取文件順序第一個):儲存格或表頭 slot 內若放有巢狀表格,其 `.ag-overlay` 在文件順序上早於本表者(本表之覆蓋層為 `.ag-root` 最後一個子節點);取錯會把顯示中判成隱藏而不隱藏、或反之(外審 sonnet 讀碼指出,OV29 守護).
  9. **文字更新不以「DOM 文字為空」略過**(`syncOverlay` 之 `bRefresh` 兩處):`localeText` 之空字串為有效覆寫,若把空字串視為「文字尚未由 setTimeout 寫入」而略過,空字串換成非空字串時覆蓋層維持空白(外審指出,OV28 守護);代價僅為極少數情形(opt 變更與覆蓋層建立落在同一 macrotask)多重建一次.
  10. **破壞性變更之對外說明**(預設開啟使過濾成 0 筆之表畫面改變;filterall 使數據為空之文字由 `noRowsToShow` 改為 `noRowsToShowFiltered`):寫在範例頁之說明文字(`src/AppLocaleText.vue`、`src/AppShowOverlayWhenFilteredEmpty.vue` 之 `#ckdesc`,兩頁皆載明並指出以 `opt.showOverlayWhenFilteredEmpty = false` 恢復舊行為)與 `WAggridVue.vue` 之 `opt.showOverlayWhenFilteredEmpty` JSDoc(`【破壞性變更】`);**README 不改**(R18;2026-10-30 agv-run01 曾依派工新增、經主控裁定撤回).`docs/examples` 於發布時依 script.txt 重產,不手動產生.範例頁測試 EXO1–EXO4、AX1–AX5、BLD1(R18).
- **單一擁有者**:F `getEmptyKind`(1085)、`isNoRowsFiltered`(1116)、`getOverlayState`(1130)、`syncOverlay`(1156)、`agModelUpdated`(1446);樣板接線 `@modelUpdated="agModelUpdated"`(38).
- **盤點**:`git grep -nE "showNoRowsOverlay|hideOverlay|showLoadingOverlay|bOwnOverlay" -- src/components/WAggridVue.vue`(顯示/隱藏覆蓋層之站點只能在 `syncOverlay`,2 個呼叫 + `bOwnOverlay` 讀寫;出現表外之命中須先補列);`git grep -n "syncOverlay(" -- src/components/WAggridVue.vue`(呼叫站點:agModelUpdated、changeOpt 之 `$nextTick`)
- **站點**(狀態 × 行為):

| 狀態 | 來源 | 覆蓋層由誰顯示 | 文字 | 隱藏 | 狀態 |
|---|---|---|---|---|---|
| data(opt.rows 為空) | ag-grid 於 rowDataUpdated | ag-grid | noRowsToShow | ag-grid 於 rowDataUpdated(有數據時) | 已套(不變;OV1–OV4) |
| filterall(給 ag-grid 之 rowData 為空) | ag-grid 於 rowDataUpdated | ag-grid | noRowsToShowFiltered(選項 true)/noRowsToShow(false) | ag-grid | 已套(OV9、OV15) |
| header(表頭過濾使然) | 本元件 | `syncOverlay` | noRowsToShowFiltered | `syncOverlay`(只隱藏自己顯示者) | 已套(OV6–OV8、OV10–OV13) |
| 宿主之 loading 覆蓋層 | 呼叫端 | 呼叫端 | — | 呼叫端 | 範圍外(不動;OV16、OV17) |

- **測試**:e2e-overlay OV6–OV22、OV26–OV31(OV31:資料為空 × 表頭過濾仍為 noRowsToShow;真鍵盤於表頭浮動過濾列與宿主搜尋框輸入;宿主按鈕更換 opt、顯示/隱藏載入中、`setHeadFilter`/`clearHeadFilter`);api-localeText AL3、AL5(取 noRowsToShow 時依表格狀態得到過濾 0 筆文字,關閉選項恆為 noRowsToShow);範例(R18)e2e-examples-overlay EXO2(ex-localeText:有數據 → 過濾 0 筆顯示覆寫之 noRowsToShowFiltered → 清除後隱藏 → 數據清空顯示覆寫之 noRowsToShow,內建文字從未出現)、EXO4(ex-showOverlayWhenFilteredEmpty:左表預設顯示內建過濾 0 筆文字後隱藏;右表 false 始終無覆蓋層).
- **修前紅**(2026-10-30 agv-run01):以 HEAD 之 dist 位元組覆蓋 dist 跑 e2e-overlay + api-localeText 共 38 格:31 紅、7 綠;綠者為「保留」之格(OV1 空表未給 localeText、OV3 en/zh-cn 空表、OV4 與 OV31 資料為空時搜尋/表頭過濾、OV14 與 OV15 關閉選項之舊行為、AL1 未給時三語系 8 鍵之回傳與修前相同——期望值本身即取自 HEAD 之 dist).unit-getLangText 以 HEAD 之 getLangText.mjs 副本(`git archive`)取 `noRowsToShowFiltered` 得 `'DEF'`(缺鍵),UG1 紅.
- **變異**(腳本逐一單點變異 src → 重建 dist → 跑 e2e-overlay 與 api-localeText → 以雜湊還原 src 與 dist):19 個單點變異全被至少 1 格偵測(M1–M18 於 36 格集〔OV1–OV29、AL1–AL7〕上跑,括號為紅格數;OV30 其後新增,M17a 以含 OV30 之集重跑)——M1 覆寫字典不查(13)、M2 查找順序顛倒(13)、M3 過濾 0 筆文字不切換(21)、M4 modelUpdated 不同步(18)、M5 不隱藏本元件之覆蓋層(8)、M6 不檢查載入中(OV16)、M7a 顯示條件忽略關閉選項(OV14、OV21)、M7b 文字切換忽略關閉選項(OV15、AL5)、M8 資料為空視為過濾 0 筆(8;加 OV31 後 9)、M9 opt 變更不同步(5)、M10 清空時連載入中一併隱藏(OV17)、M11 值不檢查型別(OV24、AL4)、M12 選項非布林值不提示(OV23、AL6)、M13 filterall 與資料為空不分(OV9、OV10、OV12、OV27)、M14 localeText 非物件不提示(OV23、AL6)、M16 opt 變更後不更新 ag-grid 自顯之空表文字(OV26、OV27、OV28)、M17a/M17b 文字更新守衛把空字串視為尚未寫入(OV30;OV28)、M18 覆蓋層選取不限定本表(OV29).M17a 於首輪變異時**存活**(36 格集無格覆蓋「表頭過濾使然之過濾 0 筆文字由空字串換成非空字串」),據以新增 OV30 後被偵測.
- **穩定性**:最終全套 `npm test --lock` 485 passing(5m36s,2026-10-30);e2e-overlay + api-localeText + unit-getLangText 於修後連續再跑:OV31 加入前 3 次各 40 passing、加入後 3 次各 41 passing,0 失敗(另含變異腳本之未變異基準 2 次).
- **來源**:2026-10-30 Gitea issue #26 第 2 點;主控 2026-10-30 裁定(預設開啟、另提供關閉選項、文字用另一鍵、不蓋掉載入中不殘留);agv-run02 主控裁定:filterall 使數據為空時顯示過濾 0 筆文字(原顯示 `noRowsToShow`)接受維持,限制 #24(宿主 `hideOverlay()` 後不自動重現、ag-grid 升版須重驗 OV16/OV17/OV29)接受維持文件.
