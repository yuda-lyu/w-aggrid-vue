# 規則帳本

本檔為套件設計與開發階段之規則帳本,為要求程式碼須長成什麼樣,或由規格產出之測試(項目/說明/流程)有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等,由agent自行編列、擴充與維護.

## 0. 用法

- **以規則為單位**:每條列出規則、單一擁有者(規則只實作於此,他處呼叫它)、盤點指令、站點全集與狀態、測試、來源.已知限制、測試帳本、變更紀錄分別集中於第 6、7、8 節.
- **盤點指令**於 repo 根以 Git Bash 執行,也可用 Grep 工具以同一 regex 搜尋.括號內之命中數與行號為 2026-10-07 工作樹之值;改版後以命中內容定位,命中數變動即須回頭核對站點表.
- **站點狀態**:已套/未套(違反本規則,待修或待裁示)/刻意不套(附理由)/範圍外(不歸本規則管,附理由)/未驗(未實測,判準待確認).盤點出現表外之命中,先補列並給狀態才算完成.
- **改碼後**:重建 dist(`node toolg/gDistRollupComps.mjs`),重跑受影響規則之盤點與測試(第 7 節);命中與表不符時,修碼或更新本檔後才交付.
- 下文之 `F` 指 `src/components/WAggridVue.vue`;案例代號(如 D1、U5、FC8)為 `test/` 內 `it()` 標題之開頭,以代號 Grep 測試檔即得其輸入與應然(第 7 節列檔案對照).

### 規則索引

| 編號 | 規則 | 未套站點 |
|---|---|---|
| R01 | 選項無效即預設;有給予時提示,方法各鍵之提示經 wsemi getOptReader,只在 opt.debug 為 true 時輸出 | 無(位置參數待裁示) |
| R02 | 失敗訊號:下載同步拋 Error、上傳 reject { msg, err };呼叫端函數之錯誤原樣傳出 | 無 |
| R03 | 訊息前綴 `[w-aggrid-vue] <方法名>: `(prop 為 `opt.<鍵>`) | 無 |
| R04 | 資料列之投影只經共用之 pickRowsByKeys(w-component-vue),不以 wsemi isearr 判斷資料列之有無 | 無 |
| R05 | 共用契約之 JSDoc 只寫一處 | 無 |
| R06 | 儲存格文字只經 cvCellText;valueFormatted 以 bCellFormat 門控 | 無 |
| R07 | kpCellFormat 之作用範圍與簽名 | 無 |
| R08 | 自訂表頭補齊預設表頭之互動指示;監聽成對移除 | 無 |
| R09 | 焦點框 CSS 同時涵蓋 :focus 與 :focus-within | 無 |
| R10 | 已移除之 opt 鍵只警告一次 | 無 |
| R11 | showKeys 只傳最小欄位狀態 | 無 |
| R12 | 兩個下載方法共用 downloadCore | 無 |
| R13 | 下載與顯示數據之欄位與列來源 | 無(pasteText 之固定欄貼上規則未驗) |
| R14 | 下載之值:提取、格式化與正規化 | 無 |
| R15 | 三個下載掛鉤之回傳契約;最終二維陣列之 Excel 上限 | 無 |
| R16 | 分頁名規則照抄 hucre;檔名一律以 .xlsx 結尾 | 無 |
| R17 | uploadData 之流程順序與寫入前檢查 | 無 |
| R18 | 範例即對外文件 | 無 |
| R19 | 需表格之方法以 isGridAvailable 判斷:公開方法拋 grid is not available,內部延後路徑靜默 | 無 |
| R20 | 過濾狀態以同步之 getFilterModel 取得;filterChange 每次變更恰 1 次、表格不存在不發 | 無 |
| R21 | 標頭容器被程式單獨捲動時,資料區須捲到相同位置 | 無 |
| R22 | 元件自寫之資料寫入路徑一律經 isCellEditable 判斷,語意同 ag-grid 之 colDef.editable | 無(uploadData 整表載入刻意不套,主控 2026-10-28 裁示維持) |
| R23 | 元件寫回 opt.rows 時保留列之全部欄位(列拖曳、貼上);只有整表載入(uploadData)依 opt.keys 提取;filterall 生效時關閉列拖曳並守門寫回;寫回後 vo.rows 與 opt.rows 同步為同一新陣列 | 無 |
| R24 | opt.localeText:覆寫表格文字之字典,先查覆寫字典、查無再走內建字典 | 無 |
| R25 | 數據列數大於 0 而顯示列數為 0(過濾使然)時顯示覆蓋層,預設開啟;與 ag-grid 原生覆蓋層互不干擾 | 無(宿主 hideOverlay 後不自動重現,第 6 節 #24) |
| R26 | 根節點 `state` 屬性(showing → shown)表示淡入是否結束;淡入期間根節點尺寸改變者,於淡入結束且尺寸穩定後 `refreshCells({ force: true })` 一次再落定 | 無(淡入結束後才發生之尺寸變化不補繪,第 6 節 #25) |
| R27 | 隱形捲軸(瀏覽器捲軸寬為 0)時橫向捲軸改占位排列,不疊在資料列之上 | 無(直向隱形捲軸仍疊在資料區右緣 16px,實測後不改,第 6 節 #26) |
| R28 | 診斷輸出(console)一律經單一出口 `diagOf`(wsemi getDiag):預設只印固定詞彙、鍵名、值之形狀與錯誤摘要,不印資料值、錯誤訊息原文與堆疊;`opt.logDetail`、`opt.funLog` 供使用端還原細節或關閉 | 無(範例碼 `src/App*.vue` 之 console 屬宿主端示範,不在 dist,刻意不套) |
| R29 | 置頂/置底列(`genRowsPinnTop`、`genRowsPinnBottom`)於表內全部數據之內容或列序、或產生函數本身改變時,一律由單一函數 `syncRowsPinn` 依當下 `vo.rows` 重算,各至多一次;產生函數改為 null 時清除 | 無(就地改列內欄位值而無通知者無從偵測,已知不修,PN6) |
| R30 | 貼上文字只經 `src/js/parsePasteText.mjs` 解析:空白儲存格、空白列與頭尾空白保留,引號包住者為一格;各列依自己之欄數寫入 | 無 |
| R31 | 下載之各欄 Excel 格式以欄位 key 指定(`opt.kpColumnFormat`),依最終之 useKeys 排列後交 wsemi `columnFormats` | 無 |
| R32 | 欄位 key 為字面鍵名,查對照表、取列值、寫列值只認自有鍵(getOwn、getRowValue、setRowValue);由 key 找欄以 colDef.field 對應,不用 colId | 無 |
| R33 | filterall 以共用函數 filterRowsByAll 逐欄比對顯示文字;是否過濾與實際過濾同一判準 | 無 |
| R34 | 提示(cell-tooltip、head-tooltip)內容由各元素自己之監聽函數持有,不用全域名稱與行內事件屬性,元素回收即移除 | 無 |
| R35 | showKeys 之結果於與欄位顯示無關之設定變更時保留,keys 或 kpHeadHide 內容改變時以新設定為準 | 無 |
| R36 | 過濾器種類、欄寬、欄合併之有效值;排序 auto 用共用函數;銷毀時取消去抖動 | 無 |
| R37 | 使用端函數拋錯或回傳不合約定時,只有所涉之格、列或置頂置底列改用替代結果,表格其餘照常;以 console error 各提示一次 | 無 |
| R38 | `rowsChange` 第 2 引數之 `from` 為引發該次觸發之動作,不於事件送達時依當下狀態或時間推定 | 無 |

## 分冊索引

2026-12-26 起依類型分冊(只搬移,條號、節號、標題與內容不變).他處所引之「rulebook.md 之某條」依下表找到所在之檔;〈索引〉所寫之「本檔」指拆分前之 `rulebook.md`,所在之檔以本表為準.新增規則時編號續用、寫入所屬分冊,並更新本表.

| 檔 | 內容 | 條號或節 |
|---|---|---|
| `rulebook.md`(本檔) | 用法與規則索引、共通規則(選項、失敗訊號、訊息前綴、資料列投影、共用契約、需表格之方法)、候選規則與待裁示 | §0 用法、〈規則索引〉、R01～R05、R19、§9 候選規則與待裁示 |
| `rulebook_diag.md` | console 一律經單一出口 diagOf | R28 |
| `rulebook_display.md` | 儲存格文字、表頭與焦點框、過濾狀態、localeText、空表覆蓋層 | R06～R11、R20、R24、R25 |
| `rulebook_layout.md` | 標頭與資料區之捲動位置、根節點 `state`、橫向捲軸占位 | R21、R26、R27 |
| `rulebook_rows.md` | 寫回 opt.rows 保留全部欄位(列拖曳、貼上);rowsChange 之來源 | R23、R38 |
| `rulebook_editable.md` | 元件自寫之資料寫入路徑一律經 `isCellEditable`、貼上文字之解析與各列之欄數 | R22、R30 |
| `rulebook_pinned.md` | 置頂／置底列於表內全部數據或產生函數改變時由單一函數重算 | R29 |
| `rulebook_io.md` | 下載、上傳、範例即對外文件 | R12～R18、R31 |
| `rulebook_opt.md` | 欄位 key 之查找、全表過濾、提示、showKeys 之保留、選項有效值、使用端函數拋錯之處置(2026-12-30 起) | R32～R37 |
| `rulebook_test.md` | 執行、測試檔、缺口、e2e 落地映射 | §7.1 執行、§7.2 測試檔、§7.3 舊 tmp 驗收腳本之遷移、§7.4 未測、靜態審查與已知缺口、§7.5 e2e 落地映射 |
| `rulebook_breaking.md` | 已知限制、破壞性與可見行為變更紀錄 | §6 已知限制、§8 破壞性與可見行為變更紀錄 |

## 1. 共通規則

本節之 R28 已分冊,所在之檔見〈分冊索引〉.

### R01 選項無效即預設,有給予時於 console 提示

- **規則**:公開方法之 `opt` 及其各鍵為額外傳入.未給予(null、undefined)時用預設且不提示;有給予但非指定之值或型態時亦用預設並提示,不拋錯、不 reject,**不印使用端給予之值**(R28).掛鉤類之鍵非函數時視為未給予.提示分三類:
  1. **方法之各鍵**(下表標[讀取器]之 11 鍵;晚於 2.1.109):以 `genOptReader(vo, 方法名, opt, 各鍵之值)` 產生之 `rd` 讀取(wsemi `getOptReader`),字樣為其格式 `[w-aggrid-vue <方法名>] invalid opt.<鍵>: must be <種類>, using default <預設>`.只在該次呼叫之 `opt.debug` 恰為 `true` 時輸出,交給該次之 `opt.funLog`,未給者交給元件之 `opt.funLog`,皆無者以 `console.warn` 輸出;同一鍵同一原因於頁面載入期間只提示一次.各鍵之值由呼叫端先取出(每鍵只讀一次),讀取即拋錯者原樣拋出,不視為未給予;`debug`、`funLog` 讀取拋錯者視為未給予.
  2. **其餘**(方法之 `opt` 本身 3 處、`sheetName`、`kpColumnFormat` 各鍵之值):呼叫 `logUseDefault(vo, 方法名, 鍵, 值, 預設)`,恆印出 `[w-aggrid-vue] <方法名>: invalid <鍵>, use default <鍵> <預設>` 與 `{ valueShape: '<形狀>' }`(形狀:`(string)`、`(number)`、`(boolean)`、`(array, length=N)`、`(keys: a,b)` 等,由 wsemi `getDiagShape` 產生);值只隨 `opt.logDetail`、`opt.funLog` 之細節交出.不改用讀取器之理由:`opt` 本身無效時無從攜帶 `debug`;`sheetName` 之判準為逐項抄寫之規則(R16);`kpColumnFormat` 之鍵為資料,非固定選項名.
  3. **元件 prop `opt` 之選項**(`defHeadFilterType`、`kpHeadFilterType` 各鍵、`localeText` 及其各鍵、`showOverlayWhenFilteredEmpty`;晚於 2.1.110):呼叫 `warnUseDefaultOpt(vo, 鍵, 種類, 預設)`,即第 1 類讀取器之 `warn`,字樣為 `[w-aggrid-vue] invalid opt.<鍵>: must be <種類>, using default <預設>`(各鍵者鍵名固定寫 `<key>`,不印所給之鍵);只在元件之 `opt.debug` 恰為 `true` 時輸出,出口與去重同第 1 類.`opt`、`opt.keys`、`opt.rows` 本身無效與已移除鍵之說明不屬此類(表格因此不更新或該鍵無作用,恆印出).
- **不適用**:資料內容之契約(掛鉤或 beforeUpload 之回傳值、無可寫入之列)不屬選項,依 R02、R15、R17 拋錯或 reject.
- **單一擁有者**:F 模組層 `isGiven`、`genOptReader`(輸出由 wsemi `getOptReader` 執行)、`warnUseDefaultOpt`(經 `genOptReader`)、`logUseDefault`(輸出經 R28 之 `diagOf`).
- **盤點**:
  - 帶 opt 之公開方法:`git grep -nE '^ {8}[A-Za-z]+: (async )?function\(.*opt' -- src/components/WAggridVue.vue`(4 筆:showKeys、downloadDisplayData、downloadData、uploadData)
  - 提示站點:`git grep -n 'logUseDefault(' -- src/components/WAggridVue.vue`(6 筆:定義 1、downloadCore 3、showKeys 1、uploadData 1;元件 prop 另有 `git grep -n 'warnUseDefaultOpt('` 6 筆:定義 1、呼叫 5,`unit-diagSites` DS10 鎖定)、`git grep -nE '\brd(\.enum)?\(' -- src/components/WAggridVue.vue`(11 筆:downloadCore 7、uploadData 3、showKeys 1;`unit-diagSites` DS9 鎖定)、`git grep -n 'genOptReader(' -- src/components/WAggridVue.vue`(6 筆:定義 1、方法 3、`warnUseDefaultOpt` 1、註解 1)
- **站點**:

| 方法 | 鍵 | 有效判準 | 預設 | 狀態 |
|---|---|---|---|---|
| downloadData、downloadDisplayData(經 downloadCore) | opt | isobj | {} | 已套 |
| 〃 | funGetKeysHook、funGetLtdtHook、funGetMatHook | isfun | 不呼叫 | 已套[讀取器] |
| 〃 | useHead | isbol | false | 已套[讀取器] |
| 〃 | useFormat | isbol | true | 已套[讀取器] |
| 〃 | kpColumnFormat | isobj | {} | 已套[讀取器] |
| 〃 | kpColumnFormat 各鍵之值(只檢查下載之欄) | isestr(空字串同未給,不提示);無效者該欄為通用格式,整次下載提示 1 次 | 通用格式 | 已套 |
| 〃 | fileName | isestr;未以 `.xlsx` 結尾(不分大小寫)時補上(不提示) | 'data.xlsx' | 已套[讀取器] |
| 〃 | sheetName | 見 R16 | 'data' | 已套 |
| uploadData | opt | isobj | {} | 已套 |
| 〃 | beforeUpload | isfun | 不處理 | 已套[讀取器] |
| 〃 | uploadMode | 'replace' 或 'append'(大小寫敏感) | 'replace' | 已套[讀取器] |
| 〃 | parseSheetInd | `isp0int(v, { useLimitSafe: true })`(接受整數字串),通過後 cint | 0 | 已套[讀取器] |
| showKeys | opt | isobj | {} | 已套(2026-10-07) |
| 〃 | opt.applyOrder | isbol | true | 已套[讀取器] |
| 元件 prop opt(changeOpt) | opt 本身 | 非空物件(iseobj) | 不更新表格 | 已套(2026-10-07):未給予不提示;有給予而無效時印 `[w-aggrid-vue] opt is invalid, ...the table is not updated`(prop 為主設定,無預設可退,故「預設」為不更新) |
| 〃 | keys、rows | isearr、isarr | 不更新表格 | 已套:印 `[w-aggrid-vue] opt.keys is invalid, ...`/`opt.rows is invalid, ...`(R03) |
| pasteText 之 showRowIndNow、showColKeyNow | 位置參數 | 非負整數(含其文字,`isp0int` 加 `useLimitSafe`,通過後 `cint` 才計算列號)、查得到之欄位 key(數值 key 亦可給其文字) | 第 0 列、第一欄(未給者);無效者不變更任何儲存格,不提示 | 已套(showRowIndNow 晚於 2.1.110;原數字字串以字串相接計算列號) |
| setHeadFilter 之 type、key;fitColumns 之 bDebounce | — | — | — | 範圍外:位置參數,非 opt;**待裁示**是否比照(setHeadFilter 之 type 誤植時 ag-grid 靜默改用預設、key 為物件或 null 時靜默結束,皆不拋原生錯誤) |

- **測試**:上傳 U9a、U9b、U9c、U9d、U10、U10a、U10b_noDebug、U11、U12、R_optString、R_optArray、R_modeEmpty、R_modeUpper、R_sheetIndTrue、R_sheetIndEmptyStr、R_sheetIndInfinity;下載 O_keysHookArray、O_hookFalse、O_useHeadStr、O_noDebug、O_optNull、S_sheet*、Fn_noExt、Fn_dot、Fn_xls、Fn_upper、W_wtable_raw、W_wtable_disp;showKeys SK6_str、SK6_zero、SK6_x(debug 為 true,提示)、SK6_noDebug、SK6_null、SK7、SK12_optNull(不提示)、SK12_optStr(提示);元件 prop O3、O4(提示)、O5(不提示);`test/unit-vueFuns.test.mjs`(各鍵之採用值與提示之出口、去重);`test/api-consoleNoValues.test.mjs` 之 DB1、DB2(不給 debug 皆不輸出、同因只一次);`test/api-localeText.test.mjs`、`test/e2e-overlay.test.mjs`(第 3 類之提示與不提示);`test/api-pasteText.test.mjs` 之 PA11、PA12(貼上起點列).
- **來源**:使用者裁示 2026-10-06(先定於 uploadData,下載端隨後追認).取代原「無效選項拋錯或開窗前 reject」之決定.
- **取捨**:uploadMode 誤植(如 'apend')會以 'replace' 清掉表格原有數據;使用者知悉後仍採此風格,以 console 提示為訊號.

### R02 失敗訊號:下載同步拋 Error、上傳 reject { msg, err };呼叫端函數之錯誤原樣傳出

- **規則**:
  1. 下載:同步 `throw new Error('[w-aggrid-vue] <方法名>: <訊息>')`,不產檔.
  2. 上傳:`return Promise.reject({ msg, err })`,msg 為簡短代碼(供呼叫端比對,不加前綴),err 為說明;reject 前不寫入表格、不觸發 rowsChange.
  3. 同步拋錯一律為 Error 實例(lint `no-throw-literal`),不 throw 物件常值.兩者形狀不同屬刻意(一同步一非同步,2026-10-06 核准).
  4. 呼叫端提供之函數於下載與上傳中(三個下載掛鉤、下載時之 kpCellFormat、beforeUpload)自身之錯誤原樣傳出,不包裝、不 try/catch(畫面顯示與過濾時呼叫者依 R37、R33);beforeUpload 之 reject 值保持同一參照(w-table-vue 以 `err === errNoEffData` 比對).
- **單一擁有者**:downloadCore 內 `newError`;uploadData 內 `newErr`;表格不可用之錯誤為模組層 `getApiOrThrow`(R19).
- **盤點**:
  - 拋錯與 reject:`git grep -nE 'throw |Promise\.reject\(' -- src/components/WAggridVue.vue`(24 筆:throw 12、reject 12)
  - 呼叫端函數之呼叫點:`git grep -nE '(funGetKeysHook|funGetLtdtHook|funGetMatHook|funCellFormat|beforeUpload)\(' -- src/components/WAggridVue.vue`(7 筆:下載與上傳 5、畫面 1、filterall 1)
- **站點**:

| 行 | 位置 | 訊息或代碼 | 狀態 |
|---|---|---|---|
| 214 | getApiOrThrow(R19) | `<方法名>: grid is not available`(10 個需表格之公開方法共用) | 已套 |
| 234 | downloadCore 之 checkSync | `<掛鉤名> must return synchronously, Promise is not supported` | 已套 |
| 307、310 | downloadCore | `funGetKeysHook must return an array of keys`、`... an array of non-empty strings or finite numbers` | 已套 |
| 317 | downloadCore | `no downloadable keys` | 已套 |
| 347、353 | downloadCore | `funGetLtdtHook must return an array`、`... an array of non-empty objects, invalid row[i]` | 已套 |
| 387、392 | downloadCore | `funGetMatHook must return a two-dimensional array`、`... at least one non-empty row` | 已套 |
| 399、405 | downloadCore | `too many rows, Excel allows at most 1048576 rows including the header row`、`too many columns, Excel allows at most 16384 columns, invalid row[i]`(R15) | 已套(2026-10-07) |
| 2481 | showKeys | `[w-aggrid-vue] showKeys: keys must be an array of non-empty strings or finite numbers`(keys 為必要資料,不改欄位狀態;晚於 2.1.110 起收有限數值) | 已套(2026-10-07) |
| 2904 | uploadData | `can not read file`,err 為 wsemi 原錯誤物件 | 已套;err 刻意不加前綴(保留原物件) |
| 2913 | uploadData | `no file`,err 為 `file selection was canceled` | 已套;err 刻意不加前綴(2026-09-24 起之既有值) |
| 2927 | uploadData | `can not read excel`,err 為 wsemi 之錯誤字串 | 已套;err 刻意不加前綴(既有值) |
| 2935、2941 | uploadData | `can not get data from sheet` | 已套 |
| 2964、2967、2973 | uploadData | `invalid beforeUpload return` | 已套 |
| 2985、3006 | uploadData | `no data` | 已套 |
| 2995 | uploadData | `no matching keys` | 已套 |
| — | uploadData | beforeUpload 所回傳之列,依鍵取列時讀取欄位值拋錯者以該錯誤 reject(規則 4;共用函數 `pickRowsByKeys` 本身改給空字串,以其 `onError` 取得錯誤) | 已套(晚於 2.1.110;`unit-rowsFrom` RU11) |
| 304、328、344、384、2962 | 下載三掛鉤、下載之格式化函數、beforeUpload 之呼叫點 | 未以 try/catch 包住 | 已套 |
| — | 畫面 valueFormatter、filterall 內呼叫格式化函數 | 由 ag-grid 呼叫或於過濾時呼叫 | 範圍外(R37、R33) |

- **測試**:
  - 下載拋錯且不產檔:D2、D2b、D3、D4、D5、D6、X1、X2、L_emptyObj、M_empty、M_promise、K_asyncKeys、K_badElem、K_emptyStr、L_mixedRows、L_singleEmpty、M_1d、M_ltdt、M_nullRow、M_emptyRows、M_oneBlankRow、N_noOpt_raw、N_noOpt_disp、N_destroyed_disp、W_wtable_singleCol、C_keys16385、C_keys16385_disp、C_mat16385、C_matRow1Wide、C_rows1048577、C_rows1048577_disp
  - 寫檔才失敗(無法拋錯,只記錄):M_cellStyleBad
  - 表格不可用:E01–E09、E14、X01–X09、X13、W1、W2(R19);showKeys 之 keys:SK13、SK14、SK16–SK19
  - 下載原錯誤:K_throw、L_throw、M_throw、F_throw_raw;無未處理之 rejection:K_rejected、L_rejected、M_rejected
  - 上傳 reject 且表格不變:U1、U1a、U2、U3、U3b、U6、U6a、U6b、U7、U7a、U7b、U7c、U8、U9、U9d、U15、R_noteOnly_noHook、R_noteOnly_identity、R_hookTwoEmptyObj、R_hookUndefinedVals、R_allBlank_replace、R_allBlank_append、R_inplaceNoReturn、W_wtable_identity_allBlank、W_wtable_identity_noteOnly、W_wtable_hook_arrays、C_cancel
  - 上傳原錯誤:U4;哨兵參照:U5、R_thenableReject、W_wtable_hook_headOnly、W_wtable_default_cnHead、W_wtable_default_allBlank、W_wtable_default_headOnly
- **來源**:2026-10-06 下載複審 Q3、Q4、R6、R26;上傳複審 Q8、Q10、R9、R10.

### R03 訊息前綴

- **規則**:套件產生之錯誤訊息與 console 提示以 `[w-aggrid-vue] <方法名>: ` 開頭(經 `getOptReader` 者為 `[w-aggrid-vue <方法名>] `,元件 prop opt 之選項無方法名故為 `[w-aggrid-vue] `,R01);元件 prop opt 之訊息(prop 無方法名)為 `[w-aggrid-vue] opt ...` 或 `[w-aggrid-vue] opt.<鍵> ...`(已移除鍵之警告、opt 與其 keys、rows 無效),使呼叫端只記錄錯誤內容時仍可辨識來源.內部方法(changeOpt)之名稱不出現在 prop 之訊息中.
- **盤點**:錯誤見 R02;console:**2026-11-24 起元件碼不再直接呼叫 console**(R28):`git grep -nE '\bconsole\b' -- src/components` 去註解後為 0 筆(`unit-diagSites` DS1 鎖定);輸出站點改以其出口函數盤點:`git grep -nE '\b(logUseDefault|logErr|logFixed|logFunThrew|logFunReturn)\(vo,' -- src/components/WAggridVue.vue`(26 筆:21 個呼叫點加 5 個函式定義,DS3 鎖定呼叫點數).下表之行號為 2026-10-07 之值已不適用,以函式名定位;訊息前綴與文字 2026-11-24 起依 R28(預設輸出為固定詞彙加安全摘要物件,見 R28 站點表)
- **站點**(console):

| 位置 | 狀態 |
|---|---|
| logUseDefault(R01) | 已套 |
| downloadCore 寫檔之 `.then`({ error })與 `.catch`(觸發下載時之例外):`<方法名>: can not write excel file` | 已套(2026-10-07);R28 起預設只印固定詞彙與 `{ errType, errCode? }` |
| changeOpt:`opt is invalid, it must be an object with keys and rows, the table is not updated` | 已套(2026-10-07) |
| changeOpt 已移除鍵警告 | 已套;R28 起經 diagOf 為 console.log(原 console.warn) |
| changeOpt:`opt.keys is invalid, it must be a non-empty array of keys, ...`、`opt.rows is invalid, it must be an array, ...` | 已套(2026-10-07) |
| fitColumns 之 catch:`fitColumns:` | 已套(2026-10-07);表格不可用時已先靜默略過(R19),此 catch 只收非預期之錯誤,未能以操作觸發 |
| triggerFilterChange 之 catch:表格可用而取得過濾狀態失敗時 `triggerFilterChange:` | 已套(2026-10-07);未能以操作觸發(getFilterModel 於表格可用時不拋錯) |
| finishFade 之 catch:表格可用而 `refreshCells` 拋錯時 `finishFade:`(表格不可用時已先靜默略過,R19) | 已套(R26);未能以操作觸發(refreshCells 於表格可用時不拋錯),state 於 catch 後仍落定為 shown |
| pasteText 之 kpCellEditable 函數拋錯提示(R22) | 已套;R28 起 label 不含欄位 key 與錯誤訊息,key 於 `{ colKey }`、類別於 `{ errType }` |

(以上 catch 三處與 `write_fail` 於 R28 之 `api-consoleNoValues` 以替換該實例 api 之方法〔setup 例外〕造成並驗輸出.)

- **測試**:R01、R02 之訊息比對(log 與 err 皆含前綴);O1–O4(prop 之訊息);M_cellStyleBad(寫檔失敗之記錄).
- **來源**:2026-10-06 下載複審 R18、上傳複審 R7;2026-10-07 規則帳本盤點缺陷之修正(三方複審).

### R04 資料列之投影只經共用之 pickRowsByKeys,不以 wsemi isearr 判斷資料列之有無

- **規則**:wsemi `isearr` 對「長度 1 且唯一元素為空({}、''、null、undefined、[]、NaN,即 wsemi iser 之判準)」回 false.依 keys 投影列一律用共用之 `pickRowsByKeys(rows, keys)`(`w-component-vue/src/js/pickRowsByKeys.mjs`,晚於 2.1.110;原為本套件自寫一份.keys 為空回 [],否則各列以 `getRowValue(row, key)`〔R32〕取值,undefined 為 '',寫為自有鍵,列數不變;keys 可含有限數值,結果之鍵為其文字);不用 wsemi `ltdtmapping`:其現行版對單一空物件之列數已不變,但只讀自有鍵(以類別提供取值函數之列取得空白),非物件之列得 `{}` 而非各鍵為 ''(2027-01-02 以 29 種輸入逐格對拍,wsemi 1.9.137).共用函數對讀取即拋錯之欄給 '',須保留錯誤者給 `onError`(uploadData,R02);判斷有無列、非空陣列、二維陣列一律用 `isarr`、`size`、`every(mat, isarr)`.呼叫其他內含 isearr 閘門之 wsemi 函數時,須說明其參數不會落入單一空元素之特例.rows 之元素須為物件;非物件之列經 pickRowsByKeys 各鍵為 ''.
- **單一擁有者**:`w-component-vue/src/js/pickRowsByKeys.mjs`,本套件不自寫(`unit-ownKeys` UK8 守門).
- **盤點**:`git grep -nE 'isearr\(|ltdtmapping\(|ltdtkeys2mat\(|binstr\(|arrHas\(|pickRowsByKeys\(' -- src/components/WAggridVue.vue`(11 筆;下表行號為 2026-10-07 之值,以函式名定位)
- **站點**:

| 行 | 位置 | 狀態 |
|---|---|---|
| — | triggerRowDragChange 交給回呼之 rows `pickRowsByKeys(map(rs, cloneDeep), keys)` | 已套 |
| 2696 | getDisplayData `pickRowsByKeys(rs, keys)` | 已套(2026-10-07);全部欄位隱藏時 keys 為空而回 [] |
| 2716 | getNowData `pickRowsByKeys(rs, vo.keys)` | 已套(2026-10-07);其內部呼叫端 agRowDragEnd、agRowDragLeave 之 rows 隨之正確 |
| 3010 | uploadData `pickRowsByKeys(rows, keys)` | 已套;其前之 no data、no matching keys 檢查須在投影前(投影後各列皆有 keys 之鍵) |
| 369 | downloadCore `ltdtkeys2mat(dataOut, useKeys)` | 刻意不套:dataOut 每列皆含 useKeys 全部之鍵(非空物件),useKeys 已驗為非空;單一 {} 列之下載見 C7、C8 |
| 2042 | changeOpt `isearr(opt.keys)` | 刻意不套:keys 之唯一元素為空時本即無效 |
| 2089、2151、2261 | changeOpt `arrHas(選項, [...])` | 範圍外:純量選項之判斷 |
| 2912 | uploadData `isearr(選檔結果)` | 刻意不套:元素為檔案物件不會為空,取消時為 [] |

- **間接站點**(wsemi 內部):downloadExcelFileFromData 只在首列為非空物件時走 ltdtkeysheads2mat(本套件傳二維陣列,不走);getDataFromExcelFileU8Arr 之 isearr 閘門只在 fmt 為 'csv' 時走(本套件用 'ltdt'、'array').
- **測試**:C1、C2(單一 {} 列)、C10(過濾後恰剩 1 列 {})、C11(全部欄位隱藏時 getNowData)、C12(拖曳回呼)、C3–C9(對照);L_noRowsHookPass、L_singleEmpty、M_oneBlankRow、K_emptyStr、U7b、R_hookTwoEmptyObj.
- **來源**:2026-10-06 下載與上傳複審(isearr 特例曾造成欄位還原洩漏、ltdt 掛鉤回 [] 之誤拋、單一空列清空表格);2026-10-07 三方複審(間接站點、過濾後與拖曳之到達路徑).

### R05 共用契約之 JSDoc 只寫一處

- **規則**:兩個以上公開方法共用同一契約時,完整契約只寫在一處,其餘寫「同 <方法>」並只列差異,避免同一規則手寫兩份而日後不同步.
- **盤點**:`git grep -n '同downloadData' -- src/components/WAggridVue.vue`(4 筆,皆在 downloadDisplayData 之 JSDoc)
- **站點**:downloadData(完整契約)、downloadDisplayData(引用;差異為畫面欄序、表格不存在時拋錯、掛鉤加入隱藏欄亦輸出其值):已套.
- **來源**:2026-10-06 下載修正.

### R19 需表格之方法以 isGridAvailable 判斷:公開方法拋錯,內部延後路徑靜默

- **規則**:表格可用 = `getApi()` 非 null 且非 `isDestroyed()`(元件銷毀後 getApi 為 null;呼叫端經 getApi 呼叫 destroy 後 api 仍在、isDestroyed 為 true,其方法皆被 ag-grid 換成只印警告之函數).
  1. 需表格之公開方法以 `getApiOrThrow(vo, 方法名)` 取 api,不可用即拋 `[w-aggrid-vue] <方法名>: grid is not available`(async 方法即 reject);同一方法內只取一次並沿用.
  2. async 方法於 await 之後再以 getApiOrThrow 重取(等待期間表格可能已銷毀).
  3. 內部延後執行之路徑(去抖動、resize、delay、事件回呼後之延續)以 `isGridAvailable` 判斷,不可用即靜默略過,不拋錯(無人可接)、不呼叫已銷毀之 api(會印 ag-grid 警告).
  4. 不需表格之方法(downloadData、uploadData、getGridOptions)不檢查;getApi 為存取器,原樣回傳.
- **單一擁有者**:F 模組層 `isGridAvailable`、`getApiOrThrow`.
- **盤點**:`git grep -nE 'getApiOrThrow\(|isGridAvailable\(|vo\.getApi\(\)' -- src/components/WAggridVue.vue`(2027-01-02 為 41 行:getApiOrThrow 13 行(定義 1、呼叫 12)、isGridAvailable 14 行(定義 1、呼叫 13)、vo.getApi() 16 行(其中 1 行為行尾註解;2 行與 isGridAvailable 同行);2026-11-01 為 38 行;2026-10-07 為 30 行,其後新增之站點〔R21 標頭捲動、R22 貼上、R23 列拖曳、R25 覆蓋層、R26 finishFade〕皆在 getApiOrThrow 內、isGridAvailable 之引數,或為下表之刻意不套);命中之 `vo.getApi()` 須皆在 getApiOrThrow 內、isGridAvailable 之引數或註解,或為下表之刻意不套.
- **站點**:

| 方法 | 處置 | 狀態 |
|---|---|---|
| showKeys、getDisplayDataKeys、getDisplayData、getNowData、pasteText、downloadDisplayData | getApiOrThrow(同步拋錯) | 已套(2026-10-07;downloadDisplayData 原只判 null) |
| getFilters、clearHeadFilterAll | getApiOrThrow(reject) | 已套(2026-10-07) |
| setHeadFilter、clearHeadFilter | getApiOrThrow,await setColumnFilterModel 後再取一次 | 已套(2026-10-07) |
| refresh(delay 後)、fitColumns 之 fit(去抖動、resize 後)、applyRowsPinn(置頂與置底共用;呼叫端之產生函數與 cellChange 等回呼之後)、bindRowsLoad(R38) | isGridAvailable 不成立即 return | 已套(2026-10-07) |
| finishFade 之 `refreshCells({ force: true })`(淡入結束且尺寸穩定之去抖動後,R26;淡入期間呼叫端經 getApi 銷毀 ag-grid 者) | isGridAvailable 不成立即略過補繪,state 仍落定為 shown(FD10 守護:無銷毀後呼叫之 ag-grid 警告) | 已套(2026-11-01) |
| triggerFilterChange | 見 R20 | 已套(2026-10-07) |
| agCellKeyDown 之 `vo.getApi().stopEditing()`、agRowDragEnd 與 agRowDragLeave 之 `getNodeRows(vo.getApi())`(R23,於呼叫端回呼之前取得)、agRowSelect 之 params.api、HeaderSlotRenderer 之 params.api | 由 ag-grid 之事件或表頭元件呼叫,當下表格必在 | 刻意不套(HeaderSlotRenderer 之銷毀見 R08) |
| getApi | 原樣回傳(null 或可能已銷毀之 api) | 範圍外:存取器;w-table-vue 以 isfun 檢查後使用 |
| downloadData、uploadData、getGridOptions | 不需表格 | 範圍外(uploadData 見 R17 第 8 步) |

- **測試**:`test/e2e-lifecycle.test.mjs` 之 E01–E17(元件銷毀後)、X01–X14(ag-grid 已銷毀、元件仍在)、W1、W2(await 期間銷毀)、PB1(使用者編輯後宿主於 cellChange 回呼內移除表格,置底列不得出錯);各格並斷言 console 無原生 TypeError 與 ag-grid 已銷毀之警告;N_destroyed_disp、N_destroyed_raw(下載).
- **來源**:2026-10-06 盤點之候選規則;2026-10-07 規則帳本盤點缺陷之修正(三方複審:isDestroyed、await 後重取、內部路徑、固定列回呼).

## 2. 畫面呈現

本節各條已分冊,所在之檔見〈分冊索引〉.

## 9. 候選規則與待裁示(未裁示,僅記錄)

- (已定案移出:e2e-pasteText(PT1–PT4)之 act 為宿主按鈕呼叫公開方法 → 2026-10-28 agv-run03 兩者皆做:PT1–PT4 改真滑鼠單擊 + 真鍵盤 Ctrl+V,程式契約正名 api-pasteText PA1–PA4,7.5 之偏離已解除.)
- (已定案移出:filterall 時列拖曳之 `opt.rows` 僅剩顯示子集〔第 6 節 #21〕→ 2026-12-15 ag157 依主控派工改為 filterall 生效時關閉列拖曳並守門寫回,不需決定隱藏列之放置規則,見 R23 規則 5、6.)
- (已定案移出:evPaste 讀全域 `event` → 晚於 2.1.108 改讀參數 `e`,且只採用發生於本表格內者,見 R13 之 pasteText 站點.)
- **位置參數是否比照 R01**:setHeadFilter 之 type 誤植(如 'containz')時 ag-grid 靜默改用預設並套用;setHeadFilter、clearHeadFilter 之 key 為物件或 null 時靜默結束;皆不拋原生錯誤.type 之有效值依該欄過濾器類型(文字、數值、日期)而異,若比照須逐類型列出有效值.(2026-10-07 複審提出,本次維持現況)
- **標準圖**:渲染類之格是否加 pixel 補強層(第 7.4 節),須使用者逐張審圖.
- (已定案移出:選項讀取改用 wsemi `getOptReader` → 晚於 2.1.109 採用其字樣,見 R01.)
- (已定案移出:置底產生函數拋錯比照置頂 → 晚於 2.1.110,R29 規則 5、R37.)
- (已定案移出:對照表之值為 null、undefined 之處置 → 晚於 2.1.110,`kpHead` 等 5 個改為等同未給,R32 規則 9.)
- **提示是否含錯誤原文**:R37 之三則提示依 R28 只印錯誤類別,原錯誤經 `opt.logDetail`、`opt.funLog` 交出;裁定(2027-01-01):維持不含,錯誤原文可能帶有使用端之資料.(已定案,現行即如此)
- (已定案移出:數值之欄位 key → 晚於 2.1.110 照常顯示,R32 規則 10.)
- **NaN、Infinity、布林、物件之欄位 key**:表格建立即失敗(ag-grid 只收字串之 `field`),沒有表頭與儲存格;null、undefined、空字串者表格照常而該欄之表頭與值皆空白(2027-01-02 真瀏覽器實測).未裁示,維持現況.
- **帳本盤點之自動化**:以 unit 測試重跑各條盤點指令並斷言命中數與帳本相同(2026-10-07 複審提出);須先把命中數改為機器可讀,暫不採.
- (已定案移出:元件銷毀後呼叫需 grid API 之方法 → R19,2026-10-07.)
- (已定案移出:uploadData 是否需「略過不可編輯欄」之選項 → 維持不受 `kpCellEditable` 約束,JSDoc 已載,主控 2026-10-28 裁示.)
