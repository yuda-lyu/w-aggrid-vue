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
| R01 | 選項無效即預設,有給予時於 console 提示 | 無(位置參數待裁示) |
| R02 | 失敗訊號:下載同步拋 Error、上傳 reject { msg, err };呼叫端函數之錯誤原樣傳出 | 無 |
| R03 | 訊息前綴 `[w-aggrid-vue] <方法名>: `(prop 為 `opt.<鍵>`) | 無 |
| R04 | 資料列之投影只經 pickRowsByKeys,不以 wsemi isearr/ltdtmapping 判斷資料列之有無 | 無 |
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
| R16 | 分頁名規則照抄 hucre | 無 |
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

## 1. 共通規則

### R01 選項無效即預設,有給予時於 console 提示

- **規則**:公開方法之 `opt` 及其各鍵為額外傳入.未給予(null、undefined)時用預設且不提示;有給予但非指定之值或型態時亦用預設,並呼叫 `logUseDefault(vo, 方法名, 鍵, 值, 預設)`,**預設**印出 `[w-aggrid-vue] <方法名>: invalid <鍵>, use default <鍵> <預設>` 與 `{ valueShape: '<形狀>' }`(形狀:`(string)`、`(number)`、`(boolean)`、`(array, length=N)`、`(keys: a,b)` 等,由 wsemi `getDiagShape` 產生),**不印使用端給予之值**(R28;2026-11-24 起,原為字串與數值顯示原值、其餘顯示型態);值只隨 `opt.logDetail`、`opt.funLog` 之細節交出.不拋錯、不 reject.掛鉤類之鍵非函數時視為未給予.
- **不適用**:資料內容之契約(掛鉤或 beforeUpload 之回傳值、無可寫入之列)不屬選項,依 R02、R15、R17 拋錯或 reject.
- **單一擁有者**:F 模組層 `isGiven`、`logUseDefault`(輸出經 R28 之 `diagOf`).
- **盤點**:
  - 帶 opt 之公開方法:`git grep -nE '^ {8}[A-Za-z]+: (async )?function\(.*opt' -- src/components/WAggridVue.vue`(4 筆:showKeys、downloadDisplayData、downloadData、uploadData)
  - 提示站點:`git grep -n 'logUseDefault(' -- src/components/WAggridVue.vue`(13 筆:定義 1、downloadCore 6、showKeys 2、uploadData 4;元件 prop 另有 `logUseDefaultOpt(` 3 筆,R28 之 `unit-diagSites` DS3 鎖定)
- **站點**:

| 方法 | 鍵 | 有效判準 | 預設 | 狀態 |
|---|---|---|---|---|
| downloadData、downloadDisplayData(經 downloadCore) | opt | isobj | {} | 已套 |
| 〃 | funGetKeysHook、funGetLtdtHook、funGetMatHook | isfun | 不呼叫 | 已套 |
| 〃 | useHead | isbol | false | 已套 |
| 〃 | useFormat | isbol | true | 已套 |
| 〃 | fileName | isestr;無 '.' 時補 '.xlsx'(補副檔名不提示) | 'data.xlsx' | 已套 |
| 〃 | sheetName | 見 R16 | 'data' | 已套 |
| uploadData | opt | isobj | {} | 已套 |
| 〃 | beforeUpload | isfun | 不處理 | 已套 |
| 〃 | uploadMode | 'replace' 或 'append'(大小寫敏感) | 'replace' | 已套 |
| 〃 | parseSheetInd | `isp0int(v, { useLimitSafe: true })`(接受整數字串),通過後 cint | 0 | 已套 |
| showKeys | opt | isobj | {} | 已套(2026-10-07) |
| 〃 | opt.applyOrder | isbol | true | 已套(2026-10-07) |
| 元件 prop opt(changeOpt) | opt 本身 | 非空物件(iseobj) | 不更新表格 | 已套(2026-10-07):未給予不提示;有給予而無效時印 `[w-aggrid-vue] opt is invalid, ...the table is not updated`(prop 為主設定,無預設可退,故「預設」為不更新) |
| 〃 | keys、rows | isearr、isarr | 不更新表格 | 已套:印 `[w-aggrid-vue] opt.keys is invalid, ...`/`opt.rows is invalid, ...`(R03) |
| setHeadFilter 之 type、key;fitColumns 之 bDebounce;pasteText 之 showRowIndNow/showColKeyNow | — | — | — | 範圍外:位置參數,非 opt;**待裁示**是否比照(setHeadFilter 之 type 誤植時 ag-grid 靜默改用預設、key 為物件或 null 時靜默結束,皆不拋原生錯誤) |

- **測試**:上傳 U9a、U9b、U9c、U9d、U10、U10a、U11、U12、R_optString、R_optArray、R_modeEmpty、R_modeUpper、R_sheetIndTrue、R_sheetIndEmptyStr、R_sheetIndInfinity;下載 O_keysHookArray、O_hookFalse、O_useHeadStr、O_optNull、S_sheet*、Fn_noExt、W_wtable_raw、W_wtable_disp;showKeys SK6_str、SK6_zero、SK6_x(提示)、SK6_null、SK7、SK12_optNull(不提示)、SK12_optStr(提示);元件 prop O3、O4(提示)、O5(不提示).
- **來源**:使用者裁示 2026-10-06(先定於 uploadData,下載端隨後追認).取代原「無效選項拋錯或開窗前 reject」之決定.
- **取捨**:uploadMode 誤植(如 'apend')會以 'replace' 清掉表格原有數據;使用者知悉後仍採此風格,以 console 提示為訊號.

### R02 失敗訊號:下載同步拋 Error、上傳 reject { msg, err };呼叫端函數之錯誤原樣傳出

- **規則**:
  1. 下載:同步 `throw new Error('[w-aggrid-vue] <方法名>: <訊息>')`,不產檔.
  2. 上傳:`return Promise.reject({ msg, err })`,msg 為簡短代碼(供呼叫端比對,不加前綴),err 為說明;reject 前不寫入表格、不觸發 rowsChange.
  3. 同步拋錯一律為 Error 實例(lint `no-throw-literal`),不 throw 物件常值.兩者形狀不同屬刻意(一同步一非同步,2026-10-06 核准).
  4. 呼叫端提供之函數(三個下載掛鉤、kpCellFormat、beforeUpload)自身之錯誤原樣傳出,不包裝、不 try/catch;beforeUpload 之 reject 值保持同一參照(w-table-vue 以 `err === errNoEffData` 比對).
- **單一擁有者**:downloadCore 內 `newError`;uploadData 內 `newErr`;表格不可用之錯誤為模組層 `getApiOrThrow`(R19).
- **盤點**:
  - 拋錯與 reject:`git grep -nE 'throw |Promise\.reject\(' -- src/components/WAggridVue.vue`(23 筆:throw 12、reject 11)
  - 呼叫端函數之呼叫點:`git grep -nE '(funGetKeysHook|funGetLtdtHook|funGetMatHook|funCellFormat|beforeUpload)\(' -- src/components/WAggridVue.vue`(6 筆)
- **站點**:

| 行 | 位置 | 訊息或代碼 | 狀態 |
|---|---|---|---|
| 214 | getApiOrThrow(R19) | `<方法名>: grid is not available`(10 個需表格之公開方法共用) | 已套 |
| 234 | downloadCore 之 checkSync | `<掛鉤名> must return synchronously, Promise is not supported` | 已套 |
| 307、310 | downloadCore | `funGetKeysHook must return an array of keys`、`... an array of non-empty strings` | 已套 |
| 317 | downloadCore | `no downloadable keys` | 已套 |
| 347、353 | downloadCore | `funGetLtdtHook must return an array`、`... an array of non-empty objects, invalid row[i]` | 已套 |
| 387、392 | downloadCore | `funGetMatHook must return a two-dimensional array`、`... at least one non-empty row` | 已套 |
| 399、405 | downloadCore | `too many rows, Excel allows at most 1048576 rows including the header row`、`too many columns, Excel allows at most 16384 columns, invalid row[i]`(R15) | 已套(2026-10-07) |
| 2481 | showKeys | `[w-aggrid-vue] showKeys: keys must be an array of non-empty strings`(keys 為必要資料,不改欄位狀態) | 已套(2026-10-07) |
| 2904 | uploadData | `can not read file`,err 為 wsemi 原錯誤物件 | 已套;err 刻意不加前綴(保留原物件) |
| 2913 | uploadData | `no file`,err 為 `file selection was canceled` | 已套;err 刻意不加前綴(2026-09-24 起之既有值) |
| 2927 | uploadData | `can not read excel`,err 為 wsemi 之錯誤字串 | 已套;err 刻意不加前綴(既有值) |
| 2935、2941 | uploadData | `can not get data from sheet` | 已套 |
| 2964、2967、2973 | uploadData | `invalid beforeUpload return` | 已套 |
| 2985、3006 | uploadData | `no data` | 已套 |
| 2995 | uploadData | `no matching keys` | 已套 |
| 304、328、344、384、2962 | 下載三掛鉤、下載之格式化函數、beforeUpload 之呼叫點 | 未以 try/catch 包住 | 已套 |
| 1928 | 畫面 valueFormatter 內呼叫格式化函數 | 由 ag-grid 呼叫 | 範圍外 |

- **測試**:
  - 下載拋錯且不產檔:D2、D2b、D3、D4、D5、D6、X1、X2、L_emptyObj、M_empty、M_promise、K_asyncKeys、K_badElem、K_emptyStr、L_mixedRows、L_singleEmpty、M_1d、M_ltdt、M_nullRow、M_emptyRows、M_oneBlankRow、N_noOpt_raw、N_noOpt_disp、N_destroyed_disp、W_wtable_singleCol、C_keys16385、C_keys16385_disp、C_mat16385、C_matRow1Wide、C_rows1048577、C_rows1048577_disp
  - 寫檔才失敗(無法拋錯,只記錄):M_cellStyleBad
  - 表格不可用:E01–E09、E14、X01–X09、X13、W1、W2(R19);showKeys 之 keys:SK13、SK14、SK16–SK19
  - 下載原錯誤:K_throw、L_throw、M_throw、F_throw_raw;無未處理之 rejection:K_rejected、L_rejected、M_rejected
  - 上傳 reject 且表格不變:U1、U1a、U2、U3、U3b、U6、U6a、U6b、U7、U7a、U7b、U7c、U8、U9、U9d、U15、R_noteOnly_noHook、R_noteOnly_identity、R_hookTwoEmptyObj、R_hookUndefinedVals、R_allBlank_replace、R_allBlank_append、R_inplaceNoReturn、W_wtable_identity_allBlank、W_wtable_identity_noteOnly、W_wtable_hook_arrays、C_cancel
  - 上傳原錯誤:U4;哨兵參照:U5、R_thenableReject、W_wtable_hook_headOnly、W_wtable_default_cnHead、W_wtable_default_allBlank、W_wtable_default_headOnly
- **來源**:2026-10-06 下載複審 Q3、Q4、R6、R26;上傳複審 Q8、Q10、R9、R10.

### R03 訊息前綴

- **規則**:套件產生之錯誤訊息與 console 提示以 `[w-aggrid-vue] <方法名>: ` 開頭;元件 prop opt 之訊息(prop 無方法名)為 `[w-aggrid-vue] opt ...` 或 `[w-aggrid-vue] opt.<鍵> ...`(已移除鍵之警告、opt 與其 keys、rows 無效),使呼叫端只記錄錯誤內容時仍可辨識來源.內部方法(changeOpt)之名稱不出現在 prop 之訊息中.
- **盤點**:錯誤見 R02;console:**2026-11-24 起元件碼不再直接呼叫 console**(R28):`git grep -nE '\bconsole\b' -- src/components` 去註解後為 0 筆(`unit-diagSites` DS1 鎖定);輸出站點改以其出口函數盤點:`git grep -nE '\b(logUseDefault|logUseDefaultOpt|logErr|logFixed)\(vo,' -- src/components/WAggridVue.vue`(29 筆:25 個呼叫點加 4 個函式定義,DS3 鎖定呼叫點數).下表之行號為 2026-10-07 之值已不適用,以函式名定位;訊息前綴與文字 2026-11-24 起依 R28(預設輸出為固定詞彙加安全摘要物件,見 R28 站點表)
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

### R04 資料列之投影只經 pickRowsByKeys,不以 wsemi isearr/ltdtmapping 判斷資料列之有無

- **規則**:wsemi `isearr` 對「長度 1 且唯一元素為空({}、''、null、undefined、[]、NaN,即 wsemi iser 之判準)」回 false,`ltdtmapping` 內部以之判斷,故 `ltdtmapping([{}], keys)` 回 `[]`,而 `ltdtmapping([{},{}], keys)` 回 2 列空白列(2026-10-06 以 wsemi 1.9.10 實測).依 keys 投影列一律用模組層 `pickRowsByKeys(rows, keys)`(keys 為空回 [],否則各列 `get(row, key, '')`,列數不變);判斷有無列、非空陣列、二維陣列一律用 `isarr`、`size`、`every(mat, isarr)`.呼叫其他內含 isearr 閘門之 wsemi 函數時,須說明其參數不會落入單一空元素之特例.rows 之元素須為物件;非物件之列經 pickRowsByKeys 各鍵為 ''.
- **單一擁有者**:F 模組層 `pickRowsByKeys`.
- **盤點**:`git grep -nE 'isearr\(|ltdtmapping\(|ltdtkeys2mat\(|binstr\(|arrHas\(|pickRowsByKeys\(' -- src/components/WAggridVue.vue`(11 筆)
- **站點**:

| 行 | 位置 | 狀態 |
|---|---|---|
| 190 | pickRowsByKeys 定義 | 單一擁有者 |
| 2696 | getDisplayData `pickRowsByKeys(rs, keys)` | 已套(2026-10-07);全部欄位隱藏時 keys 為空而回 [] |
| 2716 | getNowData `pickRowsByKeys(rs, vo.keys)` | 已套(2026-10-07);其內部呼叫端 agRowDragEnd、agRowDragLeave 之 rows 隨之正確 |
| 3010 | uploadData `pickRowsByKeys(rows, keys)` | 已套;其前之 no data、no matching keys 檢查須在投影前(投影後各列皆有 keys 之鍵) |
| 369 | downloadCore `ltdtkeys2mat(dataOut, useKeys)` | 刻意不套:dataOut 每列皆含 useKeys 全部之鍵(非空物件),useKeys 已驗為非空;單一 {} 列之下載見 C7、C8 |
| 979 | filterRows `binstr(c, filterall)` | 範圍外:keys 為非空之 filterall,非資料列之判斷 |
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
- **盤點**:`git grep -nE 'getApiOrThrow\(|isGridAvailable\(|vo\.getApi\(\)' -- src/components/WAggridVue.vue`(2026-11-01 為 38 行:getApiOrThrow 13 行(定義 1、呼叫 12)、isGridAvailable 11 行(定義 1、呼叫 10)、vo.getApi() 16 行(其中 3 行為註解);2026-10-07 為 30 行,其後新增之站點〔R21 標頭捲動、R22 貼上、R23 列拖曳、R25 覆蓋層、R26 finishFade〕皆在 getApiOrThrow 內、isGridAvailable 之引數,或為下表之刻意不套);命中之 `vo.getApi()` 須皆在 getApiOrThrow 內、isGridAvailable 之引數或註解,或為下表之刻意不套.
- **站點**:

| 方法 | 處置 | 狀態 |
|---|---|---|
| showKeys、getDisplayDataKeys、getDisplayData、getNowData、pasteText、downloadDisplayData | getApiOrThrow(同步拋錯) | 已套(2026-10-07;downloadDisplayData 原只判 null) |
| getFilters、clearHeadFilterAll | getApiOrThrow(reject) | 已套(2026-10-07) |
| setHeadFilter、clearHeadFilter | getApiOrThrow,await setColumnFilterModel 後再取一次 | 已套(2026-10-07) |
| refresh(delay 後)、fitColumns 之 fit(去抖動、resize 後)、setRowsPinnTop、setRowsPinnBottom(呼叫端之產生函數與 cellChange 等回呼之後) | isGridAvailable 不成立即 return | 已套(2026-10-07) |
| finishFade 之 `refreshCells({ force: true })`(淡入結束且尺寸穩定之去抖動後,R26;淡入期間呼叫端經 getApi 銷毀 ag-grid 者) | isGridAvailable 不成立即略過補繪,state 仍落定為 shown(FD10 守護:無銷毀後呼叫之 ag-grid 警告) | 已套(2026-11-01) |
| triggerFilterChange | 見 R20 | 已套(2026-10-07) |
| agCellKeyDown 之 `vo.getApi().stopEditing()`、agRowDragEnd 與 agRowDragLeave 之 `getNodeRows(vo.getApi())`(R23,於呼叫端回呼之前取得)、agRowSelect 之 params.api、HeaderSlotRenderer 之 params.api | 由 ag-grid 之事件或表頭元件呼叫,當下表格必在 | 刻意不套(HeaderSlotRenderer 之銷毀見 R08) |
| getApi | 原樣回傳(null 或可能已銷毀之 api) | 範圍外:存取器;w-table-vue 以 isfun 檢查後使用 |
| downloadData、uploadData、getGridOptions | 不需表格 | 範圍外(uploadData 見 R17 第 8 步) |

- **測試**:`test/e2e-lifecycle.test.mjs` 之 E01–E17(元件銷毀後)、X01–X14(ag-grid 已銷毀、元件仍在)、W1、W2(await 期間銷毀)、PB1(使用者編輯後宿主於 cellChange 回呼內移除表格,置底列不得出錯);各格並斷言 console 無原生 TypeError 與 ag-grid 已銷毀之警告;N_destroyed_disp、N_destroyed_raw(下載).
- **來源**:2026-10-06 盤點之候選規則;2026-10-07 規則帳本盤點缺陷之修正(三方複審:isDestroyed、await 後重取、內部路徑、固定列回呼).

### R28 診斷輸出(console)一律經單一出口 diagOf:預設只印固定詞彙、鍵名、值之形狀與錯誤摘要,不印資料值

- **規則**(跨套件規格〈診斷輸出與遮罩〉D1 單一實作、D2 預設不輸出資料值、D4 永不拋錯;2026-11-24,排程第 605 項,主控派工;修前實測見 state.md):
  1. 元件碼(`src/components/*`)**不直接呼叫 `console`**;一切輸出經模組層 `diagOf(vo)`(wsemi `getDiag(元件 opt, DIAG_CFG)`,不自寫遮罩、摘要或形狀函數;`DIAG_CFG.safeKeys` 為 `valueShape`、`localeKey`、`colKey`),經四個薄函數:`logUseDefault`(R01,12 站)、`logUseDefaultOpt`(元件 prop,3 站)、`logErr`(錯誤,6 站)、`logFixed`(固定詞彙,4 站);呼叫皆以元件實例 `vo` 為第一引數(opt 於**輸出時**才讀,執行中變更即時生效).
  2. **預設輸出**只含:label(固定詞彙,不內插使用端給之值或錯誤訊息)與 safe 物件:`valueShape`(`diag.shape(值)` ⇒ `(string)`、`(number)`、`(boolean)`、`(array, length=N)`、`(keys: a,b)`、`(boxed)`…,**永不輸出值**)、`localeKey`(opt.localeText 之字典鍵名)、`colKey`(欄位 key)——鍵名為結構,非資料值——與 `errType`、`errCode`(`diag.brief(錯誤)` ⇒ 類別與白名單內代碼,**不含訊息原文與堆疊**).
  3. **使用端選項**(元件 `opt` 之鍵,JSDoc `@vue-prop`):`opt.logDetail === true` ⇒ console 改印遮罩後之細節(使用端給之值、錯誤本體);`opt.funLog` 為函數 ⇒ 本套件**全部**診斷輸出(含固定詞彙)只交給 `funLog(label, safe, detail)`(固定詞彙之站無第 3 引數),不寫 console,`() => {}` 即關閉;`funLog` 自身拋錯或回傳 rejected Promise 不影響方法、不外洩(D4).`opt` 本身無效(非物件,如 `'abc'`)時無從攜帶選項,依預設輸出(此時只有固定詞彙之 `opt is invalid...`).預設行為即不印資料值,**不需使用端改碼才安全**.
  4. 行為不變:無效選項仍用預設(R01)、error 值與 reject 值(R02:`{ msg, err }`、`throw Error`)為對呼叫端之 API 值,不在本規則(非 console);範例碼 `src/App*.vue` 之 console 為宿主端示範(`toolg/gDistRollupComps.mjs` 只打包 `src/components/WAggridVue.vue`,不在 dist),不屬套件輸出.
  5. **相依之固定詞彙函數(2026-11-26 oag492k,wsemi 1.9.79 起)**:wsemi 之 `downloadExcelFileFromData`、`getExcelU8ArrFromWorkbook`、`getExcelU8ArrFromData` 於寫檔器拒絕時回傳之 `{ error }` 為固定詞彙字串(`can not convert data to Excel`、`can not convert wb to Excel`;原為寫檔器之 `Error`,其訊息帶出分頁名稱等輸入內容),原生錯誤只經其診斷出口 `opt.funLog(label, safe, detail)`(`detail` 為遮罩後之錯誤副本:內建錯誤類別〔`TypeError` 等〕同類別、訊息保留;hucre 自訂類別〔如 `InvalidArgumentError`〕為 `Error` 外殼加自有之 `name`,`errType` 為 `Error`,與遮罩前相同;wsemi 於建活頁簿失敗之路徑 `detail` 可為字串)或 `opt.logDetail` 交出;且 `downloadExcelFileFromData` **未給 funLog、logDetail 時預設自行 `console.log` 一則**(`[wsemi downloadExcelFileFromData] can not convert workbook to Excel` 加 `{ errType }`,`getExcelU8Arr*` 預設靜默).本套件之作法(`downloadCore`,`funLogWsemi`):①給 wsemi **本地** `funLog` 取回原生錯誤(旗標加值;不以 `cause === null` 判斷有無取回);②**不給 `logDetail`**(給了 wsemi 自行寫 console,輸出變兩則;`funLog` 與 `logDetail` 並給時 `funLog` 優先,行為等價但靜態鎖 DS8 擋);③**不轉交使用端 `opt.funLog`**(使用端之 funLog 只收 `logErr` 那一則);④有取回者**以取回之原生錯誤本身作 `logErr` 之 err**(不包 `Error.cause`:包一層則 `diag.brief` 之 `errType` 變 `Error`,失去原生型別),使預設輸出之 `errType` 為原生錯誤之型別(`TypeError` 等)、細節出口(`opt.logDetail`、`opt.funLog` 之第 3 引數)照舊含原生原因;⑤未取回者(wsemi 於診斷出口之前即拒絕:`fileName` 含 NUL 字元)用 wsemi 之固定詞彙字串作 err,`errType` 為 `string`,細節為該固定詞彙;⑥預設輸出照舊不含使用端之值、錯誤訊息原文與堆疊,輸出恆為本套件一則.
- **單一擁有者**:F 模組層 `diagOf`(`getDiag` 於本檔只呼叫一次);相依固定詞彙函數之呼叫點為 `downloadCore` 之 `downloadExcelFileFromData`(元件碼內唯一).
- **盤點**:`git grep -nE '\bconsole\b' -- src/components`(去註解後 0 筆);`git grep -nE '\b(logUseDefault|logUseDefaultOpt|logErr|logFixed)\(vo,' -- src/components/WAggridVue.vue`(29 筆:25 個呼叫點〔12+3+6+4〕加 4 個函式定義之參數列).
- **盤點(相依之固定詞彙函數,規則 5;2026-11-26 oag492k)**:`git grep -nE "from 'wsemi/src/(downloadExcelFileFromData|getExcelU8ArrFromWorkbook|getExcelU8ArrFromData|o2j|obj2str|obj2stru8arr|obj2u8arr|fsReadJson|fsEnsureBins[A-Za-z]*|exec[A-Za-z]*|getObjSize)\.mjs'" -- src toolg test`(wsemi 1.9.79 批 10 之固定詞彙函數全集;wsemi 再升版時依其破壞性變更紀錄補函數名)與 `git grep -nE "downloadExcelFileFromData\(|getExcelU8ArrFromWorkbook\(|getExcelU8ArrFromData\(" -- src toolg test`.站點全集 3 個匯入、3 個呼叫(元件碼 1、測試 2):

| 站點 | 函數 | 判定 | 說明 |
|---|---|---|---|
| `src/components/WAggridVue.vue`(`downloadCore`) | `downloadExcelFileFromData` | **已套** | 規則 5:本地 `funLogWsemi` 取回原生錯誤;`api-consoleNoValues` 之 D/F/L/N 之 `write_fail`、`write_fileNul`、T 之 `write_fail`、D2 之 `write_fail`、`write_reject`、X2(同頁連續);DS7、DS8 靜態鎖 |
| `test/unit-hucre-limits.test.mjs`(`write()`) | `getExcelU8ArrFromWorkbook` | **已套** | 以本地 `funLog` 取回原因(`reason`),逐拒絕條件斷言其訊息片段;`error` 斷言為固定詞彙字串且不含分頁名稱 |
| `test/tools/e2e-setup.mjs`(`writeXlsx`) | `getExcelU8ArrFromWorkbook` | **刻意不套** | 產製上傳用 xlsx 夾具,只取成功值(`fs.writeFileSync(fp, u8a)`);輸入為本庫自備之合法資料,不讀 `.error` 或其訊息;失敗時 `writeFileSync` 對非位元組之物件拋錯而使該測試失敗(fail-closed) |

  同批之其他固定詞彙函數(`o2j`、`obj2str`、`obj2stru8arr`、`obj2u8arr`、`fsReadJson`、`fsEnsureBins*`、`exec*`、`getObjSize`):本庫 src、toolg、test 皆**未匯入**(0 站).wsemi 1.9.79 批 10 之其他改動:`cstr`(已撤銷 Proxy 回 `''`)、`cint`(opt 讀取)、`isnull`、`isundefined`(以 `===` 判定,偽造標籤之物件改為 false):元件碼之呼叫入參為儲存格值、索引與 `ag-grid` 之參數(非偽造標籤之物件或已撤銷之 Proxy),結果不變(全庫連動跟跑 2026-11-26:除寫檔類 19 格外 588 格通過),非訊息改字,不在本規則.`getDataFromExcelFileU8Arr`(`uploadData`、測試讀回)之 `{ error }` 早已為固定詞彙字串(本批未變),`uploadData` 以 `err: r.error` 交呼叫端(R02)、wsemi 於其內另自行 `console.log` 固定詞彙一則(見第 6 節 #27)——無原生錯誤可取回(wsemi 無診斷出口),屬 wsemi 範圍.
- **站點**(預設輸出;`[w-aggrid-vue]` 前綴為 R03,表中省略):

| 站點 | label(固定詞彙) | safe | 修前(2026-11-24 實測)印出 |
|---|---|---|---|
| downloadCore 之 opt、三掛鉤、useHead、useFormat、fileName、sheetName;showKeys 之 opt、applyOrder;uploadData 之 opt、beforeUpload、uploadMode、parseSheetInd(logUseDefault 12 站) | `<方法名>: invalid <鍵>, use default <鍵> <預設>` | `{ valueShape }` | `invalid <鍵>[<使用端給之值>]`(字串與數值顯示原值) |
| changeOpt 之 localeText、showOverlayWhenFilteredEmpty、localeText 各鍵(logUseDefaultOpt 3 站) | `opt.localeText is invalid, use default {}`、`opt.showOverlayWhenFilteredEmpty is invalid, use default true`、`opt.localeText[<key>] is invalid, use default text` | `{ valueShape }`(各鍵另有 `localeKey`) | `…is invalid[<值>]…`(鍵名在 label 內) |
| downloadCore 寫檔之 `{ error }` 與 `.catch`(2 站) | `<方法名>: can not write excel file` | `{ errType, errCode? }`(`{ error }` 站之 `errType` 為取回之寫檔器原生錯誤之型別,如 `TypeError`;wsemi 於診斷出口前即拒絕者〔fileName 含 NUL〕為 `string`;規則 5) | 印出錯誤本體(訊息原文與堆疊,可能含儲存格內容) |
| fitColumns、triggerFilterChange、finishFade 之 catch(3 站) | `fitColumns:`、`triggerFilterChange:`、`finishFade:` | `{ errType, errCode? }` | 印出錯誤本體(含堆疊與頁面網址、路徑) |
| pasteText 之 kpCellEditable 拋錯(1 站,同欄同次貼上一次) | `pasteText: kpCellEditable threw, the cell is treated as not editable` | `{ colKey, errType, errCode? }` | `kpCellEditable[<欄>] threw…: <使用者函數所拋出之訊息原文>`(含該列之值) |
| changeOpt 之 opt、opt.keys、opt.rows 無效與已移除鍵警告(logFixed 4 站) | 原文不變(固定詞彙) | 無 | 同左(已移除鍵警告原為 `console.warn`,改為 `console.log`) |

- **刻意不套/範圍外**:①error 值與 reject 值(R02)非 console;②範例碼之 console(`src/App*.vue`,2026-11-24 實測去註解行後 69 處 `console.log`、分布於 28 檔,印宿主端自己呼叫元件方法之結果、回呼參數與 catch 到之錯誤〔宿主之 `console.log(err)`〕,為示範宿主寫法之用途,不是套件輸出);③ag-grid、w-component-vue 等相依套件自身之輸出;④wsemi `getDiag` 之 level 只有 `log`、`error`,已移除鍵警告原 `console.warn` 之等級降為 `log`(已列回饋,建議 wsemi 增 `warn`).
- **測試**:`test/api-consoleNoValues.test.mjs`(各站預設輸出恰為預期、不含 CANARY 值與堆疊;`funLog` 逐站接線;`logDetail` 代表站;空函數、拋錯、rejected Promise 之容錯;規則 5:D/F/L/N 各格斷言 console 無 wsemi 自行輸出〔第 1 引數以 `[wsemi ` 起首〕、`D2_write_fail`、`D2_write_reject` 斷言預設輸出不含原生錯誤之訊息原文〔原文取自同案例 funLog 之細節〕、`write_fileNul` 驗未取回原因之分支)、`test/e2e-consoleNoValues.test.mjs`(使用者真滑鼠加真鍵盤 Ctrl+V 之貼上路徑)、`test/unit-diagSites.test.mjs`(DS0–DS8:站點全集與單一出口之靜態鎖;DS8 鎖相依固定詞彙函數之匯入全集、唯一呼叫點之形狀、不給 logDetail、不轉交 opt.funLog)、`test/unit-hucre-limits.test.mjs`(以本地 funLog 取回寫檔器拒絕之原因,逐條件斷言);既有之 R01、R03、R10、R22 斷言之期望字串隨之改為新格式(api-localeText AL6;e2e-overlay OV23、OV24;e2e-display-slots S5、S7;e2e-download-extended 之 S_*、O_*;e2e-pasteEditable PT9、PT18;e2e-showKeys SK6*、SK12;e2e-upload-matrix 之 U9*、U10、U12、R_*).
- **已知限制**:相依套件之 console 輸出不經本出口,見第 6 節 #27(`downloadExcelFileFromData` 寫檔失敗時之自行輸出已於 2026-11-26 解除:本地 `funLog` 接走,規則 5;其餘 wsemi 之 `domDetect`、`getDataFromExcelFileU8Arr` 之固定詞彙輸出仍不經本出口).
- **來源**:排程第 605 項(主控 2026-11-24 派工);跨套件規格〈診斷輸出與遮罩〉D1、D2、D4、§2(`getDiagShape`、`getDiagBriefErr`、`getDiag`);同項 w-conver-hapi 2.1.43 之作法(單一出口、`logDetail`／`funLog`).

## 2. 畫面呈現

### R06 儲存格文字只經 cvCellText;valueFormatted 以 bCellFormat 門控

- **規則**:預設 cellRenderer 與 CellSlotRenderer 之 fallback 一律經 `cvCellTextByParams` → `cvCellText`:null、undefined 為 '',字串與數值(含 ±Infinity)為 cstr,NaN(以 wsemi `isnan` 判)為 'NaN'(`JSON.stringify` 會得 'null',與空值及字串 'null' 無從分辨),其餘(物件、陣列、布林等)為 `JSON.stringify`,無法轉為 JSON 字串者(循環參照而拋錯;函數、Symbol、toJSON 回 undefined 者得 undefined)為 '';**回傳值恆為字串**.與 w-geo-vue 之 `src/js/getCellText.mjs` 同一寫法,改一處須同改另一處.renderer 不得回傳物件(ag-grid 會當 DOM 節點 appendChild 而拋錯,並中斷整表渲染).只有該欄有 kpCellFormat 時(cellRendererParams.bCellFormat 為 true)才採用 valueFormatted;slot props 之 valueFormatted 亦同,否則 ag-grid 對推斷為物件之欄自帶之 '[object Object]' 會流入.
- **單一擁有者**:F 模組層 `cvCellText`(145)、`cvCellTextByParams`(173).
- **盤點**:`git grep -nE 'cvCellText(ByParams)?\(|bCellFormat' -- src/components/WAggridVue.vue`(11 筆)
- **站點**:預設 renderer 2621、CellSlotRenderer fallback 538、cell-render slot props 532、cell-tooltip slot props 545、cellRendererParams 2616 與 2624:皆已套.
- **對稱**:下載之 null 亦輸出 ''、NaN 亦輸出 'NaN'(R14),與畫面一致.
- **已知限制**:無效日期(`new Date(NaN)`)之 toJSON 回傳 null,仍顯示 'null'.
- **測試**:`test/unit-cellText.test.mjs` 之 CT1–CT5(取元件原始碼之兩函數以 node 執行:空值、字串與數值、物件與陣列、無法轉為 JSON 字串者、NaN,及經 `cvCellTextByParams` 之兩個來源)、`test/e2e-display-objcell.test.mjs` 之 OC1(16 格)、`test/e2e-display-slots.test.mjs` 之 S1、`test/e2e-kpCellFormat.test.mjs`(無 kpCellFormat 之物件欄仍顯示 JSON 字串).
- **來源**:2026-09-04 提交 d5a8d81、2026-09-05 提交 9ce2e47.

### R07 kpCellFormat 之作用範圍與簽名

- **規則**:`opt.kpCellFormat[key](value, key, row, params)` 作用於畫面顯示(colDef.valueFormatter)與下載(useFormat 為 true 時);排序與過濾依原值.row 一律為該列完整數據(畫面為 params.data,下載為完整來源列),下載時 params 為 null.回傳值原樣使用,套件不檢查、不轉換(含 Promise);回傳 null、undefined 代表不格式化.所有原值(含空值)原樣傳入,空值如何呈現由呼叫端決定.
- **單一擁有者**:畫面為 keys2columns 之 valueFormatter(1921–1931);下載為 downloadCore 之提取段(320–340).
- **盤點**:`git grep -n 'funCellFormat(' -- src/components/WAggridVue.vue`(2 筆:328 下載、1928 畫面)
- **站點**:兩筆皆已套.
- **測試**:`test/e2e-kpCellFormat.test.mjs` 之 F1–F11;下載 F_rowDep_raw_exclMake、F_rowDep_disp_exclMake、F_rowDep_raw、F_order_raw、F_order_raw_reorder、K_dupFmt(重複 key 不重複格式化)、L_addRowsNoSource(掛鉤新增之列不再格式化)、F_throw_raw、F_formatDisplayExclude、F_formatOff.
- **來源**:2026-09-05 提交 9ce2e47;使用者裁示「回傳值由呼叫端負責」;2026-10-06 下載複審 R10、R21.

### R08 自訂表頭補齊預設表頭之互動指示;監聽成對移除

- **規則**:HeaderSlotRenderer(head-render、head-tooltip slot 時使用)須自行實作 ag-grid 預設 HeaderComp 之:filter 圖示(聽 column 之 filterChanged,未過濾時 ag-hidden)、選單鈕常駐(gridOption suppressMenuHide 時加 ag-header-menu-always-show)、排序箭頭與多欄排序序號(聽 grid 層級之 sortChanged).凡 addEventListener 或 on 必有對應之 removeEventListener 或 clear,於 beforeDestroy 執行;grid 可能已銷毀時先檢查 isDestroyed 並 try/catch.
- **單一擁有者**:HeaderSlotRenderer(463–664).
- **盤點**:`git grep -nE 'addEventListener\(|removeEventListener\(|\.de\.(on|clear)\(' -- src/components/WAggridVue.vue`(10 筆,須兩兩成對)
- **站點**:sortChanged 616 與 658、filterChanged 624 與 651、window paste 902 與 917、domDetect 884 與 911、標頭容器 scroll(R21)1352 與 1356:皆成對,已套.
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

- **規則**:`applyColumnState` 只給 `{ colId, hide }`,不回灌 getColumnState 之 width、sort、pinned;opt.applyOrder 預設 true(依 keys_new 重排),false 時只切換顯示並保留目前欄序(含使用者拖曳後之順序);固定欄(pinned)不論順序一律在左區.
- **盤點**:`git grep -nE 'applyColumnState\(|applyOrder' -- src/components/WAggridVue.vue`(9 筆,皆在 showKeys)
- **站點**:showKeys,已套;applyOrder、opt 無效時之提示屬 R01,keys 之契約屬 R02.
- **測試**:`test/e2e-showKeys.test.mjs`(SK1–SK19);範例 SKX1、SKX2、AL-*(`test/e2e-examples-display.test.mjs`).
- **來源**:2026-09-16 提交 673d2b3(外部建議文件之建議二).

### R20 過濾狀態以同步之 getFilterModel 取得;filterChange 每次變更恰 1 次、表格不存在不發

- **規則**:
  1. getFilters 先 `await $nextTick()`(首次 render 中由 computed changeFilterall 觸發時子組件 ag-grid 尚未建立),再以 getApiOrThrow(R19)取 api,以同步之 `getFilterModel()` 取生效中之模型(含隱藏欄),依 opt.keys 之順序以 `fm[key]` 收 iseobj 者(getFilterModel 之鍵序為過濾器建立順序;key 含 '.' 時不可用 lodash get).不使用 `getColumnFilterInstance`(對未啟用過濾之欄與不存在之 key 永不 resolve),不讀非公開之 appliedModel.
  2. opt.filterChange 於掛載與 filterall 變更(from 'filterall')、表頭過濾變更(from 'heads',含 setHeadFilter、clearHeadFilter、clearHeadFilterAll 與使用者於浮動過濾之輸入)各發 1 次;flts 為觸發後下一個更新週期讀取之狀態;各事件依觸發順序發出.
  3. 表格不可用時不發事件(取得過濾狀態之前或之後銷毀皆然);表格可用而取得失敗時以 `[w-aggrid-vue] triggerFilterChange:` 記錄且不發,不以錯誤之過濾狀態通知呼叫端.呼叫端之 filterChange 自身拋錯則原樣傳出(R02 第 4 項).
  4. clearHeadFilterAll:有生效過濾時由 ag-grid 之 setFilterModel 觸發 onFilterChanged(不再自行觸發),無生效過濾時自行觸發,皆恰 1 次.
  5. computed changeFilterall 只應依賴 filterall:triggerFilterChange 於同步段只讀 filterall,vo.keys 由 getFilters 於 await 之後讀取(否則 opt 換成新 keys 陣列時 computed 重算而多發 filterall 事件).
- **單一擁有者**:getFilters、triggerFilterChange、clearHeadFilterAll.
- **盤點**:`git grep -nE 'getColumnFilterInstance|getFilterModel\(|onFilterChanged\(|triggerFilterChange\(' -- src/components/WAggridVue.vue`(9 行;getColumnFilterInstance 須為 0)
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

### R21 標頭容器被程式單獨捲動時,資料區須捲到相同位置

- **成因(2026-10-20 真瀏覽器實測,Gitea issue #9)**:ag-grid 31 之水平捲動只由資料區 `.ag-center-cols-viewport` 單向同步到標頭 `.ag-header-viewport`(GridBodyScrollFeature 之 `horizontallyScrollHeaderCenterAndFloatingCenter`),從不讀回標頭自身之 scrollLeft.標頭容器雖為 overflow:hidden,仍可被**程式或瀏覽器**單獨捲動:Playwright `locator.click()` 對只露出一部分之元素先捲入可見(置中)、呼叫端對標頭內元素 `scrollIntoView()`、對標頭內可聚焦元素 `focus()`.標頭 scrollLeft 變動而資料區不動,每欄欄名即對到相鄰欄之資料.
  - **與本套件標頭範本無關**:原生 ag-grid-community 31.3.4(無本套件範本)、預設標頭、head-render slot、slot 內含可聚焦元素(a),四者同樣重現(`locator.click` 標頭格:hv=52/cv=0).真滑鼠點擊露出之部分、鍵盤 Tab/方向鍵走過標頭(ag-grid 先 ensureColumnVisible)、真滑鼠點擊 slot 內之 a,皆不引起標頭單獨捲動.「可聚焦元素觸發捲入」只有程式 `focus()` 才成立(與 scrollIntoView 同屬程式觸發).
- **規則**:agReady 對 `.ag-header-viewport` 掛 scroll 監聽,標頭與資料區 scrollLeft 相差 ≥1px 時排入下一個畫面幀再確認:資料區於期間未動(位置與事件當下相同)而仍不一致,才使資料區跟上標頭(以標頭位置為準:目標是被有意捲入可見的位置;Playwright 以捲入後之位置算點擊座標,還原標頭會使目標移位).**跟上時同時寫入資料區 `.ag-center-cols-viewport` 與 ag-grid 之橫向捲軸元件 `.ag-body-horizontal-scroll-viewport`**:ag-grid 同一時間只接受一個捲動來源(`isControllingScroll`;使用者拖曳捲軸後 500ms 內只認捲軸、其餘認資料區,被拒之寫入會使捲軸位置、頂/底釘選列之 translateX、欄虛擬化停在舊位置而資料區已動——2026-10-20 實測 fake=300、cv=276、最右欄未渲染,兩位審查者獨立指出),兩處皆寫則不論當下由誰掌控,ag-grid 都走完整同步.資料區捲動範圍小於標頭到不了該位置者,再隔一幀仍不一致則標頭還原為資料區位置.ag-grid 自身之資料區→標頭同步、連續滾輪(資料區仍在動)皆不介入.容許差 1px(`isSync`):ag-grid 同步標頭時對位置取整(`onHScrollCommon` 之 `Math.round`),縮小容許值會與其取整互相追逐.beforeDestroy 移除監聽並取消排程中之畫面幀.
  - **範圍差之成因**(minimax 審查指出,已核對 ag-grid.css):`.ag-ltr .ag-header-cell-resize { right: -4px }`,最末欄之欄寬調整把手溢出標頭容器 4px,故標頭可捲範圍比資料區多 4px(7 欄×150px、表寬 950:標頭 1054、資料區 1050),與垂直捲軸無關.
  - **已知限度(不處理,已登記)**:①第一次補償寫入後、ag-grid 回寫標頭前,若標頭又被捲到新位置,新位置會被回寫蓋掉(連續兩幀內之兩次程式捲動;平滑捲動 `scroll-behavior: smooth` 亦屬此類),不含於本規則;②背景分頁不執行畫面幀,錯位持續到分頁回前景;③`bindHeaderScrollSync` 只掛監聽、不於綁定當下檢查既有錯位(gridReady 時兩者皆在初始位置);④呼叫端僅以 getApi().destroy() 銷毀 ag-grid 而外層元件仍存活時,監聽與閉包保留到元件銷毀;⑤高 DPI 小數 scrollLeft、觸控慣性、RTL(元件未開放 enableRtl)未實測;⑥以 querySelector 取表格內第一個符合者,表頭 slot 內再嵌套一個 w-aggrid-vue 時可能綁錯(未實測,不支持此用法).
- **單一擁有者**:bindHeaderScrollSync(掛)、unbindHeaderScrollSync(拆).
- **盤點**:`git grep -nE 'bindHeaderScrollSync|headerScrollOff|ag-header-viewport|ag-center-cols-viewport|ag-body-horizontal-scroll-viewport' -- src/components/WAggridVue.vue`
- **站點**:

| 位置 | 處置 | 狀態 |
|---|---|---|
| agReady → bindHeaderScrollSync | 掛監聽 | 已套 |
| beforeDestroy → unbindHeaderScrollSync | 拆監聽、取消畫面幀 | 已套 |
| 浮動過濾列 | 與欄名列同在 `.ag-header-viewport` 內,隨之 | 範圍內 |
| 釘選左側欄之標頭 | 無水平捲動(HS5、HS6、HS16) | 範圍外 |
| 右側釘選(元件無 opt,經 getApi().applyColumnState 可達) | 中間欄仍為單一捲動容器(HS28) | 範圍內 |
| 頂部、底部釘選列 | ag-grid 以 translateX 同步資料區位置,非 scrollLeft;因跟上時寫入橫向捲軸元件而走完整同步,儲存格左緣與欄名對齊(HS26) | 間接受益(已驗) |
| 垂直方向 | 未涉本問題 | 範圍外 |
| RTL | 元件未開放 enableRtl,未驗 | 範圍外 |

- **測試**:`test/e2e-headerscroll.test.mjs` 31 格,宿主頁 `test/pages/headerscroll.html`(查詢字串切換標頭範本、釘選、置頂置底列、寬度、欄數、列數;頁首包裝 addEventListener 記錄 `.ag-header-viewport` 之 scroll 監聽註冊與移除).
  - 修(修前 HEAD 紅,19 格):HS1–HS8(locator.click 欄名文字/標頭格 × 預設/slot/slot 含 a × 有無釘選 × 末欄且有垂直捲軸)、HS9(呼叫端 `focus()`)、HS10(呼叫端 `scrollIntoView()`)、HS11(補償後回捲)、HS17(監聽成對移除)、HS18(資料區已在最右之範圍差)、HS19(左緣被裁切之欄,方向相反)、HS20(連續兩次程式捲動)、HS21(銷毀後重建)、HS22(0 列)、HS26(拖曳橫向捲軸後 500ms 內之來源仲裁,含置頂置底列)、HS28(經 API 右側釘選).
  - 保留(修前後皆綠,12 格):HS12(真滑鼠點擊,預設/含 a)、HS13(先以滾輪捲到完整可見再點之對照組,預設/slot)、HS14(鍵盤 Tab 與方向鍵逐欄,預設/含 a)、HS15、HS16(連續快速滾輪,資料區只前進不倒退、最終 400)、HS23(同一任務內標頭 100/資料區 300 → 皆 300)、HS24(確認前資料區又被捲動 → 皆為資料區之位置)、HS25(滾輪置於標頭上,皆不捲動)、HS27(同一任務內先資料區 300 再標頭 400 → 皆 300).
  - 判準:`alignedProblem`(hv、cv 差 <1px;已渲染各欄標頭格與第 0 列儲存格左緣差 ≤0.5px,至少 3 欄含目標欄;需完整可見者目標欄標頭格在容器內);`waitAligned` 達一致後再觀察 300ms 仍須一致.排序斷言為已渲染各列升冪且第 0 列為 v000.
  - **變異**(2026-10-20,單點變異後重建 dist 跑全檔,每次都還原並重建):M1 不掛監聽(等同修正前)→ 19 格紅(恰為上列「修」)、12 格綠;M2 拿掉第二階段(標頭還原)→ HS18;M3 拿掉 removeEventListener → HS17;M4 不延後直接採用 → HS18、HS26、HS23;M5 拿掉「資料區於期間未動」之判斷 → HS24;M6 跟上時不寫橫向捲軸元件 → HS26;**M7 銷毀時不取消畫面幀 → 無格轉紅**(脫離 DOM 後之畫面幀讀寫皆為 0,無可觀察後果,屬資源衛生,不設測試).
  - **已知限度**:「標頭落後資料區」之競態以 CDP 滾輪(間隔 0/4/8/16/33ms × 40 次)實測,標頭事件當下 hv≠cv 之次數為 0,此環境無法自然重現,延後確認與「資料區未動」判斷屬防禦性設計,以 HS23、HS24、HS27 之合成情境守護;橫向捲軸以程式捲動捲軸元件模擬(Playwright headless 以 `--hide-scrollbars` 啟動,無法拖曳原生捲軸);觸控慣性、背景分頁暫停畫面幀、高 DPI 之小數 scrollLeft 未實測.
- **來源**:2026-10-20 Gitea issue #9(使用端之 e2e 發現,建議檔 `建議w-aggrid-vue修正.md`);建議書推測之成因(欄名格取得焦點使瀏覽器只捲標頭)經實測部分成立(僅程式觸發),主因為 Playwright 之捲入可見.

### R22 元件自寫之資料寫入路徑一律經 isCellEditable 判斷,語意同 ag-grid 之 colDef.editable

- **成因(2026-10-28,Gitea issue #13,w-web-perm 提出)**:`opt.kpCellEditable[key]` 原樣指給 `colDef.editable`(F:1947),ag-grid 原生入口(雙擊、F2、鍵入)皆依 `column.isCellEditable(rowNode)` 判斷,傳入函數即可逐列唯讀.元件自寫之貼上(Ctrl+V → agCellKeyDown → pasteText)原本把各欄 `colDef.editable` 存成表、以真值判斷,函數恆為真值 → 唯讀列上貼上仍寫入(修前 HEAD:pasteText 之 `kpEditable[v.field] = v.editable`、`if (!kpEditable[trueColKey])`).
- **規則**:
  1. `kpCellEditable` 之值型態同 ag-grid `colDef.editable`:布林值(整欄)、函數 `(params) => boolean`(逐儲存格求值,`params` 為 EditableCallbackParams:node、data、column、colDef、api、columnApi、context);其他型態(非布林非函數,如 `1`、`'yes'`)ag-grid 視為不可編輯(`Column.isColumnFunc` 僅認布林與函數),貼上同之.
  2. 元件自寫、不經 ag-grid 編輯器而直接寫入資料列之儲存格路徑,寫入前一律經模組層 `isCellEditable(column, node, onError)`;不得另存 editable 表、不得以真值判斷、不得自行讀 `colDef.editable`.
  3. `isCellEditable` 委由 ag-grid 之 `column.isCellEditable(node)`(與 ag-grid 自身入口同一個判斷,升版時語意隨 ag-grid),回傳依真假(`!!`);**函數拋錯 → 視為不可編輯並回 false,拋錯交 `onError` 通報,不使整批寫入失敗;通報本身再拋錯(拋出之值無法轉字串)亦不外傳**(外審 terra 指出,PT18).editable 函數須無副作用(ag-grid 亦同要求).
  4. pasteText 之處置:逐儲存格判斷(`column` 為 `getAllGridColumns()` 之 Column、`node` 為 `forEachNodeAfterFilterAndSort` 之畫面列節點,故排序、表頭過濾後仍依畫面列);唯讀者略過,**欄位索引照常遞增**(起點格唯讀亦然);**判斷於寫入前全部完成**(先收集 `writes`,迴圈結束後才寫,同次貼上先寫入之儲存格不影響後面儲存格之判斷,與欄/列迴圈順序無關);**寫入落在被判斷之 `node.data`**,不以 `node.id` 索引 `vo.rows`(filterall 生效時 rowData 為過濾後之子集,`node.id` 為子集索引,與 `vo.rows` 索引不同——修前 `rows[node.id]` 會寫到畫面以外之列,使逐列唯讀亦可被繞過);函數拋錯時同一次貼上同一欄於 console 說明一次:`[w-aggrid-vue] pasteText: kpCellEditable[<key>] threw, the cell is treated as not editable: <錯誤訊息>`(R03 前綴).
  5. 布林值行為不變:`true` 全欄寫入、`false`/未給(`undefined`)整欄略過.
  6. **colId 與 field 不同之欄不貼上**(`opt.keys` 重複時 ag-grid 以 `<key>_1` 為第二欄之 colId,其讀取之 field 仍為 `<key>`;寫入以 colId 為資料鍵,會新增 `<key>_1` 屬性或覆蓋他欄):`kpColumn` 只收 `colDef.field === colId` 者,其餘 `continue`(欄位索引照常遞增).同修前之實際行為(修前以 field 建表,colId 查不到而略過);首版修正曾誤改為依該欄判斷並寫入 `<key>_1`(外審 terra 指出,PT17).
- **單一擁有者**:F 模組層 `isCellEditable`(234)(pasteText 內另有 `onEditableError` 負責通報、`kpColumn` 負責 colId 與 field 一致之篩選,皆屬 pasteText 區域變數,不另作判斷).
- **盤點**:
  - 寫入站點:`git grep -nE "applyTransaction\(|setDataValue\(|\.setData\(|setRowData\(|setGridOption\('rowData'|set\(vo, .opt\.rows.|\.data\[[^]]+\] *=|rows\[[^]]+\]\[[^]]+\] *=" -- src/components/WAggridVue.vue`(5 筆:1081 triggerRowDragChange、1837 pasteText 寫入、1842 pasteText applyTransaction、1846 pasteText set、3206 uploadData;2026-10-28 agv-run03 工作樹;出現表外之命中,或 `setDataValue`、`setData(`、`rows[..][..] =` 命中,須先補列站點並給狀態)
  - 判斷站點:`git grep -nE "isCellEditable\(|o\.editable|kpEditable\b" -- src/components/WAggridVue.vue`(命中 5 行:註解 231、定義 234、定義內 `column.isCellEditable` 236、pasteText 呼叫 1813、`o.editable` 1983;`kpEditable\b` 須為 0,即不得再有自存之 editable 表)
- **站點全集**(2026-10-28 盤點,F 行號依工作樹):

| 行 | 位置 | 是否寫入儲存格值 | 是否遵守 editable | 狀態 |
|---|---|---|---|---|
| 1983 | keys2columns 之 `o.editable = vo.kpCellEditable[key]` | 否(宣告來源) | — | 來源(ag-grid 原生入口與 isCellEditable 皆讀此) |
| 1261 | agCellChange(`cellValueChanged` 回呼) | 否(ag-grid 編輯器已寫入後之通知) | ag-grid 以 `column.isCellEditable` 擋在編輯器入口(PT14) | 範圍外(通知,非寫入) |
| 1587→1614 | agCellKeyDown(Ctrl+V)→ pasteText;宿主亦可直接呼叫 pasteText | 是 | 已套(2026-10-28):逐儲存格 `isCellEditable` | **已套**(e2e-pasteEditable PT5–PT18 與 e2e-pasteText PT1–PT4 全走真滑鼠單擊起點格 + 真鍵盤 Ctrl+V;宿主按鈕呼叫 pasteText 之路徑由 api-pasteText PA1–PA4 驗) |
| 1837 | pasteText 之 `each(writes ...)` 寫入 | 是(`node.data[col] = value`) | 同上,僅寫入已通過判斷者 | 已套 |
| 1081 | triggerRowDragChange `set(vo, 'opt.rows', rowsFull)` | 否(只改列序,值不變;寫回保留各列全部欄位,見 R23) | — | 範圍外(列序非儲存格值;ag-grid 之 rowDrag 亦不受 editable 約束) |
| 3206 | uploadData `set(vo, 'opt.rows', rows)` | 是(整表載入:replace 取代、append 附加) | 否 | 刻意不套(主控 2026-10-28 裁示維持):整表載入屬程式化資料替換,非使用者編輯路徑,語意同呼叫端設定 `opt.rows`(ag-grid 之 `rowData` 載入亦不受 editable 約束);`kpCellEditable` 只管使用者互動編輯.JSDoc(`uploadData` 說明)已載此語意 |
| — | setRowsPinnTop / setRowsPinnBottom(`genRowsPinn*` 回傳之置頂置底列) | 否(衍生列,不回寫 `opt.rows`) | — | 範圍外 |
| — | ag-grid Enterprise 之剪貼簿貼上、填滿把手、範圍選取、Delete 清除 | — | — | 範圍外:僅裝 ag-grid-community,未載入 enterprise 模組(`_enableRangeSelection` 等為底線佔位 prop,未啟用);元件亦未啟用 `undoRedoCellEditing` |
| — | 呼叫端經 `getApi()` 呼叫 `setDataValue`、`applyTransaction` 等 | 是 | 否(ag-grid api 層本身不檢查 editable) | 範圍外:呼叫端責任 |

- **測試**:`test/e2e-pasteEditable.test.mjs`(宿主頁 `test/pages/pasteEditable.html`,頁內無貼上按鈕)PT5–PT18 共 14 格;布林值由 `test/e2e-pasteText.test.mjs` 之 PT1、PT4 驗.
  - **act 全走使用者操作(agv-run02 改寫,2026-10-28)**:剪貼簿寫入(setup;headless 瀏覽器之剪貼簿與作業系統隔離)→ 真滑鼠單擊起點格(以「該格取得焦點且 `document.activeElement` 在該格內」為正向訊號)→ 多數格按 Escape 離開編輯器(`singleClickEdit` 使可編輯格單擊即開編輯器;PT15 不離開)→ 真鍵盤 `Control+V`.PT7 以真滑鼠點 d 表頭兩次排成降冪(升冪生效後才點第二次)、PT8 以 `typeIntoFloatingFilter`(Pattern A)於 d 過濾列輸入 `y`,皆不再用 grid API(首版之 setup 例外已取消).貼上完成之訊號為宿主 `opt.rows` 達預期終態(`waitUntilExist`,上限 8 秒;預期含被貼入之格,唯讀格被誤寫時永不相等,逾時以 `deepStrictEqual` 呈現差異),再等表格靜止後重驗一次,全檔無固定等待.
  - 修(修前 HEAD 紅,11 格):PT5(函數逐列唯讀)、PT7(排序後)、PT8(表頭過濾後)、PT9(函數拋錯:整批不失敗、console 一次)、PT10(參數內容、每格恰呼叫 1 次、判斷時 data 為貼上前之值)、PT11(起點格唯讀、索引續增)、PT12(非布林真值同 ag-grid)、PT13(編輯器未開之 Ctrl+V,判斷於寫入前)、PT15(單擊後編輯器開啟中直接 Ctrl+V)、PT16(filterall)、PT18(拋出無法轉字串之值)
  - 保留(修前後皆綠,3 格):PT6(函數恆回 true 仍全寫入)、PT14(真滑鼠單擊,ag-grid 自身編輯入口對 ro 列不開編輯器、非 ro 列開,為「貼上判斷與原生入口一致」之對照,不執行貼上)、PT17(keys 重複之第二欄略過;首版修正曾使之紅,守護此回歸)
  - **變異**(2026-10-28,重建 dist 跑全檔,還原並重建,src 與 dist 皆與變異前逐位元相同):六處同時變異——①寫入改回 `rows[node.id]`、②逐儲存格立即寫入(取消寫入前判斷)、③拿掉 onError 去重、④kpColumn 不篩 colId===field、⑤通報訊息建構不防轉字串失敗、⑥`isCellEditable` 內通報不防再拋——恰紅 6 格:PT16(①)、PT10 與 PT13(②;判斷時 data 已被改寫)、PT9(③;console 2 次)、PT17(④;`a_1` 被寫入)、PT18(⑤⑥);其餘 8 格綠.
  - **穩定性**:同一檔連跑 5 次,每次 14 passing(共 70 格次 0 失敗);全套 `--parallel` 下亦綠.
  - **契約符合**(agv-run02 逐項比對 role-coder-for-test-e2e):無標準圖(本套件未產製,待裁示,見 7.4/9);選擇器沿用共用層 `columnTexts` 同形之 ag-grid 屬性 `col-id`/`row-index`(結構 selector,既有慣例,未新增降級型態);未使用 `test/_tmp`、`./tmp`;無 server、無 port(file://);每格新瀏覽器.
- **來源**:2026-10-28 Gitea issue #13(建議檔 `建議w-aggrid-vue修正.md`);站點盤點與 filterall 寫入落點為本輪新增(filterall 時 `rows[node.id]` 寫錯列,以 `tmp` 探測實測確認:filterall 'xx' 顯示 r1、r2,貼 `P1\nP2` 卻寫入 r0、r1).

### R23 元件寫回 opt.rows 時保留列之全部欄位(列拖曳、貼上);只有整表載入(uploadData)依 opt.keys 提取

- **成因(2026-10-28 agv-run03;agv-run02 報告遺留,實測於第 6 節原 #18)**:列拖曳排序(kpRowDrag)後 `triggerRowDragChange` 以 `set(vo, 'opt.rows', rows)` 寫回,`rows` 為 `getNowData()` 之結果(`pickRowsByKeys` 依 `opt.keys` 提取),故不在 keys 內之欄位(如供 `kpCellEditable` 函數判斷唯讀之旗標 `ro`)寫回後消失,其後 editable 判斷改變——被拖曳過之表格,唯讀列變成可編輯(資料遺失).
- **判定:缺陷,非設計**.證據:①JSDoc(`opt.rows`、`opt.kpRowDrag`)與 README 皆未宣告只留 keys,`opt.rows` 之定義為「各列為物件,內含各欄位 keys 之值」(未禁止多餘欄位);②ag-grid 原生列拖曳(`rowDragManaged`)只重排節點,資料物件不重建,應用端之列物件完整保留;③元件另一寫回 opt.rows 之路徑(pasteText)保留全欄(R22:寫入落在 `node.data`,`set(vo, 'opt.rows', vo.rows)`);④該提取為重用 `getNowData`(供回呼之 `rows` 引數)之副作用,註解(原 F:1069)之意圖只是「讓外面數據同步新列序」;⑤回呼 `rowDragEnd/Leave/Change` 之 `row` 引數為 `node.data`(完整列),`rows` 引數卻只含 keys,同一回呼內不一致.
- **規則**:
  1. 元件寫回 `opt.rows` 之路徑,除整表載入(uploadData:取代或附加,「寫入時只保留 opt.keys 之欄」已載於 JSDoc)外,一律寫回原列物件(`node.data`),不得依 `opt.keys` 提取、不得複製成新物件.
  2. 列拖曳:`getNodeRows(api)`(F 模組層,`forEachNode` 之 `node.data`,順序同 `getNowData`)取得 `rowsFull`,於 `agRowDragEnd`/`agRowDragLeave` **呼叫端回呼之前**取得(回呼可能已銷毀表格),傳給 `triggerRowDragChange` 之第 4 參數(2026-12-15 ag157b 起為 `(indFrom, indTo, row, rowsFull)`,原第 4 參數 `rows` 已不傳,寫回後之 `rows` 於內部重取,見規則 8);寫回之值為 `mergeRowDragRows(cur, rowsFull)`(以寫回當下之 `opt.rows` 為基準,只重排兩邊共有之列,見規則 8),**不再**是 `rowsFull` 本身.
  3. 回呼(`rowDragEnd`、`rowDragLeave`、`rowDragChange`)之 `rows` 引數維持 `getNowData()`(依 keys 提取之副本),`row` 為被拖曳之整列;行為不變,JSDoc(`opt.kpRowDrag`)已載.
  4. `indFrom === indTo`(原位放開)不寫回、不觸發 `rowDragChange`(既有行為,RD7 守護).
  5. **filterall 生效時關閉列拖曳**(原第 6 節 #21,2026-12-15 ag157 解除):`filterall !== ''`(computed `hasFilterall`,與 `filterRows` 過濾數據同一條件之單一判斷)時,template 以 `:suppressRowDrag="hasFilterall"` 綁給 ag-grid,拖曳把手隱藏、不可拖曳,清空後恢復.成因:`filterall` 生效時給 ag-grid 之 `rowData` 為過濾後之子集,`getNodeRows`(`forEachNode`)只含該子集,寫回會使 `opt.rows` 遺失被隱藏之列.綁定於執行期即時生效(ag-grid-community 31.3.4 `main.esm.mjs:16742` 之 `addManagedPropertyListener("suppressRowDrag")` → `workOutVisibility` `16748-16756`,`neverDisplayed = shouldPreventRowMove && !hasExternalDropZones || suppressRowDrag`);表頭過濾、排序、群組生效時 ag-grid 自行隱藏把手(`shouldPreventRowMove`,`18430-18444`,實測 RF4),元件不另處理.
  6. **寫回守門**:拖曳開始後、放開前 `filterall` 才變為非空者,ag-grid 之 `doManagedDrag` 只檢查 `shouldPreventRowMove`(`18497-18503`),不檢查 `suppressRowDrag`,故拖曳不被中止;`triggerRowDragChange` 開頭以 `hasFilterall` 守門,生效中不寫 `opt.rows`、不觸發 `rowDragChange`;`rowDragEnd`、`rowDragLeave` 照常於其前觸發(End 與 Leave 兩路徑皆守,RF2、RF3).**界線為終止回呼觸發當下之 `filterall`,不是滑鼠放開之時點**:Leave 於游標移出表格之當下即觸發並寫回,其後(仍按住滑鼠)才使 `filterall` 非空者不追溯——列序已寫回、`rowDragChange` 已觸發 1 次,放開時無任何回呼(RF7 釘住;外審 #5 指出原文字以「放開前」為界與實作不符,已改文字,行為不改;`triggerRowDragChange` 之原始碼註解與 `kpRowDrag` JSDoc 之「放開前」已於 2026-12-15 ag157b 一併改為「終止回呼觸發當下」).
  7. **寫回後同步 `vo.rows`**(原第 6 節 #22,2026-12-15 ag157 解除):`triggerRowDragChange` 於 `set(vo, 'opt.rows', rs)` 之後、`rowDragChange` 之前以 `vo.rows = rs`(`rs` 為規則 8 之寫回結果;ag157 時為 `rowsFull`)使內部 rows 與 `opt.rows` 為同一新陣列;`changeOpt` 其後之 `vo.rows = vo.opt.rows` 為同參照不再通知,故不多觸發 `rowsChange` 或 ag-grid 載入數據(RS1、RS2 斷言各恰 1 次,修前即 1 次).修前 `vo.rows` 待 Vue 下一次更新才跟上,回呼內同步之 `pasteText` 取舊 `vo.rows` 並以之 `set(vo, 'opt.rows', rows)`,把拖曳後之列序覆寫回舊序,`downloadData`(讀 `vo.rows`)得舊列序.
  8. **寫回以終止回呼之後之 `opt.rows` 為基準,只重排兩邊共有之列**(原已知限制①②③,2026-12-15 ag157b 主控裁示解除):
     - 定義:`cur` = 於終止回呼(`rowDragEnd`/`rowDragLeave`)**之後**讀取之 `opt.rows`;`full` = ag-grid 節點列序(`rowsFull`,回呼之前取得);共有列 = 兩邊皆有之同一列物件(以參照比,非欄位值).
     - 結果 = `cur` 之複本,共有列所占之各位置依 `full` 之次序重新填入(`src/components/mergeRowDragRows.mjs` 之 `mergeRowDragRows`,線性時間與空間;重複之同一列物件依出現次數計〔multiset〕,不多列不少列);使用端於拖曳期間或回呼內新增之列(非共有列)留在原位置;已自 `cur` 移除之列不復原;兩邊完全相同(拖曳期間使用端未動數據)時結果逐位等於 `full`,即修前行為.
     - 被拖曳之列已不在 `cur`(使用端刪除該列,或整批換成新物件)時**不寫回、不觸發 `rowDragChange`、不輸出 console**;`rowDragEnd`、`rowDragLeave` 照常觸發.
     - `rowDragChange` 之 `rows` = 寫回後列序依**當下** `opt.keys`(有效時;否則取終止回呼觸發前之 `vo.keys` 複本 `keysBefore`〔`slice()`,因 `changeOpt` 令 `vo.keys` 與 `opt.keys` 為同一陣列,宿主於回呼內就地清空或改 `opt.keys` 會連帶改到 `vo.keys`,若回頭取 `vo.keys` 即得被改後之值;外審 #2,RW13 釘住〕)之投影(同 `getNowData`:各列 `cloneDeep` 後 `pickRowsByKeys`);`indTo` = 被拖曳之列於寫回後陣列之位置(寫回後 `rs[indTo]` 即該列者沿用 ag-grid 之顯示位置,故拖曳期間使用端未動數據時四個引數同修前,既有 RD、RS、PN10 斷言不變;否則取 `rs.indexOf(row)`,例如列數位移或拖曳中 ag-grid 已重新載入而 `indTo` 過時);`indFrom` 仍為 ag-grid 之 Enter 位置.終止回呼(`rowDragEnd`/`rowDragLeave`)收到之 `rows` 維持回呼前之投影(行為不變).
     - End 與 Leave 共用 `triggerRowDragChange`(單一實作);`hasFilterall` 守門(規則 6)與 `indFrom !== indTo` 閘門(規則 4)不變.
     - **已知邊界**:①宿主於回呼內整個換 `opt` 物件(非其 `rows`)時,`vo.opt` 須待下一次 Vue 更新才換,寫回仍作用於舊 `opt` 物件,無從偵測;②同一列物件於 `opt.rows` 內出現多次時,`indTo` 取第一次出現之位置(`rs[indTo] === row` 成立者沿用 `indTo`);③就地 `push`/`splice` 使主表與 `opt.rows` 不一致為既有限制(R29 規則 6),寫回結果依 `opt.rows`(含就地改動),不改此限制;④原已知限制②(拖曳途中 `filterall` 先非空再清空並立即終止,`rowsFull` 理論上取自子集)之**資料遺失面**因 `cur` 基準而解除——`full` 為子集時只重排共有列、其餘列留原位,不遺失任何列(UM11);其時序(`hasFilterall` 已為 false)仍為真滑鼠不可達而不實測;⑤`mergeRowDragRows` 以 `Map`(SameValueZero)比對,元素為物件時即參照比較;若元素為原始值,`+0` 與 `-0` 視為同一(列之合法型別為物件,UM10 只釘住非物件元素不拋錯、不亂序,不處理此細節;外審 #5,不改);⑥`indTo` 取被拖曳之列於**寫回後陣列**之位置,而非 ag-grid 節點之位置:宿主於回呼內改動列(如移動、插入),又於同一回呼內同步以位置參數呼叫 ag-grid(如 `ensureIndexVisible`、`getDisplayedRowAtIndex`)時,位置以寫回後陣列為準,與 ag-grid 尚未重新載入之節點位置不同(外審 #6;依 2026-12-15 ag157b 主控裁示之 `indTo` 定義暫維持,已列入該輪報告之需裁示);⑦RW1(拖曳中換成「原列 + 新增」之新陣列)之精確期望建立在 ag-grid-community 31.3.4 對已銷毀之拖曳節點回報過時 `rowIndex`(End 為 2、Leave 為 5)之行為上,升級 ag-grid 後須重驗該案之數字.
     - **測試**:`test/unit-rowDragMerge.test.mjs` UM1–UM11 共 11 案(純函式:兩邊相同、僅新增、僅移除、增刪並存、無共有、重複、空與無效輸入、非物件元素、隨機資料對拍參考解〔種子固定,含重複與增刪〕、10 萬列〔UM9:被移動之 100 列須取自未被移除之中段,使共有列次序確實異於 `cur`,並以「前提」斷言守住——外審 #7:原案之移動列取自被移除之前段,共有列次序恰同 `cur`,函數回傳 `cur.slice()` 亦通過〕、`full` 為子集);`test/e2e-rowDragData.test.mjs`(宿主頁 `test/pages/rowDragData.html`,拖曳為真滑鼠,途中之資料變更由宿主 vm 方法執行、終止回呼內之變更由 `window.__act` 於回呼內執行)13 情形 × End/Leave = 26 案:RW1 拖曳中換成「原列物件 + 新增一列」之新陣列(ag-grid 重新載入;逐位斷言 `opt.rows` 為宿主新陣列之列序〔原列 R0~R4 後接新增列 N〕、畫面、`rowDragChange` 恰 1 次且 `indFrom`=0、`indTo`=R0 於寫回後陣列之位置、`rows` 為該列序之投影、`rowsChange` 與 ag-grid 載入各 2 次,並以前提斷言「終止事件之 `ind` 異於 0」守住 ag-grid 31.3.4 回報過時 `rowIndex` 之行為,見已知邊界⑦;外審 #1 指出原版只斷言不變式,太弱)、RW2 拖曳中就地 push、RW3 拖曳中就地移除非被拖曳列、RW4 拖曳中就地移除被拖曳列(不寫回)、RW5 回呼內換成「原列 + 新增」之新陣列、RW6 回呼內就地 push、RW7 回呼內換成不含某列之新陣列、RW8 回呼內換成不含被拖曳列之新陣列(不寫回)、RW9 回呼內整批換成全新物件(不寫回)、RW10 回呼內自行寫入已排好之陣列(含新增列)、RW11 回呼內改 `opt.keys`、RW12 回呼內改 `opt.keys` 為含巢狀物件欄 `o`,且 `rowDragChange` 內修改其 `rows` 之巢狀值(`rows` 須為深複本,`opt.rows` 內各原列物件不受影響)、RW13 回呼內就地清空 `opt.keys`(`opt.keys.splice(0)`,使 `opt.keys` 無效且與 `vo.keys` 為同一陣列:`rowDragChange` 之 `rows` 沿用回呼前採用之 keys;外審 #2);RW8、RW9(不寫回之案)另斷言 `opt.rows` 仍為宿主所給之那一個陣列(`window.__hostArr`,不得被複製後寫回;外審 #3),RW4、RW8、RW9 斷言 `ctx.logs` 為空(規則 8:不輸出 console;`assertNoErrors` 只擋 error,外審 #3);每案斷言 `opt.rows` 之物件身分與次序、列數、`rowDragChange` 次數與引數、畫面 a 欄、`rowsChange` 與 ag-grid 載入數據次數、無 console error.
- **規則 8 與 `agReady` 保護之修前紅與變異**(2026-12-15 ag157b):
  - **修前紅**(以本輪開始前之 dist 副本跑新測試):e2e-rowDragData **首版 24 案(RW1–RW12)全紅**〔外審後新增之 RW13 另於修正外審 #2 之前之 dist 跑,2 案皆紅〕——RW1_end 之 `indTo` 為過時之 ag-grid 顯示位置、RW1_leave 見被拖曳列重複(R0 出現 2 次、共 7 列)、RW2–RW10 之 `opt.rows` 物件身分與次序不符(寫回蓋掉宿主之變更、丟新增列或復原已刪列)、RW11、RW12 之 `rowDragChange` 之 `rows` 為回呼前之投影(未依當下 `opt.keys`);e2e-pinnedRows PN22、PN23 紅(表格維持透明、`isReady` 為 false)、PN24 綠(保留案,見變異 P22/P23).
  - **純函式變異**(`mergeRowDragRows.mjs`,主控之 mutcheck 工具,UM1–UM11):首輪 75 個變異擊殺 64、存活 11(5 個為「兩邊相同時提早回傳」之等價捷徑變異,改寫碼移除該捷徑使其不再產生;6 個為索引邊界變異,僅 `undefined` 元素可觀察,補 UM10〔非物件元素〕、UM11〔`full` 為 `cur` 之子集〕);改寫後重跑 **57/57 擊殺**.
  - **接線變異**(對 dist 之壓縮執行碼逐點字串取代,每處須恰命中 1 次,跑對應測試後還原並核對雜湊;注意 dist 內另有一份 `.vue` 原文於樣式 sourcemap 之 `sourcesContent`,取代該份無效——首版執行器因此對必殺之對照變異亦存活,已改以壓縮碼為錨點並加 `--check` 預先核對命中次數):**終版 22 點(M1–M20、P22、P23;e2e-rowDragData 26 案版),21 擊殺、1 等價(M15)**.歷程:首輪(外審前,17 點 M1–M15、P22、P23,e2e-rowDragData 22 案版)15 擊殺、2 存活,M11 補 RW12 後擊殺、M15 判為等價;外審 #1–#4 後新增 M16–M20,且 #2 之 src 改動使重建後 dist 之混淆名稱全變,**整批重寫錨點重跑**;**M17、M18 於該批次無效**——`--grep 'RW4|RW8|RW9'` 之 `|` 被 `cmd.exe` 當管線,mocha 以離開碼 255 結束而未產生報告,執行器卻記為「KILLED(1/0)」;改 `RW[489]_` 後單獨重跑得 KILLED(6/6).下表之「失敗數/總數」為終版:

    | 變異 | 說明 | 擊殺之案(失敗數/總數) |
    |---|---|---|
    | M1(對照) | 寫回直接用 `full`,不以 `cur` 為基準 | RW1_leave、RW2、RW3、RW5、RW6、RW7、RW10(13/26) |
    | M2 | 不核對被拖曳之列仍在 `cur` | RW4、RW8、RW9(6/26,斷言 `rowDragChange` 次數) |
    | M3 | `cur` 於終止回呼之前讀取 | RW5、RW7、RW8、RW9、RW10(10/26) |
    | M4 | `rowDragChange` 之 `rows` 用回呼前之投影 | RW1_leave、RW2、RW3、RW5、RW6、RW7、RW10、RW11、RW12(17/26) |
    | M5 | `agReady` 移除 `try/finally` 保護 | PN22、PN23(2/3,表格不落定為 `shown`) |
    | M6 | 保護吞掉錯誤(`catch {}`) | PN22、PN23(2/3,console error 恰 1 次:得 0) |
    | M7 | `indTo` 一律用 ag-grid 之 `indTo` | RW1、RW3_leave、RW7_leave、RW10(6/26) |
    | M8 | `rows` 之投影用 `vo.keys` | RW11、RW12、RW13(6/6,該三案 End/Leave) |
    | M9 | 寫回後不同步 `vo.rows` | RS1、RS2、RS3(3/19,跑 e2e-rowDrag 與 e2e-rowDragFilter) |
    | M10 | 移除 filterall 生效中不寫回之守門 | RF2、RF3(2/19) |
    | M11 | `rows` 之投影不 `cloneDeep`(巢狀值與 `opt.rows` 共用) | 首輪 0/22 **存活**(無案含巢狀值於 keys 內且於回呼內修改之);補 RW12 後 RW12_end、RW12_leave(2/2)擊殺 |
    | M12 | `finally` 內缺 `isReady = true` | PN22、PN23、PN24(3/3) |
    | M13 | `finally` 內缺 `opacity = 1` | PN22、PN23(2/3,斷言就緒流程之動作皆已完成) |
    | M14 | `finally` 內缺 `watchFade()` | PN22、PN23(2/3,`state` 不落定) |
    | M15 | `finally` 內缺 `pinnSnap.seen = vo.rows` | 存活 0/3,**判為等價**(冗餘寫入):`changeOpt` 於首次渲染即排入 `$nextTick(syncRowsPinnByOpt)`,該函數無條件先寫 `sn.seen`,其後之 `agReady` 進入 `finally` 時 `seen` 已等於 `vo.rows`;探測 5 個場景(一般初始化、置頂產生函數拋錯、`mounted` 內換 `opt.rows`、`mounted` 內換產生函數、兩者並換)進入 `finally` 時 `seen === vo.rows` 皆為真,終態之置頂/置底與有無該行無關;修改 `vo.rows` 之各處(`changeOpt`、寫回、貼上)除 `changeOpt` 外皆在就緒之後.保留該行以維持修前之動作次序(派工規定無拋錯時順序與次數不變) |
    | M16 | `agReady` 捕捉錯誤後自行 `console.error`(錯誤不交給 Vue;外審 #4) | PN22、PN23(2/3,`Vue.config.errorHandler` 收到原錯誤恰 1 次:得 0) |
    | M17 | 被拖曳之列不在 `cur` 時不通知,但把 `cur` 複製成新陣列寫回(外審 #3) | RW4、RW8、RW9(6/6,`rowsChange` 次數與 `opt.rows` 仍為宿主所給之同一陣列) |
    | M18 | 被拖曳之列不在 `cur` 時輸出 `console.log`(外審 #3) | RW4、RW8、RW9(6/6,`ctx.logs` 為空) |
    | M19 | 兩邊列序逐位相同時不寫回、不觸發 `rowDragChange`(外審 #1,RW1 之鑑別力) | RW1_end(1/26,`rowDragChange` 恰 1 次);Leave 之節點序含被拖曳列兩次,不屬「兩邊相同」故不受此變異影響 |
    | M20 | `opt.keys` 無效時沿用 `vo.keys` 而非回呼前副本(外審 #2 修正前之寫法) | RW13(2/2) |
    | P22 | 置頂已套用之產生函數不記入快照 | PN24(1/1,斷言換產生函數後各重算一次且僅改 filterall 不再算) |
    | P23 | 置底已套用之產生函數不記入快照 | PN24(1/1,同上) |
- **單一擁有者**:F 模組層 `getNodeRows`(274);列拖曳之寫回只在 `triggerRowDragChange`(1314);列序合併之純函式只在 `mergeRowDragRows`(`src/components/mergeRowDragRows.mjs`);filterall 生效之單一判斷為 computed `hasFilterall`.
- **盤點**:
  - 寫回站點:同 R22 之「寫入站點」指令(5 筆:1081 列拖曳〔已套,保留全欄〕、1846 pasteText〔已套,原列〕、3206 uploadData〔刻意依 keys 提取〕)
  - 提取站點:`git grep -nE "pickRowsByKeys\(" -- src/components/WAggridVue.vue`(定義 1 + 回呼與公開方法用 getDisplayData、getNowData、uploadData;**不得**有任何 `set(vo, .opt\.rows., <提取結果>)` 之列拖曳或貼上路徑)
  - 列拖曳取列:`git grep -nE "getNodeRows|rowsFull" -- src/components/WAggridVue.vue`(命中 11 行:定義 2、triggerRowDragChange 3、agRowDragEnd 3、agRowDragLeave 3)
- **站點**:列拖曳之 End 路徑(放開時游標在表格內)與 Leave 路徑(放開前已移出表格,只觸發 rowDragLeave)共用 `triggerRowDragChange`,皆已套.
- **測試**:`test/e2e-rowDrag.test.mjs`(宿主頁 `test/pages/rowDrag.html`)RD1–RD9 共 9 格,act 全為真滑鼠(按住 a 欄把手、分段移動、放開;RD5 另以真滑鼠單擊 b 欄):
  - 修(修前 HEAD 之 dist 紅,6 格):RD1(往下、表格內放開)、RD2(往下、移出表格放開)、RD3(往上、表格內)、RD4(往上、移出表格)——四格皆驗畫面列序、`opt.rows` 依新序且保留 `ro`、`note`、各列為原列物件(身分 `===`)、`getNowData` 只含 keys、回呼次數與引數;RD5(拖曳後 ro 列單擊 b 欄不開編輯器、非 ro 列開,並對照 ag-grid 之 `isCellEditable`);RD9(宿主於 `rowDragEnd` 內銷毀 ag-grid,`opt.rows` 仍依新序、保留全欄與原列物件)
  - 保留(修前後皆綠,3 格):RD6(列只含 keys 時行為不變)、RD7(原位放開不觸發 rowDragChange、`rowDragEnd` 之 indFrom=indTo=0、`opt.rows` 不變)、RD8(同一次拖曳拖到別列後拖回原位再放開,同原位放開)
  - **修前紅**(2026-10-28):以 HEAD 之 dist 跑 RD1–RD5(首版 7 格:5 紅 2 綠);擴充為 9 格後以變異 D1(寫回改回提取後之 `rows`,等同修前)重驗:RD1–RD5、RD9 紅,RD6–RD8 綠.
  - **穩定性**:擴充為 9 格後,本檔連跑 6 次(單檔 3 次、與他檔同跑 1 次、全套 `--parallel` 1 次、首次)皆 9 passing,0 失敗;擴充前 7 格版與 e2e-pasteText、api-pasteText 合跑 5 次皆 15 passing.
  - **變異**(重建 dist 跑本檔,還原後與變異前逐位元相同):D1 全部寫回改用提取後 `rows`;D2 僅 End 路徑用 `rows`;D3 僅 Leave 路徑用 `rows`;D4 回呼之後才取 `rowsFull`;D5 `getNodeRows` 改複製列(`cloneDeep`);D6 原位放開也寫回(取消 `indFrom !== indTo`).各變異被偵測之格見該輪報告.
  - 方向(下/上)× 終止路徑(End/Leave)四格全列;RD2、RD4 斷言 leave 回呼恰 1 次、end 回呼 0 次(確走 Leave 路徑),RD1、RD3 反之
  - **filterall 與同步測試**(2026-12-15 ag157):`test/e2e-rowDragFilter.test.mjs`(宿主頁 `test/pages/rowDragFilter.html`,共用拖曳 act `test/tools/dragLib.mjs`)10 格(RF1–RF7、RS1–RS3),拖曳與表頭過濾輸入全為真滑鼠鍵盤;拖曳途中改 filterall 或表頭過濾由宿主 vm 方法執行(真滑鼠按住中無法另行輸入):
    - 修前 HEAD 之 dist 紅 6 格:RF1(filterall 非空時把手全隱藏、真滑鼠按住原把手處拖曳不觸發任何回呼且 `opt.rows` 不變、清空後把手恢復可拖曳;修前 3 個可見把手)、RF2、RF3(拖曳途中 filterall 變非空後於表格內放開、移出表格放開:`rowDragEnd`/`rowDragLeave` 仍 1 次、`rowDragChange` 0 次、`opt.rows` 5 列為原列物件;修前 `rowDragChange` 仍觸發)、RS1、RS2(End、Leave 路徑:回呼內同步讀 `vo.rows`、`opt.rows`、`getNowData`、`downloadData` 皆為新列序且 `vo.rows === opt.rows`;修前 `vo.rows` 為舊列序)、RS3(回呼內同步 `pasteText`:`opt.rows` 與畫面維持新列序、貼上值落在畫面第 0 列;修前 `opt.rows` 被覆寫回舊序).
    - 修前後皆綠 4 格(釘住既有行為,原註記「表頭過濾時未實測」已實測):RF4(表頭過濾以真鍵盤輸入後把手隱藏、清除後恢復且可拖曳)、RF5、RF6(拖曳途中 `setHeadFilter` 後放開:`opt.rows` 仍 5 列且為原列物件之排列〔物件身分,各原列恰 1 次〕,`forEachNode` 含被過濾掉之節點;列序由 ag-grid 之節點順序決定,不斷言——外審 #8 指出原版排序後才比欄值、未驗物件身分,已補身分斷言,列序仍無法判定)、RF7(Leave 寫回後才使 filterall 非空:不追溯,見規則 6);RS1、RS2 之 `rowsChange` 與 `rowDataUpdated` 各恰 1 次於修前即成立.
    - **變異**(2026-12-15 ag157;對 dist 副本字串取代,跑 e2e-rowDragFilter 與 e2e-rowDrag,每項還原並核對雜湊;本輪編號 D1_noSuppress 起,與上列 2026-10-28 之 D1–D6 無關):D1 移除 `:suppressRowDrag` → RF1 紅;D2 移除寫回守門 → RF2、RF3 紅;D3 只移除 End 守門 → RF2 紅;D4 只移除 Leave 守門 → RF3 紅;D5 移除 `vo.rows` 同步 → RS1–RS3 紅;D6 `vo.rows` 指派為副本 → RS1、RS2 紅;D7 `vo.rows` 同步移到回呼之後 → RS1–RS3 紅;D8 寫回之列改為複製物件(外審 #8 之情境)→ RD1–RD4、RD9、RF5、RF6、RF7、RS1–RS3 紅(11 案);8 項全數擊殺.D1–D7 於 RF7 與 RF5/RF6 之物件身分斷言補入前執行,D8 於其後.
    - **原已知限制①②③**(2026-12-15 ag157 外審〔#1、#6、#9、#10〕列為修前即有之行為,本輪原不改)**已於 2026-12-15 ag157b 解除,見規則 8**:①終止回呼內宿主換 `opt.rows`、或拖曳進行中就地 `push`/`splice` 列時,終止寫回曾以回呼前/當下取得之 grid 節點為準而蓋掉宿主新資料、丟掉新增列、復原已刪列(實測修前 e2e-rowDragData 24 案全紅,RW1_leave 另見被拖曳列重複,見上「修前紅與變異」)→ 改以寫回當下之 `opt.rows` 為基準只重排共有列;②拖曳途中 `filterall` 先非空再清空並立即終止而 `rowsFull` 取自子集:資料遺失面因同一基準解除(UM11),時序面仍為真滑鼠不可達;③終止回呼內改 `opt.keys` 時 `rowDragChange` 之 `rows` 仍為回呼前之提取 → 改為寫回後列序依當下 `opt.keys` 重取(RW11).
- **未涵蓋**:同一次拖曳中移出表格後又移回再放開(Leave 後 End,兩者共用 `iRowDragEnter`,未實測);缺欄之列(修前被提取補成 `''`,修後保持缺欄,見第 8 節);多於 5 列之表;filterall 生效時列拖曳之覆蓋層與 `noRows` 交互(R25 之覆蓋層規則不受影響,未另測).置頂/置底列於列拖曳後之重算已由 R29 涵蓋.
  - **有排序時**:ag-grid 於排序生效時隱藏拖曳把手(實測 `.ag-row-drag` 帶 `ag-hidden`,探測腳本 `probeEdge.mjs` s1;腳本留存於主控任務資料夾 `dnow/20261028054319/agent-out/agv-run03-evidence/scripts/`,repo 內不留),使用者無法拖曳,故不測;`forEachNode` 之順序與 `getNowData` 同(R04),拖曳可達之情況下(無排序)等於畫面列序.
  - **回呼內銷毀表格**:`rowsFull` 於呼叫端回呼之前取得,RD9 驗(宿主於 `rowDragEnd` 內 `getApi().destroy()` 後,`opt.rows` 仍依新序且保留全欄與原列物件;銷毀後 ag-grid 對已銷毀 api 印 warning 為既有限制 #16);變異 D4(回呼後才取列)令 RD9 紅.
  - **回呼引數可變性**:`rowDragEnd`、`rowDragLeave`、`rowDragChange` 收到之 `rows` 為副本(`getNowData()`),修改它**不再**影響寫回之 `opt.rows`(修前同一陣列物件隨後被寫入 `opt.rows`,宿主若曾在 `rowDragEnd` 內就地改動 `rows` 以改變最終列序,現已無效;屬未載於文件之偶然管道,JSDoc 現明載為副本);`row` 為 `node.data`(原列物件),修改它會改到 `opt.rows` 內之同一物件(修前 `opt.rows` 為提取後之新物件,改 `row` 不影響之).
- **來源**:2026-10-28 agv-run02 報告遺留項(主控排程第 155 項),agv-run03.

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

### R26 根節點 `state` 屬性(showing → shown)表示淡入是否結束;淡入期間根節點尺寸改變者,於淡入結束且尺寸穩定後 `refreshCells({ force: true })` 一次再落定

- **成因(2026-11-01,Gitea issue #31,使用端提出)**:外層容器 `transition:all 0.5s; opacity` 於表格就緒(`agReady`)時由 0 改 1,即建立後 0.5 秒淡入.此期間若根節點(`.CompCssWAggridVue`)所在容器以 CSS 過場移動並改寬(典型:置中彈窗最大化),因變寬而補繪之儲存格,其字形像素每次建立不同(次像素差異,約 180 px),過場結束後不自行收斂;`refreshCells({ force: true })` 或 `redrawRows()` 後即收斂為與「容器不帶過場」相同.使用端 e2e 之像素比對因而不穩,且無訊號可等淡入結束.三條件須同時成立:淡入進行中、容器於此期間移動並改寬、表格於此期間補繪新欄(少任一即穩定).
- **修前實測**(HEAD dist,最小重現〔建議檔附 index.html、run.mjs〕,每組 16 輪,結果以截圖 md5 計種類;證據存任務資料夾 `agg31-evidence`(主控任務資料夾 agent-out 內)〔下稱證據夾,本機 `./tmp` 已於結案清除〕之 `batch-before.tsv`):預設旗標 2 種(9/7)、e2e 確定性旗標 3 種(2/8/6);容器不帶過場 `tr=0` 兩旗標各 1 種;改寬 2 秒後 `refreshCells({ force: true })` 兩旗標各 1 種且雜湊等於 `tr=0`;對照組 `nofade=1`、`delay=1500` 各 1 種.**修後**(證據夾 `batch-after.tsv`〔中間建置〕、`batch-after-final.tsv`〔終版 dist,逐組結果相同〕):預設與 e2e 旗標各 1 種,雜湊分別等於各自之 `tr=0`(預設 `1eea78f9`、e2e `1cce1d6c`);對照組仍各 1 種、雜湊與修前相同.
- **規則**:
  1. 根節點(class `CompCssWAggridVue`)帶 DOM 屬性 `state`,值只有 `showing`(初值:表格未就緒,或已就緒而淡入尚在進行,含淡入結束後等待尺寸穩定並補繪之期間)與 `shown`(淡入已結束);**單向**轉換,落定後不再回到 `showing`.使用端等 `[state="shown"]` 再量測或截圖.值與轉換時點寫在 `WAggridVue.vue` 之 JSDoc(`@vue-data state`)與範例頁 `state`.
  2. **淡入結束以位準判斷**(`watchFade`、`isFadeRunning`):外層 div 自身(子樹過場不計)已無進行中之 CSS 過場(含尚未開始者,以 `getAnimations()` 取得;該 div 為 `transition:all`,淡入期間若 width/height/背景色等亦在過場則一併等其結束).主要訊號為該 div 自身之 `transitionend`/`transitioncancel`(事件自子樹冒泡,限定 `ev.target === el`;事件到達時若仍有進行中之過場則不算結束);後備訊號為表格就緒 0.8 秒後起每 50ms 重查,至多 60 次(再等 3 秒,共約 3.8 秒)後強制結束(祖先 `display:none` 而無過場、事件遺失、高負載下過場延後開始;過場長於此上限者於約 3.8 秒強制落定,FD14).常數與作法比照 w-component-vue 2.5.35 之 `createTransitionState`(事件為主、後備輪詢、上限 3 秒);本套件自寫而不引用:已安裝之 w-component-vue 為 2.5.34 無該函式,且引入跨套件函式與升相依版號超出本輪範圍.
  3. **淡入期間尺寸有改變才補繪**(`checkFadeResize`、`endFade`、`finishFade`):`watchFade` 於淡入開始時記下根節點 `offsetWidth/offsetHeight`;其後 domDetect(`mounted` 內既有之 `vo.de` `resize`)發出之尺寸與之相差 > 1px(寬或高)即記為「改變」(此後每次 resize 皆重新等待穩定,尺寸變回原值亦然);domDetect 首次發出之尺寸等於淡入開始時之尺寸故不誤判.**淡入結束時(`endFade`)再量一次 `offsetWidth/offsetHeight` 與基準比對**(尺寸變化與淡入結束落在同一幀或主執行緒被長任務卡住時,`transitionend` 先於 ResizeObserver 與 domDetect 之 resize 送達,旗標尚未更新;外審 sonnet 讀碼指出,FD12 守護);未改變 → 立即落定為 `shown`,**不補繪**(`refreshCells` 0 次);已改變 → 以獨立之 `dbcFade = debounce(350)` 等尺寸穩定(最後一次尺寸變化後 0.35 秒無再變化;容器過場可能晚於淡入結束才停,每次 resize 重新計時),再 `api.refreshCells({ force: true })` 恰 1 次,補繪後落定為 `shown`.**等待有上限**:尺寸持續變動(如超過 1px 之回授,domDetect 不阻斷)使去抖動永遠等不到穩定時,自淡入結束起至多再等 3 秒(`hd.timerCap`)即強制補繪並落定,免 `state` 永遠停在 `showing`(第二次外審指出;FD17).350ms 大於 `fitColumns` 之 `dbc` 預設 300ms:`opt.autoFitColumn` 為 true 時尺寸改變後之 `sizeColumnsToFit` 先執行,補繪與落定在欄寬重排之後(FD13).`dbcFade` 不與 `dbc` 共用(wsemi `debounce` 只保留最後一個任務,共用會互相取代).
  4. 淡入結束**之後**才發生之尺寸變化不補繪、state 維持 `shown`(第 6 節 #25).
  5. 表格不可用(元件已銷毀,或呼叫端經 getApi 銷毀 ag-grid)時略過補繪,state 仍落定為 `shown`,不拋錯、不呼叫已銷毀之 api(R19);元件銷毀時 `beforeDestroy` 之 `unwatchFade` 移除事件監聽、清除計時器並取消去抖動.`refreshCells` 拋錯時 `console.log('[w-aggrid-vue] finishFade:', err)`(R03)後照常落定.
  6. 不改變:淡入 0.5 秒之外觀與動畫時間、既有 API 與事件;淡入期間尺寸有改變時自訂 cell-render slot 之儲存格會被重建一次(JSDoc 已載).
- **單一擁有者**:F `watchFade`、`isFadeRunning`、`unwatchFade`、`checkFadeResize`、`endFade`、`finishFade`(`agReady` 於 `vo.opacity = 1` 後呼叫 `watchFade`;`mounted` 之 `vo.de` `resize` 呼叫 `checkFadeResize`;`beforeDestroy` 呼叫 `unwatchFade`);樣板 `:state="state"`(根節點)、`ref="fade"`(外層 div).
- **盤點**:`git grep -nE "hdFade|dbcFade|watchFade|state: 'showing'|vo\.state = " -- src/components/WAggridVue.vue`(`vo.state =` 只能出現在 `watchFade`〔無外層 div 時直接 shown〕與 `finishFade`〔落定〕;出現表外之命中須先補列);`git grep -n "refreshCells" -- src/components/WAggridVue.vue`(實作站點只有 `finishFade` 1 處,其餘為註解與 JSDoc);範例 `src/AppState.vue`(R18).
- **站點**(情境 × 行為):

| 情境 | 淡入結束時 | 補繪 | 落定 | 測試 |
|---|---|---|---|---|
| 初值與轉換 | — | — | showing → shown 單向 | FD1 |
| 淡入期間未改尺寸 | transitionend(或後備) | 無(資料區無新建節點) | 立即 shown | FD2、FD6(FD7 為標記法之對照) |
| 淡入期間改寬,容器過場早於淡入結束停 | 淡入結束後等 0.35 秒穩定 | refreshCells({ force: true }) 1 次 | 補繪後 shown | FD4 |
| 淡入期間改寬,容器過場晚於淡入結束才停 | 待容器過場結束且 0.35 秒穩定 | 1 次(晚於容器過場結束) | 補繪後 shown | FD5 |
| 尺寸變化與淡入結束同一幀(主執行緒卡住;含過場事件遺失由後備輪詢判定結束者) | 淡入結束時再量尺寸 | 1 次 | 補繪後 shown | FD12 |
| `opt.autoFitColumn` 為 true | 欄寬重排(0.3 秒)先於補繪 | 1 次 | shown 後欄寬不再變 | FD13 |
| 淡入結束後才改寬 | 已 shown | 無 | 維持 shown | FD8 |
| 外層 div 另有進行中之過場(如背景色) | opacity 結束不算結束,待全部過場結束 | 無(尺寸未變) | 全部過場結束後 shown | FD3 |
| 過場事件遺失 | 0.8 秒後輪詢確認無進行中之過場 | 依尺寸 | shown | FD9 |
| 過場長於後備上限(6 秒) | 約 3.8 秒強制結束 | 依尺寸 | shown(過場仍在進行) | FD14 |
| 淡入中元件銷毀 | — | 無 | state 不再變動、hdFade 已清 | FD10 |
| 淡入中呼叫端經 getApi 銷毀 ag-grid | 淡入結束 | 無(isGridAvailable) | shown | FD11 |
| 像素:淡入期間容器移動並改寬 | — | 1 次 | 全新頁面之畫面 8 輪全相同且等於 `tr=0` | FD15 |
| 對照組:`nofade=1`、淡入結束後才改寬 | — | 依尺寸 | — | FD16 |
| 尺寸持續變動(每 80ms 變化 > 1px,去抖動永遠等不到穩定) | 淡入結束起至多再等 3 秒(`hd.timerCap`)即強制補繪 | 1 次 | 強制補繪後 shown,不永遠停在 showing | FD17 |

- **測試**:`test/e2e-fadeState.test.mjs`(FD1–FD17,宿主頁 `test/pages/fade.html`〔`window.__log` 記錄 state 屬性歷程、外層 div opacity 與進行中之過場數、過場事件、尺寸變化、`api.refreshCells` 之呼叫,以網址參數 `widenAtFade`、`widenAfterShown`、`stallWidenAtFade`、`delay`、`dur`、`tr`、`nofade`、`slowfade`、`autoFit`、`lost`、`bgAtFade`、`killAtFade`、`destroyApiAtFade` 造出各情境〕;FD15、FD16 之像素比對採同機同旗標下之逐 byte md5〔要驗的就是次像素差異是否消失,容差比對會掩蓋〕,不存標準圖);範例 `test/e2e-examples-state.test.mjs`(EXS1、EXS2)、`unit-appExamples` AX6.
- **修前紅**(2026-11-01):以 HEAD dist 位元組覆蓋 dist(`withDist`,跑完以雜湊還原)跑 e2e-fadeState:初版 12 格為 11 紅 1 綠(綠者為「淡入中元件銷毀不補繪不報錯」,修前本來即無補繪,屬保留之格,斷言加強後亦紅)、16 格版 16/16 紅、**終版 17 格 17/17 紅**(證據夾 `mocha-head2.log`);紅者皆因根節點無 `state` 屬性(`waitUntilExist` 逾時,各格前置等待 `[state="shown"]`),故「修前紅」證明的是 `state` 屬性不存在;**像素多種結果(issue #31 之現象)以最小重現 16 輪佐證**(上列:預設 2 種、e2e 3 種),像素格 FD15 對「拿掉補繪」之偵測見變異 M1.
- **變異**(2026-11-01 agg31;證據夾 `mkmut.mjs`、`session.mjs`、`mocha-mut-*.log`:以字串取代 dist 內壓縮後之程式碼,每個取代字串須在 dist 內恰出現 1 次;`session.mjs` 於取得測試鎖後逐一換入 `dist/`、只跑預期偵測之案例、`finally` 還原並以雜湊核對〔14 次還原皆 OK〕):14 個單點變異全被至少 1 格偵測——M1 補繪呼叫失效(FD4、FD5、FD12、FD15)、M2 去抖動失效〔淡入結束即補繪〕(FD5)、M3 一律補繪〔淡入期間未改尺寸者亦補繪〕(FD6)、M4 表格就緒即落定 shown(FD2)、M5 淡入結束不檢查外層 div 是否仍有進行中之過場(FD3)、M6 後備輪詢延至約 22 小時〔等同拿掉〕(FD9)、M7 淡入結束後之 resize 不重新等待穩定(FD5)、M8 淡入期間尺寸變化偵測失效(FD5;FD12 仍綠——淡入結束時再量尺寸補上,屬預期之冗餘防護)、M9 去抖動 350ms 縮為 1ms(FD5、FD13)、M10 銷毀時不 `unwatchFade`(FD10)、M11 補繪不檢查 `isGridAvailable`(FD11)、M12 後備輪詢無次數上限(FD14)、M13 淡入結束時不再量尺寸(FD12)、M14 穩定等待無上限(FD17).**測試鑑別力之補強(讀碼推論,未以變異實跑補強前之版本)**:12 格版之 FD9〔現 FD10〕對「銷毀後計時器」僅斷言 `refreshes` 為 0,而元件銷毀後 `getApi()` 為 null、`isGridAvailable` 為 false 使補繪本來就不執行,故 M10 在該版應存活;FD10〔現 FD11〕以 `refreshes`(destroy 後 ag-grid 以 `defineProperties` 覆寫 api 方法,宿主頁之包裝被蓋掉)亦無鑑別力.第一次外審(sonnet 讀碼)指出後,FD10 改驗銷毀後元件之 `state` 仍為 `showing` 且 `hdFade` 為 null,FD11 改驗 ag-grid 之銷毀後呼叫警告,實跑 M10、M11 皆被偵測.M13、M14 與 FD12(淡入結束同幀)、FD13(autoFit)、FD17(持續變動)為第二次外審後新增.
- **穩定性**:終版(測試碼與 dist 與下列全套相同)e2e-fadeState 17 格單檔 1 次 17 passing(約 1m18s);全套 `npm test --lock` 515 passing、0 failing(5m49s,2026-11-01 02:02,e2e-fadeState 在 `--parallel` 負載下與其他 e2e 檔同跑).另於終版連續單檔重跑 5 次(每次全新 mocha 行程)皆 17 passing,終版合計 7 次執行 0 失敗(0/7;樣本小,僅證明未見偶發失敗).終版 dist 之最小重現批次(16 輪 × 10 組)亦與中間建置之結果逐組相同(證據夾 `batch-after-final.tsv`).
- **來源**:2026-11-01 Gitea issue #31(使用端);主控派工 agg31(建議 1 補繪 + 建議 2 `state`;README 不改);`state` 取名 showing/shown 依派工指定,轉換語彙比照 WDrawer(過渡態與終態).

### R27 隱形捲軸(瀏覽器捲軸寬為 0)時,橫向捲軸改占位排列,不疊在資料列之上

- **成因(2026-11-02,Gitea issue #54,使用端提出)**:ag-grid 31.3.4 以瀏覽器捲軸寬判斷「隱形捲軸」(`getScrollbarWidth()` 為 0,`isInvisibleScrollbar()`;`ag-grid-community.noStyle.js:9683-9716`),隱形時橫向捲軸元件(`.ag-body-horizontal-scroll`)帶 `ag-scrollbar-invisible`、高度 16px(`setScrollVisible`,同檔 47815-47826),樣式為 `position:absolute; bottom:0`(`ag-grid.css:1447-1451`)——疊在資料區底部 16px 之上,且其容器攔截滑鼠事件;只有 Apple 平台(`ag-apple-scrollbar`)平時 `visibility:hidden`.捲軸寬為 0 之環境:浮動捲軸之瀏覽器(macOS 預設)、Playwright 等無頭瀏覽器(`--hide-scrollbars`,本套件與各專案之 e2e 皆在此環境).**後果**:有橫向捲動之表格捲到最下時,最後一列之下半(約 16px)點不到;w-table-vue 之「新增數據列」會 `ensureIndexVisible(最後一列, 'bottom')`,新列儲存格內按鈕必落在此區.
- **規則**:
  1. 樣式區(`<style>`,F 末段)加 `.CompCssWAggridVue .ag-body-horizontal-scroll.ag-scrollbar-invisible { position: relative; bottom: auto !important; }`:隱形之橫向捲軸改回一般流排列,資料區讓出其高度(`.ag-body` 為 `flex: 1 1 auto`,隨之縮短 16px);選擇器以 `.CompCssWAggridVue` 為前綴,只作用於本套件之表格;**不限平台**(不加 `:not(.ag-apple-scrollbar)`,主控裁定;Apple 平台平時隱藏者變成固定留白 16px,同實體捲軸之版面).高度、顯示與否仍由 ag-grid 決定:有橫向捲動時 16px,無橫向捲動時 `ag-hidden`(`display:none`)不占位.
  2. **`bottom: auto !important` 之 `!important` 不可省**(issue 草案為 `bottom: auto;`,實測不足):ag-grid 於隱形捲軸時以**行內 style** 把 `bottom` 設為置底列總高度(`refreshCompBottom`,同檔 47786-47792),把絕對定位之捲軸抬到置底列(`genRowsPinnBottom`)之上;改為 `position: relative` 後此行內值變成向上位移,捲軸反而上移而蓋住置底列(實測:有置底列時,無 `!important` 之捲軸 265~281 蓋在置底列按鈕 268~291 之上,點中央被攔截;加 `!important` 後捲軸 293~309 排在置底列區 265~293 之下,按鈕可點).
  3. **直向隱形捲軸不比照**(第 6 節 #26):直向改占位使資料區窄 16px,而橫向捲軸(全寬)之捲動範圍不變,橫向最大可捲量比資料區短 16px,捲到最右時最後一欄右緣被裁切;ag-grid 對實體捲軸以橫向捲軸之右側間隔(spacer)加上直向捲軸寬度補償,隱形時該寬度為 0 故不補償.
  4. 不改:橫向捲軸之捲動與資料區、表頭之同步(實測 `scrollLeft` 逐項相同)、固定欄、置頂/置底列、無橫向捲動時之版面(`ag-hidden` 不占位).
- **單一擁有者**:F 樣式區末段該規則(含說明註解);元件程式不動.
- **盤點**:`git grep -n "ag-scrollbar-invisible" -- src/components/WAggridVue.vue`(2 行:說明註解、選擇器;出現表外命中須先補列);`git grep -n "ag-body-vertical-scroll" -- src/components/WAggridVue.vue`(0 行;若日後為直向捲軸加規則,須先解決橫向範圍補償並改 IS14、IS15,見 #26);改 ag-grid 版本時重驗 `refreshCompBottom` 之行內 `bottom`(IS13)與 `setScrollVisible` 之 16px(IS1).
- **站點**(情境 × 行為):

| 情境 | 行為 | 測試 |
|---|---|---|
| 前置:捲軸寬 0、帶 `ag-scrollbar-invisible`、有橫向捲動 | 橫向捲軸 16px,資料區下緣即其上緣(占位) | IS1(每格 `open` 另驗前置,否則紅) |
| 呼叫端 `ensureIndexVisible(最後一列, 'bottom')` | 最後一列按鈕中央最上層為按鈕,下緣在橫向捲軸上緣之上,真滑鼠點中央生效且只觸發一次 | IS2 |
| 使用者以滾輪捲到底 | 同上 | IS3 |
| 列少而無垂直捲動(3 列) | 最後一列可點(修前亦綠,保留) | IS4 |
| 列數恰填滿資料區(5 列、高 207px:修前無垂直捲動而最後一列下半在捲軸之下) | 修後資料區讓出 16px 而出現垂直捲動量,捲到底後最後一列可點 | IS5 |
| 橫向滾輪捲動至最右 | 資料區、表頭、橫向捲軸 `scrollLeft` 相同,最大可捲量相等,最右欄表頭與儲存格右緣對齊資料區右緣 | IS6 |
| 設定橫向捲軸之 `scrollLeft`(未走 UI) | 資料區與表頭同步 | IS7 |
| 橫向捲動後再捲到最下 | 橫向位置不變,最後一列下緣在捲軸之上 | IS8 |
| 無橫向捲動 | 橫向捲軸不顯示不占位,資料區下緣=表格底;最後一列可點 | IS9 |
| 容器寬度改變使橫向捲動出現/消失 | 捲軸隨之顯示/隱藏,無捲動時不占位 | IS10 |
| 固定欄(k 欄釘選左) | 固定欄與中間欄區並排、表頭與資料欄左緣對齊、捲動同步;呼叫端捲到最後一列可點 | IS11、IS12 |
| 置底列(`genRowsPinnBottom`) | 置底列按鈕可點,橫向捲軸排在置底列區之下 | IS13 |
| 直向隱形捲軸(不改) | 仍 `position:absolute` 疊在資料區右緣 16px;最右欄按鈕中央可點、右緣 2px 處被直向捲軸攔截 | IS14 |
| 直向若也改占位(對照,不採用之依據) | 橫向捲軸最大可捲量比資料區少 16px,捲到最右時最後一欄右緣超出資料區 16px 被裁切 | IS15 |

- **測試**:`test/e2e-invisibleScrollbar.test.mjs`(IS1–IS15,宿主頁 `test/pages/invisibleScrollbar.html`,查詢字串 `rows`、`w`、`h`〔元件 `height` 屬性,非 style〕、`n`、`rw`、`pin`、`pinb`;欄 k、act〔按鈕〕、c0–c{n-1}、actR〔最右欄,填滿儲存格寬之按鈕〕).act 為 L2 真滑鼠(`mouse.click`、`mouse.wheel`);`ensureIndexVisible`(IS2、IS11 之呼叫端捲動)與設定橫向捲軸之 `scrollLeft`(IS7,隱形捲軸無可拖曳之捲軸桿)為未走 UI 之 setup(已於案內標明);IS10 之 `window.__vm.w` 為宿主改容器寬度(setup).點擊生效以 `clicked` 記錄判定(須恰為該按鈕一筆).
- **修前紅**(2026-11-02 ag284,HEAD dist,即未含修正之 dist;log `tmp/quiet-run/20261102-215312-ag284-red.log`):15 格 **7 紅 8 綠**.紅:IS1(資料區下緣 309 ≠ 橫向捲軸上緣 293)、IS2、IS3(按鈕 283~306、橫向捲軸 293~309,中央最上層為 `div.ag-body-horizontal-scroll-container`)、IS5(按鈕 190~213、橫向捲軸 200~216,同)、IS8(最後一列下緣 309 > 捲軸上緣 293)、IS12(固定欄,同 IS2)、IS13(橫向捲軸上緣 265 不在置底列區下緣 309 之下);綠(保留與記錄):IS4、IS6、IS7、IS9、IS10、IS11、IS14、IS15.
- **變異**(2026-11-02 ag284;`mutate.mjs`〔證據夾 `ag284-evidence/scripts/`;本機 `./tmp` 已清〕於取得測試鎖後,對修正後之 dist 以字串取代暫時換入 `dist/`、跑整檔、`finally` 還原並以雜湊核對〔還原後 sha256 與修正後相同〕):6 個變異皆被偵測——M1 移除修正規則(等同修前)→ IS1、IS2、IS3、IS5、IS8、IS12、IS13 紅(與 HEAD dist 之修前紅相同);M2 `bottom: auto !important` 去掉 `!important`(issue 草案之形)→ 只有 IS13 紅(置底列按鈕中央最上層為 `div.ag-body-horizontal-scroll-container`);M3 `position` 改回 `absolute` → 13 格紅(只剩 IS1、IS7 綠);M4 直向隱形捲軸也改占位 → IS6、IS11、IS14 紅(三格皆在「捲到最右」之等待逾時:滾輪捲動後資料區 `scrollLeft` 停在 722〔橫向捲軸之最大可捲量〕,到不了資料區之最大可捲量 738,最後一欄右緣被裁切;IS15 之對照即此情形,故 IS15 綠);M5 無橫向捲動時仍占位(`.ag-root` 底部加 16px 內距)→ IS9、IS10 紅;M6 表頭容器左移 8px → IS6、IS11 紅(表頭右緣 817 ≠ 資料區右緣 809、表頭格與資料格左緣差 8).
- **穩定性**:修正後 dist 整檔連跑 6 次(綠燈驗證 1 次 + `mutate.mjs` 連跑 5 次,每次全新 mocha 行程)皆 15 passing、0 failing;其後僅改測試檔之案號標籤與逾時訊息(無斷言變動),終版再單檔連跑 3 次(各 15 passing)並於全套 `npm test --lock` 內跑 1 次(`--parallel` 負載下,15 passing),終版合計 4 次、前版 6 次執行 0 失敗(0/10;樣本小,僅證明未見偶發失敗);全套結果見 state.md.
- **升版影響(對使用端)**:捲軸寬為 0 之環境(無頭瀏覽器、浮動捲軸)下,有橫向捲動之表格資料區高度少 16px(同有實體捲軸時之版面);各專案以無頭瀏覽器產製之 e2e 標準圖,凡拍到有橫向捲軸之表格者底部列位置會改變,須重產;有實體捲軸之瀏覽器(一般 Windows Chrome)不受影響.**本套件無 `test/pics`**(標準圖未產製,7.4),故無標準圖須重產.
- **來源**:2026-11-02 Gitea issue #54(使用端);主控派工 ag284(橫向修正 + 直向同型問題查核;不限平台、不加 `:not(.ag-apple-scrollbar)`;README 不改).

### R29 置頂/置底列於表內全部數據或產生函數改變時,一律由單一函數依當下 vo.rows 重算

- **成因(原第 6 節 #23,2026-12-15 ag157 解除)**:修前置頂/置底列只於表格就緒(`agReady`)與儲存格編輯(`agCellChange`,僅置底)時重算,換 opt、換 `opt.rows`、貼上、上傳、列拖曳、換產生函數等其餘途徑皆不重算,產生函數之輸出(依列序、內容或列數取值者)隨之過時;產生函數改為 null 時亦不清除舊列.
- **規則**:
  1. **單一函數**:F `syncRowsPinn(force)`(F:3173)為重算之唯一入口,依當下 `vo.rows`(表內全部數據,非 filterall 過濾後之子集)呼叫 `setRowsPinnTop`、`setRowsPinnBottom`;置頂與置底各至多重算一次,先置頂後置底.
  2. **何時重算**(時序一律在 `rowsChange` 之後,同修前 `agCellChange` 之既有時序):`agReady` 首次(強制)、`agCellChange`(強制,置頂置底皆算,修前只算置底)、`agRowDataUpdated`(ag-grid 載入或更新數據之後:換 opt、換 `opt.rows` 新陣列、貼上、上傳、列拖曳)、`syncRowsPinnByOpt`(`changeOpt` 之 `$nextTick`:ag-grid 不通報者——就地改 `opt.rows`〔push、splice 等,列序或各列參照改變〕、換產生函數;opt.rows 已指到新陣列者讓位給 `agRowDataUpdated`,維持 rowsChange 先於重算).
  3. **何時不重算**:全部數據(列陣列參照、各列參照與列序,快照 `pinnSnap`)與產生函數皆同於上次重算、且未被標記待重算(`pinnDirty`,貼上就地改欄位值時標記)者略過——filterall 改變時 ag-grid 之 `rowDataUpdated` 照常觸發 `rowsChange`,但數據未變,不重算(修前即如此,PN18 釘住).
  4. **產生函數改變**:以參照比對,各側各自判斷;null → 函數、函數 → 他函數只重算該側;函數 → null 以 `clearRowsPinn` 清除該側(只清除本元件先前套用者:先前未套用過任何產生函數、現亦無者不動 `pinnedTopRowData`/`pinnedBottomRowData`).
  5. **產生函數拋錯**:同修前,不吞——錯誤隨 ag-grid 事件由 Vue 之事件處理記為 console error(PN20),該次不更新快照,下一次改變再重算;置頂拋錯時置底該次不算(同修前 `agReady`).
  6. **已知不修**:就地改列內欄位值(`rows[i].b = x`)而未經儲存格編輯、貼上、換列者,Vue 2 對無相依處之屬性賦值不通知、ag-grid 亦無事件(主表同樣不更新),元件無從得知,不重算(PN6);其後任一被通報之改變重算時依當下 `vo.rows`,已含該改動.就地 push、splice 時主表因 ag-grid 以參照比對 `rowData` 而不更新(既有限制),但置頂/置底依當下 `vo.rows` 重算(PN4、PN5),二者此時可能不一致——如需主表同步,呼叫端應換 `opt.rows` 為新陣列.
  7. **已知限制(錯誤路徑與罕見時序,2026-12-15 ag157 外審;①已於 ag157b 解除,②–⑦未改程式;逐項處置見報告)**:①**初始資料使產生函數拋錯**(**已於 2026-12-15 ag157b 解除**):修前 `agReady` 於 `vo.syncRowsPinn(true)` 拋出而中斷,`opacity`、`isReady` 未設,表格維持透明且其後事件皆因未就緒而返回(修前 `agReady` 內之 `setRowsPinnTop` 即同樣中斷,非 ag157 引入;外審 #2).解除:`agReady` 以 `try { vo.syncRowsPinn(true) } finally { … }` 包住,`finally` 內依序執行原有之 4 個動作〔`vo.pinnSnap.seen = vo.rows`、`vo.opacity = 1`、`state === 'showing'` 時 `vo.watchFade()`、`vo.isReady = true`;無拋錯時順序與次數同修前,本版元件無另行之 ready 回呼〕,錯誤**照常往外傳**(Vue 之事件處理記為 console error 恰 1 次,不吞、不重複),其後換數據照常重算(規則 5).測試 PN22(置頂產生函數於初始化拋錯,呼叫次數 [1,0])、PN23(置底於初始化拋錯,[1,1],置頂已先成功),皆斷言 `opacity` 1、`state` shown、`isReady` true、console error 恰 1 次、其後 `swapRows` 各重算 1 次,並以測試頁之 `Vue.config.errorHandler`(記錄後原樣重拋,故 console error 仍恰 1 次)斷言**錯誤確實交給 Vue 恰 1 次**(`info` 為 `'v-on handler'`、已帶元件實例;ag157b 外審 #4:原只看 console error,吞掉錯誤後以其他途徑印出者亦會通過);②**單側拋錯後快照停在上一批**:置頂已更新而置底拋錯時,其後僅改 `filterall` 之 `rowDataUpdated` 會把同一批列再判為變更,置頂多算一次、置底再拋(規則 5 之推論:該次不更新快照;外審 #3);③**`filterall` 生效中就地增列**:`filterRows` 另產生子集陣列使 ag-grid 之 `rowData` 參照改變而有 `rowDataUpdated`,但 `syncRowsPinnByOpt`(`$nextTick`)可能先重算,重算次數仍為 1(其後比對相同不再算),只是早於 `rowsChange`(外審 #4);④**產生函數於執行中就地增列**:快照於兩側皆算完後才取,會掩蓋該次置頂結果已過時(病態用法,外審 #7);⑤**函數改為 null 一律清除該側**,含宿主以 `setGridOption('pinnedTopRowData', …)` 自行換入之列(元件只記得曾套用過產生函數;外審 #11);⑥**兩次相鄰之 opt 更新間資料事件尚未送達**時,第二次補算可能早於該批新列之 `rowsChange`,是否發生取決於 Vue 包裝層之事件派送,無法判定(外審 #12);⑦**宿主之 `rowsChange` 拋錯**會跳過同一事件處理內其後之 `syncRowsPinn`(`agRowDataUpdated`、`agCellChange` 皆然,修前 `agCellChange` 之置底同樣;外審 #13).
- **單一擁有者**:F `syncRowsPinn`;`setRowsPinnTop/Bottom` 為其呼叫之底層(單側呼叫產生函數並套用,記錄已套用之函數於 `pinnSnap`)、`clearRowsPinn` 為清除.
- **盤點**:
  - 產生函數之呼叫只在 `setRowsPinnTop`、`setRowsPinnBottom`:`git grep -nE "vo\.genRowsPinn(Top|Bottom)\(" -- src/components/WAggridVue.vue`(2 筆);兩者只由 `syncRowsPinn` 呼叫:`git grep -nE "setRowsPinn(Top|Bottom)\(" -- src/components/WAggridVue.vue`(定義 2 + 呼叫 2)
  - 重算觸發站點:`git grep -nE "syncRowsPinn(ByOpt)?\(" -- src/components/WAggridVue.vue`(程式 5 筆:`agRowDataUpdated`、`agCellChange`、`agReady` 各 1 筆呼叫 `syncRowsPinn`,changeOpt 之 `$nextTick` 呼叫 `syncRowsPinnByOpt` 1 筆,`syncRowsPinnByOpt` 內呼叫 `syncRowsPinn` 1 筆;另有 1 筆為 `syncRowsPinn` 內之註解,共 6 行命中)
  - `pinnDirty` 之標記站點:`git grep -n "pinnDirty" -- src/components/WAggridVue.vue`(created 初始化、pasteText 標記、syncRowsPinn 讀與清)
- **站點**(改變途徑 × 置頂/置底,逐格實測;「修前」為 2026-12-15 HEAD dist 實測,「修後」為本輪 dist,各格對應一案):

| 改變途徑 | 修前置頂 | 修前置底 | 修後 | 測試 |
|---|---|---|---|---|
| 儲存格編輯(真鍵盤) | 過時 | 正確 | 各 1 次 | PN1 |
| 換整個 opt | 過時 | 過時 | 各 1 次 | PN2 |
| opt.rows 指到新陣列 | 過時 | 過時 | 各 1 次 | PN3 |
| 就地 push | 過時 | 過時 | 各 1 次(無 rowsChange) | PN4 |
| 就地 splice(取代一列) | 過時 | 過時 | 各 1 次(無 rowsChange) | PN5 |
| 就地改列內欄位值 | 過時 | 過時 | **已知不修**(0 次,見規則 6);其後通報之改變含該改動 | PN6 |
| 貼上(真鍵盤) | 過時 | 過時 | 各 1 次 | PN7 |
| 上傳取代(真點擊+選檔) | 過時 | 過時 | 各 1 次 | PN8 |
| 上傳附加 | 過時 | 過時 | 各 1 次 | PN9 |
| 列拖曳(真滑鼠) | 過時 | 過時 | 各 1 次 | PN10 |
| 置頂產生函數 null → 函數 | 過時 | 正確 | 置頂 1 次、置底 0 次 | PN11 |
| 置頂產生函數 函數 → null | 過時(不清除) | 正確 | 清除置頂、置底不動(0 次) | PN12 |
| 置頂產生函數 函數 → 他函數 | 過時 | 正確 | 置頂 1 次、置底 0 次 | PN13 |
| 置底產生函數 null → 函數 | 正確 | 過時 | 置底 1 次、置頂 0 次 | PN14 |
| 置底產生函數 函數 → null | 正確 | 過時(不清除) | 清除置底、置頂不動 | PN15 |
| 置底產生函數 函數 → 他函數 | 正確 | 過時 | 置底 1 次、置頂 0 次 | PN16 |
| 換整個 opt 且新 opt 無產生函數 | 過時 | 過時 | 兩側皆清除(0 次) | PN17 |
| filterall 改變(數據未變) | 正確 | 正確 | 不重算(0 次),修前即如此 | PN18 |
| filterall 生效中儲存格編輯 | 過時(實測) | 同 PN1 之置底機制(`agCellChange` 以 `vo.rows` 重算;該案於置頂斷言先紅,置底未另測) | 各 1 次,依全部 4 列非子集 | PN19 |
| 產生函數拋錯 | — | — | 錯誤記為 console error 不被吞,其後改變仍正常重算 | PN20 |
| 貼上重算後僅改 filterall(數據未變) | 過時(貼上不重算) | 過時 | 貼上各 1 次;其後改 filterall 不再重算(待重算標記已清除),0 次 | PN21 |
| 初始資料使置頂產生函數拋錯(agReady) | 就緒流程中斷:表格 opacity 維持 0、`isReady` 為 false、`state` 不落定、其後換數據不重算 | 同(置底該次未呼叫) | `agReady` 以 `try/finally` 完成其餘動作(opacity 1、state shown、isReady true),錯誤記為 console error 恰 1 次,呼叫次數 [1,0],其後 `swapRows` 各重算 1 次 | PN22 |
| 初始資料使置底產生函數拋錯(agReady) | 置頂已套用;其餘同上中斷 | 同上中斷 | 同上;呼叫次數 [1,1],置頂列保留、置底無列 | PN23 |
| 置頂、置底產生函數皆換過(各重算 1 次)後僅改 filterall | 不重算(PN24 於修前即綠;其用途為守護「已套用之產生函數記入快照」,見變異 P22/P23) | 同 | 不重算(0 次),仍為 C、D 之結果 | PN24 |

- **測試**:`test/e2e-pinnedRows.test.mjs`(宿主頁 `test/pages/pinnedRows.html`,網址參數 `init=boomTop|boomBottom` 使初始資料令置頂/置底產生函數拋錯,供 PN22、PN23)PN1–PN24(PN6 為已知不修,無案);儲存格編輯、貼上、列拖曳、上傳為真滑鼠鍵盤(上傳為真點擊後以 `filechooser` 餵檔,同 e2e-upload-matrix),換 opt、換 rows、就地變更、換產生函數、改 filterall 為宿主端資料變更(無對應之使用者介面操作)由宿主 vm 方法執行;每案斷言畫面置頂/置底儲存格文字、各產生函數呼叫次數(靜止窗 700ms 後)與事件時序(`rowsChange` 先於置頂、置頂先於置底).產生函數之輸出含全部數據依序(置頂)與反序(置底)之 a:b,故列序、內容、列數任一改變輸出即不同(逐筆相異).
  - **修前紅**(2026-12-15,HEAD dist):21 格 **20 紅 1 綠**;綠者為 PN18(filterall 改變本即不重算).
  - **變異**(2026-12-15 ag157;`.vue` 不在 mutcheck 範圍,對 dist 副本做字串取代〔每處須恰出現 1 次〕,跑 e2e-pinnedRows,每項結束還原並核對雜湊;名稱 P1–P23 為本輪另編,與 R23 之 D1–D6 無關):23 項(+P3b)**全數擊殺**——去掉各觸發站點之重算(`agReady` P1、`agRowDataUpdated` P2、`agCellChange` P3/P3b〔只置底＝修前行為〕、貼上標記 P4、`changeOpt` 補算 P5)、補算不讓位 P6、只比陣列參照不比各列與列序 P14、重算先於 `rowsChange` P16、置頂/置底各多算一次 P17/P18、去重關閉 P13、強制重算 P15、數據或產生函數之改變被忽略 P7–P10、函數改 null 不清除 P11/P12、拋錯被吞 P19、快照不更新 P21、標記不清除 P20;**P20 首跑存活**(原 20 格無「貼上後再改 filterall」案),補 PN21 後擊殺;P18 首跑因取代錨點寫錯未執行,修正後重跑擊殺;**P22、P23(已套用之產生函數不記錄)原為非特異擊殺**:每次 `agRowDataUpdated` 皆判為函數改變而重算、表格不靜止,於首案 `beforeEach` 之 `waitGridIdle` 逾時,其後各案未執行;2026-12-15 ag157b 補 PN24(兩側產生函數皆換過後僅改 filterall,呼叫 0 次)後,P22、P23 由 PN24 之「呼叫 0 次」斷言特異擊殺(實跑 2026-12-15:P22、P23 各 1/1 失敗,失敗之案為 PN24_swapGensThenFilterall,訊息「換產生函數後各重算一次」;逐點變異表見 R23 規則 8 之「修前紅與變異」,另含 M5、M6、M12–M15 對 `agReady` 保護之變異).
  - **50000 列整批換數據(修前 vs 修後,headless Chromium,各 7 次取中位數、2 輪)**:無產生函數 154/150 對 150/148 ms(同量級);有產生函數 149/161 對 167/161 ms(+0~18 ms,為各一次產生函數呼叫與設值),產生函數呼叫恰每次換數據各 1 次;filterall 改變(數據未變)產生函數 0 次呼叫,耗時 97~108 ms 同修前.
- **未涵蓋**:`kpRowDrag` 以外之列重排途徑(排序、群組不影響 `vo.rows`,不重算);置頂/置底列自身之編輯與貼上(`opt.rows` 不含衍生列;pasteText 自置頂/置底列起貼為既有邊界,第 6 節 #20 ①);ag-grid 未通報之 `rowData` 參照更換(元件不使用).

## 3. 下載

### R12 兩個下載方法共用 downloadCore

- **規則**:downloadData、downloadDisplayData 只負責取定欄位 keys 與來源列 rows(disp 於執行任何掛鉤前取定),其餘流程只在模組層 `downloadCore(vo, name, keys, rows, opt)`.downloadCore 不放 methods(不經 $refs 外露)、不呼叫 grid API(downloadData 可於表格就緒前呼叫);寫檔只此一處.處理順序:keys → funGetKeysHook → 依 keys 由來源列取值並格式化 → funGetLtdtHook → 轉二維並加表頭 → funGetMatHook → Excel 上限檢查(R15)→ 觸發下載 → 同步回傳二維陣列.
- **單一擁有者**:downloadCore(223).
- **盤點**:`git grep -nE 'downloadCore\(|downloadExcelFileFromData\(' -- src/components/WAggridVue.vue`(4 筆:定義 223、寫檔 409、呼叫 2807 與 2832)
- **站點**:兩個方法皆已套.
- **測試**:`test/e2e-download-matrix.test.mjs`(27 格)、`test/e2e-download-extended.test.mjs`(91 格)、`test/e2e-examples-download.test.mjs` 之 EXD1–EXD3.
- **來源**:2026-10-06 下載複審 Q7、R15、R19、R20.

### R13 下載與顯示數據之欄位與列來源

- **規則**:
  - downloadData:keys 為 vo.keys(opt.keys 順序,含隱藏欄),rows 為 vo.rows(全部列,不受表頭過濾、filterall、排序影響).
  - downloadDisplayData、getDisplayData:keys 為 `getDisplayDataKeys()`,即 `getAllDisplayedColumns()` 之 colId(畫面欄序:左固定、中間、右固定,含拖曳後之順序);rows 為 `forEachNodeAfterFilterAndSort` 之 node.data.
  - 兩者皆不含置頂、置底列.畫面欄序不得用 getColumnState(其順序不反映固定欄位置).
- **單一擁有者**:getDisplayDataKeys(2659).
- **盤點**:`git grep -nE '^[^/]*(getAllDisplayedColumns|getAllGridColumns|getColumnState|forEachNodeAfterFilterAndSort|forEachNode)\(' -- src/components/WAggridVue.vue`(8 筆)
- **站點**:

| 行 | 位置 | 狀態 |
|---|---|---|
| 2668 | getDisplayDataKeys | 已套 |
| 2688 | getDisplayData | 已套 |
| 2803 | downloadDisplayData | 已套 |
| 2711 | getNowData(forEachNode,鍵為 vo.keys) | 範圍外:取全部列,非畫面欄序 |
| 592 | HeaderSlotRenderer 數排序欄數 | 範圍外:只計數,與欄序無關 |
| 1597 起 | pasteText(列序 forEachNodeAfterFilterAndSort;欄序 getAllGridColumns,略過隱藏欄與不可編輯儲存格〔逐儲存格 isCellEditable,見 R22〕;固定欄另分區、只貼固定欄) | 已驗:一般、排序後、隱藏欄、不可編輯欄(e2e-pasteText PT1–PT4 真滑鼠單擊 + 真鍵盤 Ctrl+V;api-pasteText PA1–PA4 宿主呼叫公開方法之契約)、函數型 editable 與真鍵盤 Ctrl+V(e2e-pasteEditable PT5–PT18);**未驗**:固定欄之貼上規則 |

- **測試**:P_pinnedLeft_disp、P_pinnedLeft_raw、P_moved_disp、Q_sort_disp、Q_sort_raw、Q_filterall_disp、Q_filterall_raw、Q_pinnedRows_disp、Q_pinnedRows_raw、Q_filteredToZero_disp、H_addHidden、H_hiddenOnly、H_allHiddenAdd、D_hideViaHook、G_getDisplayData_pinned、G_getDisplayData_plain、G_keys_pinned、N_preReady_disp、N_preReady_raw、N_destroyed_raw、X3、K_displayExcludeHidden;pasteText PT1–PT4(e2e-pasteText)、PA1–PA4(api-pasteText).
- **來源**:2026-10-06 下載複審 R1、R9、R14、R24.

### R14 下載之值:提取、格式化與正規化

- **規則**:
  1. 依 useKeys 由來源列以 lodash get 取原值;useFormat 時以 `(原值, key, 完整來源列, null)` 呼叫格式化函數,回傳非 null、undefined 才採用;仍為 undefined 者為 ''.
  2. 取出之值 cloneDeep 後寫入新列物件,掛鉤改寫巢狀值不影響表格數據.
  3. funGetLtdtHook 之後另建列物件,把 useKeys 欄之 null 轉為 ''(畫面亦顯示空白);掛鉤收到的仍是原值.
  4. 表頭一律 map 為新陣列,不與 useKeys 或呼叫端之陣列同址;useHead 時取 kpHead,無對應者退回 key.
  5. 其餘值依 wsemi ltdtkeys2mat 轉換(wsemi 1.9.61 起,下載檔之文字表示):布林為 'true'、'false',物件與陣列為鍵排序後之 JSON 字串,NaN 為 'NaN'、Infinity 為 'Infinity'、-Infinity 為 '-Infinity',Date 為不帶引號之 ISO 字串(如 `2026-01-02T00:00:00.000Z`),函數視為 null(第 6 節 #2).本套件先把 useKeys 欄之 null 轉為空白(第 3 點),故 wsemi 之 null ⇒ 'null' 不會出現在下載檔;undefined 亦為空白.1.9.60 以前為 NaN ⇒ 'null'、Infinity ⇒ 空白、Date ⇒ 帶引號之 JSON 字串,已不適用.
- **單一擁有者**:downloadCore(320–377).
- **盤點**:`git grep -nE 'cloneDeep\(v\)|isnull\(t\[key\]\)|let heads = map|haskey\(vo\.kpHead' -- src/components/WAggridVue.vue`(4 筆:337、361、372、373)
- **站點**:皆在 downloadCore,已套.
- **測試**:V_types_raw、V_types_disp、R_nestedRaw、R_nestedDisp、R_constKeys1、R_constKeys2、R_constKeysDisp1、R_constKeysDisp2、L_keysAlias、R_retMutate、K_unknown、K_unknownHead、K_dup、K_permute_disp、K_permute_raw、D1、D1b、D1c、D7、E_displayNoRows、W_wtable_emptyHead.
- **來源**:2026-10-06 下載複審 R2、R7、R10、R11、R12.

### R15 三個下載掛鉤之回傳契約;最終二維陣列之 Excel 上限

- **規則**:皆須同步回傳.回傳 Promise 時先 `.catch(() => {})` 接手其 rejection(避免未處理之 rejection),再拋 `<掛鉤名> must return synchronously, Promise is not supported`.
  - funGetKeysHook:陣列,元素為非空字串或數字;通過後另存快照.結果為空陣列時拋 `no downloadable keys`,不還原為全部欄位.
  - funGetLtdtHook:陣列,各列為非空物件(iseobj),錯誤訊息指出列索引;回傳 [] 合法(只輸出表頭).
  - funGetMatHook:二維陣列(外層為陣列且每列為陣列),至少一列非空.其儲存格值原樣交給寫檔器,套件不偵測、不轉換(同 R07 對呼叫端函數回傳值之裁示);寫檔器之轉換與失敗見第 6 節 #1、#10.
  - 無數據列時只輸出表頭 1 列,不得改(w-table-vue 以此提供表頭範本下載).
  - **Excel 上限**:於 funGetMatHook 段之後(無掛鉤時亦然)以最終二維陣列檢查:含表頭超過 1048576 列拋 `too many rows, Excel allows at most 1048576 rows including the header row`;任一列超過 16384 欄拋 `too many columns, Excel allows at most 16384 columns, invalid row[i]`.只在此一處檢查,不另於 useKeys 階段檢查(keys 超過而 mat 掛鉤裁窄者為合法輸出).理由:hucre 寫檔時才逐格拒絕欄索引而無法回報;列數不拒絕,但產出之檔連本套件之 uploadData 都讀不回(hucre 讀檔器拒讀).
- **單一擁有者**:downloadCore 內 `checkSync` 與各掛鉤之檢查段、上限檢查段.
- **盤點**:`git grep -nE 'checkSync\(|throw newError' -- src/components/WAggridVue.vue`(13 筆:checkSync 呼叫 3、throw 10)
- **站點**:三個掛鉤與上限檢查皆已套.
- **測試**:D2、D2b、D3、D4、D5、D6、X1、X2、L_emptyObj、L_emptyIntent、L_noRowsHookPass、M_empty、M_promise、K_asyncKeys、K_badElem、K_emptyStr、K_rejected、L_rejected、M_rejected、L_mixedRows、L_singleEmpty、M_1d、M_ltdt、M_nullRow、M_emptyRows、M_oneBlankRow、W_wtable_singleCol;上限 C_keys16384、C_mat16384、C_rows1048576(上限照常產檔)、C_keys16385、C_keys16385_disp、C_mat16385、C_matRow1Wide、C_rows1048577、C_rows1048577_disp(拋錯)、C_keysWideMatTrim(不得誤擋);儲存格值 M_cellObject、M_cellStyleBad.
- **來源**:2026-10-06 下載複審 Q1、Q2、Q5、Q6、Q8、R4、R5、R6、R13;2026-10-07 三方複審(上限以最終二維陣列判定、列數上限可於瀏覽器觸發).

### R16 分頁名規則照抄 hucre

- **規則**:downloadCore 之 sheetName 有效判準須與 wsemi 寫檔器 hucre 之 `validateSheetName` 完全一致;不符時用 'data' 並提示(R01).理由:hucre 拒絕時 wsemi 以 resolve 回 { error },同步介面無從得知,只能事前檢查.
- **單一擁有者**:hucre 之 `validateSheetName`(`node_modules/hucre/dist/_validate.mjs`);F 之 `bSheetName` 為其副本.同一規則兩處手寫屬刻意(寫檔失敗無法回報),以本條之逐項比對與 `test/unit-hucre-limits.test.mjs` 維持一致.
- **盤點**:
  - 本套件:`git grep -n 'bSheetName' -- src/components/WAggridVue.vue`(2 筆:定義與判斷)
  - hucre:`grep -nE 'MAX_SHEET_NAME_LENGTH =|FORBIDDEN_SHEET_NAME_CHARS =|RESERVED_SHEET_NAME =|name\.length|startsWith|toLowerCase\(\) ===' node_modules/hucre/dist/_validate.mjs`(1.2.0 為 8 筆:常數 12、17、19,檢查 23、26、27、35、38)
- **站點**:

| 條件 | hucre 1.2.0 | F bSheetName | 狀態 |
|---|---|---|---|
| 字串原始值且非空 | typeof 為 string 且 length > 0 | `typeof sheetName === 'string' && sheetName.length > 0`(wsemi 1.9.68 以前 isestr 對 new String() 為 true 故不可用;1.9.69 起為 false,與 typeof 一致,仍保留 typeof 以不依賴 wsemi) | 已套(2026-10-07) |
| 長度 | `name.length > 31` 即拒(計 UTF-16 碼元) | `sheetName.length <= 31`(不可用 lodash size,其計 Unicode 碼位) | 已套(2026-10-07) |
| 禁用字元 | `/[[\]:*?/\\]/` | 同 | 已套 |
| 首尾單引號 | startsWith、endsWith 單引號即拒 | 同 | 已套 |
| 保留名 | `toLowerCase() === 'history'` 即拒 | 同 | 已套 |
| 控制字元 | 不拒,寫成 `_xHHHH_` | 不檢查 | 範圍外:見第 6 節 #13 |

- **升版時**:wsemi 或 hucre 升版即重跑上列 hucre 盤點並逐條比對,並跑 `npx mocha test/unit-hucre-limits.test.mjs`(1.1.0 → 1.2.0 未變,2026-10-06).**拒絕原因之取得(2026-11-26 起,wsemi 1.9.79)**:wsemi 寫檔函數回傳之 `{ error }` 為固定詞彙字串,不再帶寫檔器之 `Error`;`unit-hucre-limits` 之 `write()` 改以本地 `funLog`(`getExcelU8ArrFromWorkbook(wb, { funLog })`)取回原生錯誤(`reason`,`名稱: 訊息`),逐拒絕條件斷言其訊息片段(長度 `is 32 characters`、禁用字元 `contains "<c>"`、首尾單引號 `starts or ends with an apostrophe`、保留名 `reserved by Excel for change tracking`、欄數 `Column index 16384`),另有一格斷言四類分頁名條件之原因互異;不得退為只斷言 `error` 有值或只比固定詞彙(失去「是哪一條限制」之鑑別力).
- **測試**:S_sheetSlash、S_sheet32、S_sheetApos、S_sheetHistory、S_sheetEmpty、S_sheetEmoji16、S_sheetEmoji16_disp、S_sheetExtB16、S_sheetUnits32、S_sheetBoxed(皆為 'data' 並提示)、S_sheetValid、S_sheetEmoji15、S_sheetUnits31(照用、無提示);unit-hucre-limits 之分頁名 22 格(20 格為 hucre 之接受/拒絕條件,拒絕者並斷言原因片段〔2026-11-26 oag492k,原因經本地 funLog 取得〕;另 1 格斷言四類條件之原因互異;另 1 格為 wsemi 1.9.69 起 `new String(...)` 與 `5`、`{}`、`null` 同樣視為未給、以預設 `'data'` 寫出,不再到達 hucre,2026-11-19 由原「拒絕」改).
- **非字串與包裝字串之處置一致**:downloadCore 以 typeof 擋下非字串原始值(含 `new String(...)`、`5`、`{}`、`null`)並依 R01 用 'data'(非 null/undefined 者提示);wsemi 1.9.69 之 `getExcelWorkbookFromData` 對同批輸入亦用 'data'.兩層一致,無包裝物件專用之分支.console 提示(R28,2026-11-24 起)只印值之形狀:`new String('boxed')` 為 `{ valueShape: '(boxed)' }`,與字串之 `(string)`、陣列之 `(array, length=N)` 有別,不印值本身(S_sheetBoxed 之期望依此;原依 `descInvalid` 顯示原值或型態,該函數已刪).
- **來源**:2026-10-06 下載複審 R3;使用者裁示改為預設並提示;2026-10-07 三方複審(boxed String).

## 4. 上傳

### R17 uploadData 之流程順序與寫入前檢查

- **規則**(依序;任一步 reject 即不寫入表格、不觸發 rowsChange):
  1. 開窗前只做 opt 之同步處理(R01),不得 await、不得檢查元件狀態(瀏覽器之使用者啟動會逾時而不開窗).
  2. 選檔:取消 → `no file`(未呼叫 beforeUpload);wsemi reject(如檔案過大)→ `can not read file`.
  3. 讀檔:非 xlsx → `can not read excel`;分頁索引 ≥ 分頁數 → `can not get data from sheet`(err 為說明字串).
  4. 套用 kpConvertKeysWhenUploadData 之鍵轉換.
  5. beforeUpload:一律 `await`(同步陣列、Promise、thenable 皆可);回 undefined、非陣列、含非物件之列(`!isobj`,允許 {})→ `invalid beforeUpload return`(undefined 時 err 提示 missing return?,列錯誤指出索引).
  6. 寫入前檢查,須在 beforeUpload 之後(w-table-vue 之包裝於無有效數據時先 reject 其哨兵)、投影之前(投影後各列皆有 keys 之鍵,無從判斷原列有無值):0 列 → `no data`;無任一列有任一 keys 之值(`!isundefined(get(row, key))`,與 pickRowsByKeys 取值一致)→ `no matching keys`;全部列於 keys 之值皆為 ''、null、undefined → `no data`(0 與 false 為有值;個別空白列照寫).
  7. pickRowsByKeys(R04)→ replace 或 append(append 重建既有列物件)→ `set(vo, 'opt.rows', rows)` → resolve 該陣列(即 opt.rows).
  8. 不需表格(R19 刻意不套):元件銷毀後呼叫仍開窗、resolve 並寫入呼叫端之 opt.rows(與 downloadData 一致);開窗前不得加入表格狀態之檢查(違反第 1 步).
- **單一擁有者**:uploadData.
- **盤點**:`git grep -nE '^[^/]*(await |Promise\.reject\(|pickRowsByKeys\(rows|set\(vo, .opt\.rows)' -- src/components/WAggridVue.vue`,取 uploadData 範圍內之 16 筆核對順序:第一個 await 為選檔;11 個 reject 皆在 pickRowsByKeys 之前;寫入在最後.範圍外之命中(其他方法之 await、pasteText 之寫入)不屬本條.
- **站點**:uploadData,已套.
- **測試**:`test/e2e-upload-matrix.test.mjs`(上傳 62 格,含取消選檔 C_cancel)、`test/e2e-examples-upload.test.mjs`(官方範例 8 情境)、E17(銷毀後上傳).
- **來源**:2026-10-06 上傳複審 Q1–Q4、Q8、R1–R4、R9–R11、R17、R18.

## 5. 範例與文件

### R18 範例即對外文件

- **規則**:對外文件為範例 `src/App<名稱>.vue`,建置為 `docs/examples/ex-<名稱>.html` 與 `test-html/ex-<名稱>.html`;README 不改(使用者指示;2026-10-30 agv-run01 曾依主控派工新增 README 兩節〔`opt.localeText`、過濾 0 筆覆蓋層與 Breaking changes〕,經主控裁定為派工之誤,agv-run02 已撤回,README 回到 agv-run01 之前之內容,無例外).新選項、破壞性變更之對外說明改寫在範例頁之說明文字與 `WAggridVue.vue` 之 JSDoc(例:`AppLocaleText.vue`、`AppShowOverlayWhenFilteredEmpty.vue`).命名為 API 名之 camelCase(方法如 AppDownloadData、選項如 AppKpCellFormat),slot 範例以 Slot 為前綴(AppSlotCellRender),變體加後綴(AppShowKeysApplyOrder、AppUploadDataWithConvertKeys、AppSlotCellRenderAlign).新增或改名範例時,App.vue 之選單、v-if、import、components 四處一致.重產順序依 script.txt:gDistApp → gExtractHtml → gDocExams(gDistApp 會清空 docs/examples).
- **盤點**(兩者須相等):
  - `git ls-files 'src/App*.vue' | grep -vc '^src/App.vue$'`(79;2026-10-30 起含 AppLocaleText、AppShowOverlayWhenFilteredEmpty;2026-11-01 新增 AppState〔R26〕,新檔提交後為 80,檔案系統計 `ls src/App*.vue | grep -vc 'src/App.vue'` 現為 80)
  - `git ls-files docs/examples | grep -c '^docs/examples/ex-.*\.html$'`(**發布重產後 80**〔2026-11-01 新增 ex-state;2026-11-02 發布重產後檔案系統實測 docs/examples 之 ex-*.html 為 80,與 src 相等〕;2026-10-30 agv-run02 新增兩範例後、發布重產前為 77——`docs/examples` 依 script.txt 於發布時重產〔gDistApp → gExtractHtml → gDocExams〕,本輪不手動產生;此段期間兩者不等屬預期,由 `unit-appExamples` 之 AX4 驗 docs/examples 無遺留舊頁,發布重產後須回到相等)
  - test-html 已列於 .gitignore(入版控者只有舊有之 42 個),本機由 gExtractHtml 產生,不作為盤點與測試之依據.
- **站點**:80 個範例,已套(其中 `localeText`、`showOverlayWhenFilteredEmpty` 為 2026-10-30 agv-run02 新增,選單置於新群組 `text`;`state` 為 2026-11-01 新增〔R26〕,選單置於新群組 `dom`;docs/examples 已於 2026-11-02 發布重產).**範例說明文字不可含字面 `WAggridVue`**:範例產製管線(extractHtml)會把文字中的 `WAggridVue` 改成 `w-aggrid-vue`(`CompCssWAggridVue` 變成 `CompCssw-aggrid-vue`,選擇器寫錯),以 HTML 實體 `W&#65;ggridVue` 書寫,EXS1 守護.
- **測試**:`test/e2e-examples-display.test.mjs`(SL1–SL4、APP-*、SKX1、SKX2、EXF1、AL-*)、`test/e2e-examples-download.test.mjs`(EXD1–EXD3)、`test/e2e-examples-upload.test.mjs`(EXU-E1–E5、EXU-K1–K3);範例頁之 CDN 資源一律路由至本機(第 7 節映射).APP- 之格載入 gDistApp 之產物 app.umd.js,驗選單與標題,不驗本次 dist.
  - 新增範例(docs/examples 尚未重產者)之驗證:`test/unit-appExamples.test.mjs`(AX1 App.vue 四處〔import、components、v-if、選單〕與 src/App*.vue 一一對應;AX2 本次新增兩範例;AX3 example/code 連結指向自身;AX4 docs/examples 無遺留舊頁;AX5 JSDoc 載明破壞性變更;BLD1 產製器與發布管線同形)與 `test/e2e-examples-overlay.test.mjs`(EXO1–EXO4:自 src 以 `test/tools/exampleBuild.mjs` 當場產製範例頁,於 `test/_tmp/e2e-examples-overlay/`,結束即刪).產製器複製 `toolg/gExtractHtml.mjs` 之 head 與選項產出 test-html 階段頁,第二段**直接呼叫 `toolg/gDocExams.mjs` 所用之 w-package-tools `genDocsExams`**(目錄配置同發布流程:`<目錄>/test-html` → `<目錄>/docs/examples`,另置 `<目錄>/docs/dist` 之 dist 副本使頁內 `../dist/` 指向本地 dist;不另寫改寫規則,genDocsExams 規則變動時產製結果自動跟隨),**gExtractHtml 之 head 或選項變動時須同步改 `exampleBuild.mjs`**(BLD1 以既有 5 個範例對照 docs/examples 逐字比對,不同步即紅;2026-11-02 ag268 一次性實證 src 全部 80 個範例自產製器產出者與 docs/examples 逐字相同).發布重產 docs/examples 後,新範例頁與測試所產製者應相同.
  - **範例頁外部資源對照表須隨 genDocsExams 改寫規則同步**(2026-11-02 ag268,全庫連動跟跑測試 26 案紅之成因):排程第 257、268 項後,發布流程的 `genDocsExams`(`toolg/gDocExams.mjs`)把範例頁內其他自有套件(wsemi 與 w-*)之 jsDelivr/unpkg 網址一律改為 `https://<擁有者>.github.io/<套件>/dist/<檔>`(不釘版、一律 https),本套件自身 dist 保持相對路徑 `../dist/w-aggrid-vue.umd.js`(`docs/dist` 由 genDocsDist 自 dist 複製),`w-demores`(keepCdn 預設)與第三方(vue、@babel/polyfill)保持 jsDelivr.`test/tools/e2e-setup.mjs` 之 `EXTERNAL` 原只認舊形(`w-aggrid-vue@<版>`、`w-jsonview-tree@<版>` 之 jsDelivr),w-jsonview-tree 之 gh-pages 網址被中止、頁內 `jv` 未定義,範例頁 e2e 25 案與 BLD1 共 26 案紅(產品程式無誤).現行對照見第 7.5 節「範例頁之外部資源」;舊形二項已移除(docs/examples 與產製器皆不再出現).守護:`unit-appExamples` **EXT1**(docs/examples 全部 81 頁之 http(s) 資源皆在 `EXTERNAL`、每個對照項檔存在且至少被一頁使用〔無過期項〕)、**EXT2**(80 個 ex 頁皆恰一次以相對路徑載入 dist,且該檔〔`docs/dist`〕存在)、`assertRouted`(e2e-examples-download/overlay/state 驗外部資源未對照為 0、本地 dist 恰載入一次).genDocsExams 改寫規則或範例頁引用變動時,EXT1 先紅,再同步 `EXTERNAL`.
  - 2026-11-01 新增範例 state(R26):`unit-appExamples` AX6(AppState 於 App.vue 四處皆在、選單名 state、JSDoc `@vue-data state` 載明值與轉換時點)與 `test/e2e-examples-state.test.mjs`(EXS1 標題與連結、說明文字含值/單向轉換/補繪/等待寫法;EXS2 頁內清單依序為 `state="showing"`、容器改寬、`state="shown"`,終態根節點屬性為 shown).
  - 範例頁之歷程以頁內 MutationObserver 於載入前即記錄(`openPage` 之 `initScript` 選項),事後比對各態出現之順序,不以時間窗斷言(範例頁自帶 1–3 秒計時器,負載下計時器延遲).
- **來源**:2026-09-04 提交 626fbda(範例正名).

## 6. 已知限制(套件不處理,由呼叫端或上游負責)

| # | 限制 | 證據 | 歸屬 |
|---|---|---|---|
| 1 | 寫檔失敗無法回報:wsemi downloadExcelFileFromData 以 resolve 回 { error }(hucre 拒絕;1.9.79 起為固定詞彙字串,原生錯誤經其診斷出口,本套件以本地 funLog 取回,R28 規則 5)或 reject(觸發下載時之例外),下載方法已同步回傳;本套件以 `[w-aggrid-vue] <方法名>: can not write excel file` 記錄於 console.事前可擋者(分頁名 R16、Excel 上限 R15)已同步處理,已知仍可到達者只有 mat 掛鉤之儲存格物件(#10) | wsemi 原始碼;M_cellStyleBad | wsemi |
| 2 | 下載檔之特殊值文字表示(wsemi 1.9.61 起,2026-11-16 實測):NaN 為 'NaN'、Infinity 為 'Infinity'、-Infinity 為 '-Infinity'、Date 為不帶引號之 ISO 字串(如 `2026-01-02T00:00:00.000Z`);1.9.60 以前為 NaN ⇒ 'null'、Infinity ⇒ 空白、Date ⇒ 帶引號之 JSON 字串.要其他格式請用 kpCellFormat | V_types_raw、V_types_disp(含 ninf 列) | wsemi ltdtkeys2mat(src/components/WAggridVue.vue:415);要可讀格式請用 kpCellFormat |
| 3 | 上傳讀回之值一律為字串;日期儲存格為 'YYYY-MM-DDTHH:mm:ss.SSS'(wsemi 1.9.10 起,1.9.9 為 '') | R_dateCell | wsemi |
| 4 | 下載後再上傳:格式化後之字串不可逆;以 useHead 下載之表頭須設 kpConvertKeysWhenUploadData 反向對照 | downloadData 之 JSDoc | 呼叫端 |
| 5 | 置頂、置底列不輸出(與 ag-grid 匯出不同) | Q_pinnedRows_disp、Q_pinnedRows_raw | 刻意 |
| 6 | 同一 tick 內改 opt 後立即下載會取得舊數據,須待 $nextTick | downloadData 之 JSDoc | 呼叫端 |
| 7 | uploadData 須於使用者操作之事件處理函數內呼叫,否則不開窗、Promise 不結束;並發呼叫依完成先後寫入;parseSheetInd 依活頁簿順序且含隱藏分頁;reject 不回復 beforeUpload 自身對外之改動 | uploadData 之 JSDoc;2026-10-06 複審實測 | 呼叫端 |
| 8 | cell-tooltip、head-tooltip slot 取掛載時之靜態 HTML 快照,不支援事件、子組件狀態與響應式更新 | prop opt 之 JSDoc(@vue-slot) | 設計限制 |
| 9 | slot 內固定高控制項之垂直置中由呼叫端以 flex wrapper 處理(ag-grid 31 無垂直對齊選項;儲存格為 inline-block) | 範例 slotCellRenderAlign;2026-09-16 終審 | 呼叫端 |
| 10 | mat 掛鉤之儲存格值原樣交給寫檔器:物件、陣列、函數、Symbol、BigInt、NaN、Infinity、undefined 寫成空白格;帶 value 鍵之物件被當成儲存格設定(寫入 value;帶 formula 者寫成公式,讀回為空白;style、richText 等格式不符時寫檔失敗,只有 #1 之記錄);Invalid Date 寫成 'NaN';useHead 時 kpHead 之值亦原樣寫入表頭 | unit-hucre-limits 之儲存格值 18 格;M_cellObject、M_cellStyleBad;hucre `_inline-cells.mjs`、`xlsx/worksheet-writer.mjs` 之 serializeCell | 呼叫端(R15:回傳值原樣使用) |
| 11 | 表格建立時沒有數據列(rows 為 [])且未設 cellDataType 時,setHeadFilter、clearHeadFilter 之 Promise 要到首批數據列載入後才結束,並於那時套用過濾與發出事件;clearHeadFilterAll、getFilters 照常結束 | ag-grid `setColumnFilterModel` 於型別推斷期間排隊(main.esm.mjs 之 isPendingInference);FL14 | ag-grid;呼叫端宜先載入數據再 await 過濾 |
| 12 | '#N/A'、'#DIV/0!' 等 Excel 錯誤值字串寫成錯誤型儲存格(Excel 顯示為錯誤值;讀回仍為原字串),同 Excel 自身之輸入行為 | hucre `worksheet-writer.mjs` 之 EXCEL_ERRORS;unit-hucre-limits | hucre |
| 13 | 分頁名之控制字元不被拒絕,寫成 `_xHHHH_`,讀回為該字面(名稱被改) | 2026-10-07 複審實測 | hucre |
| 14 | opt.keys 有重複時,ag-grid 以 `<key>_1` 為第二欄之 colId;getFilters 依 opt.keys 取模型,第二欄之過濾不列入 flts,第一欄之模型重複列入 | 2026-10-07 複審實測(改寫前後相同) | 呼叫端(keys 應唯一) |
| 15 | kpHeadFilterType 之 'set' 須 enterprise 版;community 版由 ag-grid 印警告後退回依資料型別之預設過濾器 | ag-grid;2026-10-07 複審實測 | ag-grid |
| 16 | getApi 為存取器:元件銷毀後回 null;呼叫端經 getApi 銷毀 ag-grid 後回傳已銷毀之 api(isDestroyed 為 true,其方法只印警告) | R19;X12 | 呼叫端 |
| 17 | 元件或 ag-grid 銷毀後,uploadData 仍開窗並寫入呼叫端之 opt.rows;downloadData 仍產檔 | R17 第 8 步;E15、E17、X14 | 刻意(不需表格) |
| 18 | (已修正,2026-10-28 agv-run03,見 R23;原載:列拖曳排序後 `opt.rows` 只保留 `opt.keys` 之欄位,不在 keys 內之欄位如供 editable 函數判斷之旗標 `ro` 隨之消失)——判定為缺陷(資料遺失),改為寫回保留全欄之原列物件 | 修前實測(探測:拖曳後 `{a,b,c,ro,note}` 變 `{a,b,c}`);e2e-rowDrag RD1–RD5 修前紅、修後綠 | 已解除,不再歸呼叫端 |
| 19 | 貼上時自編輯器開啟中之儲存格按 Ctrl+V:ag-grid 編輯器先提交瀏覽器原生貼入之文字,再由 pasteText 判斷與覆寫,故 editable 函數看到的是提交後之資料(實測:e9 之 b 於 a0 唯讀,單擊 a0 後 Ctrl+V `X\t2` 得 `X|2|c0`;Escape 離開編輯器後再貼得 `X|b0|c0`) | 2026-10-28 實測(PT13 驗編輯器未開之路徑,PT15 為編輯器開啟之路徑) | ag-grid 編輯器 + 元件鍵盤路徑;JSDoc 已載;主控 2026-10-28 裁示維持現行 |
| 20 | 貼上之既有邊界(外審 terra 2026-10-28 讀碼指出,本輪未實測、未改):①自置頂/置底列之儲存格按 Ctrl+V,keydown 之 `rowIndex` 為釘選列索引,pasteText 以之當主列畫面索引,貼入同索引之普通列;②左右固定欄同時存在時,固定欄分區以單一旗標處理,從某固定欄貼多欄可能跳到另一側固定欄;③未傳起點欄且畫面首欄為隱藏或固定欄時,預設起點在隱藏/固定判斷之後才指定,整批不貼;④field 含點(巢狀路徑)時 ag-grid 讀巢狀值而貼上寫入字面鍵;⑤貼上資料不等長時,短列缺欄寫成 undefined,首列較短時後續列多餘欄被截;⑥`rows` 內多列為同一物件時 transaction 重複命中第一個節點;⑦kpColSpan 逐列跨欄時,被跨度蓋住之欄(畫面無該列之儲存格)仍會被寫入(未實測) | 外審 terra;①②③⑤為讀碼確認 | 既有行為,與 editable 無涉(①之判斷對象與寫入對象同為普通列,無回歸) |
| 21 | (已修正,2026-12-15 ag157,見 R23 規則 5、6;原載:filterall 生效時列拖曳,`opt.rows` 被寫成顯示中之子集,被 filterall 隱藏之列從 `opt.rows` 消失)——改為 filterall 非空時以 `suppressRowDrag` 關閉列拖曳(把手隱藏、清空後恢復),拖曳開始後 filterall 才變非空者放開時不寫回、不觸發 `rowDragChange`(`rowDragEnd`、`rowDragLeave` 照常) | 2026-10-28 agv-run03 實測;修前 e2e-rowDragFilter RF1(3 個可見把手)、RF2、RF3(`rowDragChange` 仍觸發)紅,修後綠 | 已解除;行為決定(隱藏列之放置規則)改為不允許在 filterall 生效時拖曳,不需放置規則 |
| 22 | (已修正,2026-12-15 ag157,見 R23 規則 7;原載:`rowDragChange` 回呼內同步呼叫 `pasteText`,取到舊 `vo.rows` 並以之回寫 `opt.rows` 而把拖曳後列序覆寫回舊序;`downloadData` 讀 `vo.rows` 亦得舊列序)——改為寫回後 `vo.rows = rowsFull`,回呼內同步所見皆為新列序 | 2026-10-28 agv-run03 實測;修前 e2e-rowDragFilter RS1、RS2、RS3 紅,修後綠(`rowsChange`、ag-grid `rowDataUpdated` 各仍 1 次) | 已解除,呼叫端不需改於 `$nextTick` 呼叫 |
| 23 | (已修正,2026-12-15 ag157,見 R29;原載:置頂/置底列只於表格就緒與儲存格值變更(僅置底)時重算,列拖曳等其餘改變途徑不重算而過時)——改為單一函數 `syncRowsPinn` 於 17 條改變途徑重算(逐格實測見 R29) | 修前實測(探測腳本逐途徑 × 置頂/置底):17 途徑中 16 途徑至少一側過時,僅 filterall 改變本即正確;e2e-pinnedRows 修前 19 紅 1 綠(PN18)、修後 20 綠 | 已解除;就地改列內欄位值而無通知者(PN6)為已知不修,見 R29 |
| 24 | 過濾 0 筆覆蓋層(R25)之限制:①呼叫端經 `getApi().hideOverlay()` 隱藏後,過濾狀態未改變前不會自動重現(下一次 `modelUpdated`,即過濾、數據更新或排序,才重新判斷);②載入中/noRows 種類以 DOM 類名判斷(`.ag-overlay`、`ag-hidden`、`.ag-overlay-loading-wrapper`、`.ag-overlay-no-rows-wrapper`;ag-grid 31.3.4 無公開之覆蓋層狀態查詢),ag-grid 升版時須重驗(e2e-overlay OV16、OV17、OV29;主控 2026-10-30 裁定接受此限制並維持文件);③ag-grid 之 NoRowsOverlay 於 `setTimeout` 內才取文字,故 `noRowsToShow` 之文字取決於「取文字當下」之表格狀態(狀態在顯示與取文字之間改變,以取文字當下為準);呼叫端自行 `api.showNoRowsOverlay()` 且資料非空而顯示列為 0 時,文字亦為過濾 0 筆文字;④`localeText` 字串不代入 `${variable}` 佔位(內建字典亦同);⑤`modelUpdated` 經 ag-grid-vue 非同步送達(`setTimeout(0)`):表頭過濾使然之 0 列且宿主以 `applyTransaction`/`setGridOption('rowData')` 換數據時,ag-grid 於 `rowDataUpdated` 先隱藏,覆蓋層要到下一個 macrotask 才補顯示(經 opt 換數據者於同一 flush 後之 microtask 補顯示,實測列數、覆蓋層無中間態;外審讀碼推論前者可能閃一幀,未實測);⑥外審 sonnet(讀碼推論)另指出 `bOwnOverlay` 語意為「曾顯示過」而非「現在仍是我們的」:ag-grid 於 `rowDataUpdated` 隱藏我們之覆蓋層而我們尚未同步之一個 macrotask 內,若宿主恰好手動 `showNoRowsOverlay()`,會被誤隱藏,機率極低,未處理 | e2e-overlay OV16、OV17、api-localeText AL5;讀碼(ag-grid-community.js:19454–19463 NoRowsOverlayComponent、49782–49846 OverlayService) | ag-grid 31.3.4 + 呼叫端;範圍外未修 |
| 25 | 淡入補繪與 `state`(R26)之限制:①只涵蓋表格建立後淡入期間(含淡入結束後等待尺寸穩定)內發生之根節點尺寸改變;淡入結束(state 為 shown)之後才發生之尺寸變化不補繪(issue #31 之觸發條件須在淡入進行中,`delay=1500` 組穩定);②淡入期間尺寸有改變時自訂 cell-render slot 之儲存格因 `refreshCells({ force: true })` 被重建一次(JSDoc 已載);③`state` 只反映淡入與補繪,不代表數據已載入完成;④淡入落定之判斷依賴 `Element.getAnimations()`,不支援者(舊瀏覽器)視為無進行中之過場,以外層 div 自身任一過場事件即結束(可能早於 opacity 淡入結束);⑤`refreshCells` 重繪後之畫面與「容器不帶過場」相同係以 Chromium(Playwright 1.63,確定性旗標與預設旗標)逐 byte 驗證,其他瀏覽器之字形光柵未驗 | e2e-fadeState FD7、FD12;最小重現(證據夾 `batch-*.tsv`) | 設計限制;範圍外未修 |
| 26 | 直向隱形捲軸(捲軸寬為 0 之環境,如浮動捲軸、無頭瀏覽器)仍以 `position:absolute; right:0; z-index:10` 疊在資料區右緣 16px(`ag-grid.css:1447-1451`、`1476-1482`),其容器攔截滑鼠:最右欄之儲存格距右緣 16px 內之部分(含填滿儲存格寬度之按鈕之右側)點不到,事件由直向捲軸容器接走.**實測**(2026-11-02 ag284,e2e-invisibleScrollbar IS14):欄寬 60px 之最右欄、按鈕填滿儲存格內容區(儲存格右內距 12px),捲到最右時按鈕右緣距資料區右緣 12px,其右側 4px 落在直向捲軸(793~809)內,按鈕中央可點(最上層為按鈕)、右緣 2px 處最上層為 `div.ag-body-vertical-scroll-container`,真滑鼠點該處不觸發按鈕.**不改之原因**(IS15 與探測 `probe3`/`probe4` 之實測):直向改為占位(`position:relative`)可讓出 16px(資料區 782px、直向捲軸 793~809、表頭與資料欄左緣仍對齊),但橫向捲軸(全寬 798px)之捲動範圍不變:最大可捲量 722 對資料區之 738,橫向捲軸捲到最右時最後一欄右緣超出資料區右緣 16px 被裁切(按鈕右側 4px 被裁掉,比原本「看得到點不到」更差);ag-grid 對實體捲軸以橫向捲軸右側間隔加直向捲軸寬度補償(`setFakeHScrollSpacerWidths`,同檔 47797-47813),隱形時 `getScrollbarWidth()` 為 0 故無補償;以 `:has()` 對橫向捲軸補 16px 右內距(`.ag-root:has(.ag-body-vertical-scroll.ag-scrollbar-invisible:not(.ag-hidden)) .ag-body-horizontal-scroll{padding-right:16px}`)使兩者範圍數值相等(738),但捲到最右時仍夾在 722(ag-grid 另有以全寬計之上限,未再追查)且依賴 `:has()`(舊瀏覽器不支援),故不採用.**影響面**:只在「最右欄距右緣 16px 內有互動內容」且「有垂直捲動量」時發生(無垂直捲動量時直向捲軸 `ag-hidden`,IS14 前置);本專案(使用端)未觀察到受影響之按鈕.**替代作法(未採用,待裁示)**:①呼叫端於最右欄加 16px 以上之右內距或留一欄空白欄;②日後若 ag-grid 升版提供隱形直向捲軸之占位排列(含橫向範圍補償),再比照 R27 處理並改 IS14、IS15 | e2e-invisibleScrollbar IS14、IS15;探測 `tmp/ag284/probe2.mjs`~`probe5.mjs`(結案已清,數值載於本欄與報告) | ag-grid 31.3.4;範圍外未修,維持文件 |
| 27 | **相依套件之 console 輸出不歸 R28 管**(其中 `downloadExcelFileFromData` 寫檔失敗之自行輸出**已於 2026-11-26 oag492k 解除**,見下):wsemi 之 `domDetect` 2 處、`getDataFromExcelFileU8Arr` 2 處 `console.log` 為固定詞彙,不含值,不經本套件之診斷出口(`getDataFromExcelFileU8Arr` 無診斷出口選項);另 `debounce` 於任務拋錯時預設自行 `console.error('[wsemi debounce] task threw', { errType })`(固定詞彙加安全摘要,不含值;可由其 `opt.funLog` 接管,本套件之 debounce 呼叫未給;元件之 debounce 任務基本不拋,可達性低;2026-11-26 獨立複審提出,未實測);本套件不得改他套件.**已解除之部分**:寫檔器失敗時(例如 mat 掛鉤之儲存格物件為寫檔器無法寫出者,#10),wsemi `downloadExcelFileFromData` 1.9.72 於回傳 `{ error }` 前自行 `console.log(u8a.error)` 印出錯誤本體(訊息原文與堆疊);1.9.79 起 `{ error }` 為固定詞彙字串,原生錯誤改經其 `opt.funLog`/`opt.logDetail`,未給時預設仍自行 `console.log` 一則(固定詞彙加 `{ errType }`);本套件以本地 `funLog` 接走(R28 規則 5),console 只留本套件一則 | 2026-11-24 `api-consoleNoValues` D_write_fail 實測(修後:console 另有一則非本套件前綴之錯誤本體);2026-11-26 探測 wsemi 1.9.79(未給 opt 印 `[wsemi downloadExcelFileFromData] can not convert workbook to Excel { errType }`;給 funLog 不寫 console;funLog 與 logDetail 並給時 funLog 優先)與 D/F/L/N_write_fail、D2_*(wsemiOut 為 0) | wsemi 之其餘固定詞彙輸出:範圍外;`downloadExcelFileFromData` 已解除 |

## 7. 測試帳本

### 7.1 執行

- `npm test`(package.json 既有之 `mocha --parallel "test/*.test.mjs" --timeout 180000`,不改).單檔 `npx mocha test/<檔>.test.mjs --reporter spec --timeout 180000`,單格另加 `--grep "<代號>"`.
- 測試對象為本地 `dist/w-aggrid-vue.umd.js`(宿主頁以 file:// 載入 `../../dist/` 與 `../../node_modules/vue/dist/vue.min.js`;範例頁之 CDN 改路由至本機):**改 src 後須先 `node toolg/gDistRollupComps.mjs`**.
- 新增之格須先在修正前之 dist 跑一次:「修」之格紅、「保留」之格綠,才證明測得到缺陷(2026-10-07 之 74 格紅、153 格綠即如此驗過;其後補之 PB1 以 HEAD 之 dist 驗紅).
- **改動範圍 → e2e 檔**(主控共通守則 12:非最末輪只跑受影響者;改到共用基礎〔`test/tools`、樣式區、建置設定〕即擴大):

| 改動範圍 | 跑 |
|---|---|
| 樣式區 `<style>`(版面、捲軸、焦點框) | e2e-invisibleScrollbar(R27)、e2e-headerscroll(R21)、e2e-focus(R09)、e2e-display-*、e2e-overlay、e2e-rowDrag、e2e-pasteText、e2e-pasteEditable、e2e-examples-*;幾何有共用變動時全套 |
| 下載、上傳方法 | e2e-download-*、e2e-upload-matrix、e2e-lifecycle、e2e-showKeys、unit-hucre-limits、e2e-examples-download、e2e-examples-upload |
| 過濾、覆蓋層、localeText | e2e-filters、e2e-overlay、api-localeText、unit-getLangText、e2e-examples-overlay |
| 診斷輸出(console;任何 `logUseDefault`、`logUseDefaultOpt`、`logErr`、`logFixed`、`diagOf` 之改動;新增或改動任一 console 站點) | unit-diagSites、api-consoleNoValues、e2e-consoleNoValues,另依站點所在功能跑其既有格:e2e-showKeys、e2e-upload-matrix、e2e-download-extended(R01 之 log 斷言)、e2e-overlay、api-localeText(R24、R25)、e2e-display-slots(R10)、e2e-pasteEditable(R22)、e2e-fadeState(R26)、e2e-filters(R20)、e2e-lifecycle(R19);改 `test/pages/consoleNoValues.html` 或 `test/tools/consoleCapture.mjs` 者跑前三者 |
| 儲存格文字(`cvCellText`、`cvCellTextByParams`) | unit-cellText、e2e-display-objcell、e2e-display-slots、e2e-kpCellFormat |
| 淡入、`state` | e2e-fadeState、e2e-examples-state |
| 貼上、列拖曳(含 filterall 與列拖曳之互動、寫回後之 vo.rows 同步、寫回以終止回呼後之 opt.rows 為基準〔R23 規則 8〕、置頂/置底列之重算與 `agReady` 之錯誤保護) | e2e-pasteText、api-pasteText、e2e-pasteEditable、e2e-rowDrag、e2e-rowDragFilter、e2e-rowDragData、unit-rowDragMerge、e2e-pinnedRows |
| 變異驗證 `.vue` 之接線(`mergeRowDragRows.mjs` 以 mutcheck:`--files src/components/mergeRowDragRows.mjs --test-files test/unit-rowDragMerge.test.mjs`) | `.vue` 不在 mutcheck 範圍,對 dist 之**壓縮執行碼**逐點取代(非 `sourcesContent` 內之原文,見 R23 規則 8),先跑一個必殺之對照變異,跑完核對 dist 雜湊 |
| 範例(`src/App*.vue`)、`docs/examples`、`test/tools/exampleBuild.mjs` | unit-appExamples、e2e-examples-* |
| `test/tools/e2e-setup.mjs`、`e2eLib.mjs`、建置設定 | 全套 |

- CI(`.github/workflows/ci-test.yml`,ubuntu-latest,push 時 `npm install`、`npm test`)執行同一組測試;e2e 於 Linux 尚未實測(瀏覽器由 w-package-tools-e2e 於缺少時自動安裝;CJK 字型差異可能影響幾何量測之格,如 AL-*、S 系列),同組織之 w-component-vue、w-web-sso 亦於 CI 跑 e2e.

### 7.2 測試檔

| 檔 | 層 | 格數 | 宿主頁(test/pages)或對象 | 規則 |
|---|---|---|---|---|
| unit-hucre-limits | unit | 43 | wsemi 之寫檔與讀檔路徑(node);拒絕原因經本地 funLog 取得(R16 升版時、R28 規則 5):逐拒絕條件斷言原因片段,另 1 格斷言四類分頁名條件之原因互異 | R15、R16;第 6 節 #10、#12 |
| e2e-download-matrix | e2e | 27 | download-matrix.html | R02、R12–R15 |
| e2e-download-extended | e2e | 91 | download-extended.html | R01、R02、R04、R12–R16 |
| e2e-upload-matrix | e2e | 62 | upload-matrix.html | R01、R02、R04、R17 |
| e2e-kpCellFormat | e2e | 11 | kpCellFormat.html | R06、R07 |
| e2e-display-objcell | e2e | 1(16 格) | objcell.html | R06 |
| e2e-display-slots | e2e | 8 | slots.html | R06、R08、R10 |
| e2e-focus | e2e | 4 | focus.html | R09 |
| e2e-headerscroll | e2e | 31 | headerscroll.html | R21 |
| e2e-showKeys | e2e | 27 | showKeys.html | R01、R02、R11 |
| e2e-filters | e2e | 26 | filters.html | R19、R20 |
| e2e-lifecycle | e2e | 51 | lifecycle.html | R03、R04、R17、R19 |
| e2e-pasteText | e2e | 4 | pasteText.html(真滑鼠單擊 + 真鍵盤 Ctrl+V,頁內無貼上按鈕) | R13 |
| api-pasteText | api | 4 | pasteTextApi.html(宿主按鈕呼叫公開方法 pasteText) | R13 |
| e2e-pasteEditable | e2e | 14 | pasteEditable.html | R22 |
| e2e-rowDrag | e2e | 9 | rowDrag.html(真滑鼠拖曳列;拖曳 act 抽至共用之 `test/tools/dragLib.mjs`,斷言不變) | R23 |
| e2e-rowDragFilter | e2e | 10 | rowDragFilter.html(真滑鼠拖曳列、真鍵盤於表頭過濾輸入;拖曳途中改 filterall 或表頭過濾由宿主 vm 方法執行;RF1–RF7、RS1–RS3) | R23(規則 5、6、7) |
| e2e-rowDragData | e2e | 26 | rowDragData.html(真滑鼠拖曳列 0;拖曳途中之資料變更由宿主 vm 方法於 `afterMove` 掛鉤執行,終止回呼內之變更由 `window.__act` 於回呼內執行;13 情形 RW1–RW13 × End/Leave;每案斷言 `opt.rows` 之物件身分與次序、列數、`rowDragChange` 次數與引數、畫面欄、`rowsChange` 與 ag-grid 載入次數、無 console error) | R23(規則 8) |
| unit-rowDragMerge | unit | 11 | `src/components/mergeRowDragRows.mjs`(node 直接載入,不起瀏覽器):UM1–UM11 兩邊相同、僅新增、僅移除、增刪並存、無共有、重複(multiset)、空與無效輸入、非物件元素、隨機對拍獨立參考解(固定種子)、10 萬列寬鬆上界、`full` 為子集 | R23(規則 8) |
| e2e-pinnedRows | e2e | 24 | pinnedRows.html(儲存格編輯、貼上、列拖曳、上傳為真滑鼠鍵盤;其餘改變途徑由宿主 vm 方法執行;計數 `window.__cnt`、時序 `window.__ev`;查詢字串 `init=boomTop` 或 `init=boomBottom` 造產生函數於初始化拋錯;PN1–PN24,其中 PN22、PN23 為 `agReady` 之錯誤保護、PN24 為已套用之產生函數記入快照) | R29 |
| unit-getLangText | unit | 3 | `src/components/getLangText.mjs`(node 直接載入,不起瀏覽器) | R24、R25 |
| api-localeText | api | 7 | overlay.html(宿主按鈕呼叫 ag-grid 公開之 `getGridOption('getLocaleText')`,即元件交給 ag-grid 之文字掛鉤) | R24、R25 |
| e2e-overlay | e2e | 31 | overlay.html(以 `?g=` 指定要建立之表;真鍵盤於表頭浮動過濾列與宿主搜尋框輸入、宿主按鈕更換 opt 與顯示載入中) | R24、R25 |
| e2e-examples-display | e2e | 21 | docs/examples 之 slot、showKeys、對齊、filterChange 範例與 app.html | R06–R08、R11、R18、R20 |
| e2e-examples-download | e2e | 3 | docs/examples 之 ex-downloadData、ex-downloadDisplayData、ex-getDisplayData | R12、R13、R18 |
| e2e-examples-upload | e2e | 8 | docs/examples 之 ex-uploadData、ex-uploadDataWithConvertKeys | R17、R18 |
| unit-appExamples | unit | 9 | `src/App.vue` 與 `src/App*.vue` 之接線(AX1–AX6)、範例產製器與 docs/examples 之同形(BLD1)、docs/examples 全部頁面之外部資源與 `EXTERNAL` 對照表一致(EXT1)、ex 頁恰一次以相對路徑載入 dist 且 docs/dist 檔存在(EXT2)(node,不起瀏覽器) | R18、R24、R25、R26 |
| e2e-examples-overlay | e2e | 4 | 自 src 當場產製之 ex-localeText、ex-showOverlayWhenFilteredEmpty(`test/tools/exampleBuild.mjs`,頁內記錄器以 `openPage` 之 `initScript` 注入) | R18、R24、R25 |
| e2e-fadeState | e2e | 17 | fade.html(置中容器內 7 欄 6 列表格,表格建立後容器以 CSS 過場改寬;`window.__log` 記錄 state 屬性、外層 div 之 opacity 與過場、尺寸變化與 `api.refreshCells` 之呼叫;網址參數造情境) | R26 |
| e2e-examples-state | e2e | 2 | 自 src 當場產製之 ex-state(`test/tools/exampleBuild.mjs`) | R18、R26 |
| e2e-invisibleScrollbar | e2e | 15 | invisibleScrollbar.html(30 列、欄寬總和大於表格寬之表;含按鈕之欄 act、最右欄 actR;查詢字串造列數、寬高、固定欄、置底列) | R27;第 6 節 #26 |
| unit-cellText | unit | 5 | `src/components/WAggridVue.vue` 之 `cvCellText`、`cvCellTextByParams`(取原始碼以 node 執行,不起瀏覽器,不需建置 dist) | R06 |
| unit-diagSites | unit | 9 | `src/components/*`、`toolg/gDistRollupComps.mjs`、`dist/`(node 讀檔,不起瀏覽器):DS0 去註解掃描器之正向對照、DS1 元件碼 console 站點為 0、DS2 單一出口(getDiag 一處)、DS3 站點全集 25(12+3+6+4)與 vo 第一引數、DS4 label 固定詞彙(內插限 name、k、slotName)與 safe 形狀、DS5 範例不在 dist、DS6 JSDoc 載 logDetail 與 funLog、DS7 dist 含 R28 鍵名、DS8 相依固定詞彙函數之匯入全集與唯一呼叫點之形狀(本地 funLog、不給 logDetail、不轉交 opt.funLog;規則 5) | R28 |
| api-consoleNoValues | api | 73 | consoleNoValues.html(宿主按鈕呼叫元件公開方法;查詢字串 `fl`、`ld`、`extra` 造 opt.funLog、opt.logDetail 與其他鍵;fitColumns、triggerFilterChange、finishFade、寫檔 reject 之 catch 以替換該實例 api 或 `URL.createObjectURL` 之方法造成,屬 setup 例外):D_ 26 站預設輸出恰為預期且不含 CANARY 值與堆疊、console 無 wsemi 自行輸出(含 `write_fileNul`:wsemi 於診斷出口前拒絕,errType 為 string)、D2_ 2 格(寫檔類之預設輸出不含原生錯誤之訊息原文,原文取自同案例 funLog 之細節)、F_ 25 站 funLog 接線(label、safe 同預設,附細節;console 無本套件與 wsemi 輸出)、L_ 6 站 logDetail、N_ 6 空函數關閉(含寫檔類二站)、T_ 6 funLog 拋錯或回傳 rejected Promise 之容錯(含 write_fail)、X1 執行中變更 opt 即時生效、X2 同一頁連續三次寫檔失敗(拒絕 → NUL → 拒絕)errType 依序 TypeError、string、TypeError(取回之原因不跨次殘留) | R28(規則 5);R01、R03 |
| e2e-consoleNoValues | e2e | 4 | consoleNoValues.html(表 tp;真滑鼠單擊起點格加真鍵盤 Ctrl+V 之貼上,其中一欄之 editable 函數拋含 CANARY 之錯誤):CNV-001 預設只印固定詞彙加 `{ colKey, errType }`、CNV-002 funLog、CNV-003 空函數、CNV-004 logDetail | R28;R22 |

晚於 2.1.102 之版本另增 unit-cellText 5 格,不含於下列合計.

合計 690 格(2026-12-15 ag157b 新增 e2e-rowDragData 26、unit-rowDragMerge 11、e2e-pinnedRows PN22–PN24 共 3 格,共 40 格;全套 `npm test --lock` 實測 690 passing、0 failing、0 pending;前:650 格〔2026-12-15 ag157 新增 e2e-rowDragFilter 10、e2e-pinnedRows 21〕,再前:619 格(2026-11-26 oag492k 新增 api-consoleNoValues 10〔write_fileNul 之 D/F/L/N 4、N_write_fail 1、T_write_fail 2、D2_ 2、X2 1〕、unit-hucre-limits 1、unit-diagSites 1 共 12 格,既有格之斷言加強〔wsemiOut、堆疊、原因〕但格數不變,全套實測見 state.md;前:607 格(2026-11-24 tag1 新增 unit-diagSites 8、api-consoleNoValues 63、e2e-consoleNoValues 4 共 75 格,既有 532 格之 console 期望字串依 R28 改寫但格數不變,全套 `npm test --lock` 實測 607 passing、0 failing,見 state.md;前:532 格(2026-11-02 ag284 新增 e2e-invisibleScrollbar 15 格,全套 `npm test --lock` 實測 532 passing、0 failing,既有 517 格皆未改動且全綠,見 state.md;前:517 格(2026-11-02 ag268 新增 unit-appExamples EXT1、EXT2 共 2 格,全套實測見 state.md);再前:515 格(2026-11-01 agg31 新增 e2e-fadeState 17、e2e-examples-state 2、unit-appExamples AX6 1 格,全套實測見 state.md);再前:495 格(2026-10-28 agv-run03 全套實測 444 passing;2026-10-30 agv-run01 新增 unit-getLangText 3、api-localeText 7、e2e-overlay 31,合計 41 格,全套實測 485 passing;同日 agv-run02 新增 unit-appExamples 6、e2e-examples-overlay 4,合計 10 格,全套實測 495 passing,見 state.md))))).格之代號為 `it()` 標題開頭(以代號 Grep 即得輸入與應然);同一代號只出現在一個檔.

### 7.3 舊 tmp 驗收腳本之遷移(2026-10-06~07)

| 舊腳本(已不再使用) | 遷入 | 差異 |
|---|---|---|
| zz_dl、zz_dl_check(27) | e2e-download-matrix | 每格新瀏覽器;代號不變 |
| zz_dl2、zz_dl2_check(72) | e2e-download-extended | 同上;另加 19 格(分頁名之 UTF-16 長度與 boxed String、Excel 上限、mat 掛鉤之儲存格物件) |
| zz_ul、zz_ul_check(62)、zz_upload_cancel(6) | e2e-upload-matrix | 取消選檔併入 C_cancel(含隱藏 input 已移除) |
| zz_fmt(11) | e2e-kpCellFormat | 代號改為 F1–F11 |
| zz_objcell(16) | e2e-display-objcell 之 OC1 | |
| zz_sym(6) | e2e-display-slots 之 S1–S6 | 另加 S7、S8;已移除鍵改驗 4 個 |
| zz_focus(8,帶 --expect-fixed) | e2e-focus 之 FO1–FO4 | 以注入規則重驗之 4 格未遷移(驗 CSS 規則本身,結果與 FO2–FO4 相同) |
| zz_showkeys(32) | e2e-showKeys(元件 27 格)與 e2e-examples-display(範例) | |
| zz_accept(9) | e2e-examples-display 之 SL1–SL4、APP-* | 改讀 docs/examples(test-html 已 gitignore) |
| zz_ex(3) | e2e-examples-download 之 EXD1–EXD3 | 改為比對範例之應有輸出,不再與舊版 dist 逐字比對 |
| zz_ul_ex(8) | e2e-examples-upload 之 EXU-E1–E5、EXU-K1–K3 | 同上 |
| zz_rb、zz_rb_mount、zz_rb_hucre | e2e-filters、e2e-lifecycle、e2e-showKeys、e2e-download-extended、unit-hucre-limits | 2026-10-07 修正之全部格 |

### 7.4 未測、靜態審查與已知缺口

- **靜態審查(以盤點指令核對,無動態測試)**:R05(JSDoc 單一擁有者)、R06 與 R12 之單一擁有者、R08 之監聽成對移除、R19 與 R20 之站點全集.
- **未驗**:R13 pasteText 之固定欄貼上規則(鍵盤 Ctrl+V 路徑已由 e2e-pasteText、e2e-pasteEditable 驗,2026-10-28);R23 之回呼內銷毀表格(RD9 已驗);R20 第 3 項「取得過濾狀態後、發事件前之銷毀」(時序無法由 UI 決定,以程式碼核對);R03 之 fitColumns、triggerFilterChange 兩個 catch(表格可用時不拋錯,無法以操作觸發);1048576 列之檔讀回(只驗產檔,讀回需數十秒).
- **標準圖(pixel 補強層)**:本套件未產製,渲染類之格(OC1、S 系列、FO 系列、AL-*)以 computed style 與幾何斷言;是否加標準圖待使用者裁示(第 9 節).

### 7.5 e2e 落地映射(對應全域技能 role-coder-for-test-e2e §3 契約)

#### 服務與 port

| 項目 | 值 |
|---|---|
| 後端、前端、seed | 無:宿主頁與範例頁皆以 file:// 開啟,不起伺服器、不用 port、無資料庫 |
| e2e 執行 | 見 7.1 |
| 共用實作 | `test/tools/e2eLib.mjs` 單一橋接 → `w-package-tools-e2e/src/`(1.0.6,devDependency 經 w-package-tools 帶入);`test/tools/e2e-setup.mjs` 只留組態與專案專屬原語 |

#### 契約映射

| 契約 | 本專案實名 / 模式 | 偏離與依據 |
|---|---|---|
| C1 launch wrapper | `openPage` 內 `launchBrowser()`(六旗標;Playwright 管理之 headless shell,revision 1243);下載類測試另給 `downloadsPath` 為該檔之 `test/_tmp/<檔名>/` | Playwright 之瀏覽器 profile 仍在系統暫存區(TEMP 之導向須改 npm script,依全域規範不改) |
| C2 server lifecycle | 不適用 | 無伺服器(file://) |
| C3 換設定重啟 | 不適用 | 無後端設定 |
| C4 DB 重置 | 不適用;每格新瀏覽器與新頁面即為初始狀態 | 無資料庫 |
| C5 進站與語系 | 不適用 | 無登入、無 i18n |
| C6 截圖、C7 紅框、C9 比對、C13 regen | 未使用 | 標準圖未產製(7.4,待裁示) |
| C8 遮罩 | 不適用 | 無不可固定之值 |
| C10 輸入 | `typeIntoFloatingFilter(page, gridSel, n, text)`:點擊 → Control+A → Backspace → `keyboard.type`(Pattern A);宿主頁搜尋框為 click 後 `keyboard.type` | |
| C11 偵測等待 | `waitUntilExist`(頁內條件)、`pollUntil`(下載事件數);事件數之斷言於達到筆數後再觀察一段靜止窗確認未多發 | |
| C12 settle 訊號 | `waitGridIdle`(開頁、前置狀態之後);自帶計時器之範例以 `openPage(..., { idle: false })` 只等首批儲存格 | |
| C14 端點 | 不適用 | file:// |

#### 專案特有機制

- **宿主頁協定**:`window.__cases`(案例 → 目標、方法、參數)、`window.__case`(setup 選定案例)、`#btnRun`(真點擊,其處理函數呼叫元件方法,同官方範例「按鈕呼叫元件方法」之用法)、`window.__out`(結果);共用層 `runHostCase(ctx, name, opt)`.此協定驗的是公開方法之程式契約,屬 `api-` 層(api-pasteText 與下載、上傳、lifecycle 各檔之方法呼叫案例);**驗使用者操作行為之 e2e 檔不得以此協定代替使用者動作**(pasteText 即因此拆為 e2e-pasteText 與 api-pasteText,2026-10-28 agv-run03).其他宿主按鈕:`#btnUpload`(上傳)、`#btnReloadKeys6`、`#btnLoad10`、`#btnReplaceOpt4`(宿主重新設定或載入數據).
- **範例頁之外部資源**(2026-11-02 ag268 改):`openPage(..., { routeExternalResources: true })` 攔截全部 http(s),對照表為 `e2e-setup.mjs` 匯出之 `EXTERNAL`(`findExternal(url)` 查表,共 6 項):vue(`vue@2.x`)→ node_modules;w-jsonview-tree 之 gh-pages 網址 `https://yuda-lyu.github.io/w-jsonview-tree/dist/w-jsonview-tree.umd.js`(`^…$` 全錨定,genDocsExams 改寫後之形態)→ node_modules;w-demores 之 dataEasy、dataLikeNumber → `test/fixtures/w-demores/`(取自 w-demores 1.0.34);dataEduagency → 空陣列;@babel/polyfill(nomodule、非宣告之相依)→ 空腳本;其餘中止並記錄,測試端斷言未對照者為 0.**本套件 dist**:頁內為相對路徑 `../dist/w-aggrid-vue.umd.js`(file:;genDocsExams 對自身 dist 保持相對路徑,`docs/dist` 是 genDocsDist 自 `dist/` 複製之發布副本,改 src 重建 dist 後可能尚未同步),不在 `EXTERNAL`;`openPage` 另以 `routeLocalDist` 對 `file:` 且以 `/dist/w-aggrid-vue.umd.js` 結尾之請求路由,改由專案 `dist/` 供應並記為 mapped `'w-aggrid-vue'`(`page.route` 可攔截 file:、`route.fulfill` 有效,2026-11-02 實測),使範例頁測到的恆為本地 dist、不受副本新舊影響;`assertRouted(ctx)`(`e2e-setup.mjs` 共用)驗未對照為 0 且該 dist 恰載入一次.舊形(jsDelivr `w-aggrid-vue@<版>`、`w-jsonview-tree@<版>`)已移除:docs/examples 與產製器皆不再出現,留著即成 EXT1 之過期項.
- **範例頁產製器與頁內歷程記錄**(2026-10-30 agv-run02):`test/tools/exampleBuild.mjs` 的 `buildExample('App<名稱>.vue', 目錄)` 依 gExtractHtml 之 head 與選項產出 test-html 階段頁、再呼叫 gDocExams 所用之 `genDocsExams`,於 `<目錄>/docs/examples/` 產出 `ex-<名稱>.html`(引用形同 docs/examples:自有套件為 gh-pages 網址、本套件 dist 為 `../dist/` 並於 `<目錄>/docs/dist/` 置 dist 副本),供尚未隨發布重產的新範例使用;`openPage` 新增選項 `initScript`(頁面載入前注入,`page.addInitScript`),e2e-examples-overlay 以之注入 MutationObserver 記錄各表「顯示列數與本表覆蓋層可見文字」之歷程,事後依序比對,避免以時間窗斷言自帶 1–3 秒計時器之範例頁.`assertExamplePage`(範例頁標題與兩連結)已移入 `e2e-setup.mjs` 共用.
- **app.html** 載入 gDistApp 之產物 app.umd.js(內含建置當時之元件),APP- 之格只驗範例建置產物之選單與標題;要驗本次修改須依 script.txt 重產(gDistApp 會清空 docs/examples).
- **中介檔**:上傳用 xlsx 以 wsemi 產於 `test/_tmp/<檔名>/`、下載檔存檔讀回即刪;該檔 after 刪除目錄(`useTmpDir`).不得用 `./tmp/`.
- **下載判定**:`assertDownloadCase`(throw、noFile、檔案內容、回傳值與檔案相同、分頁名、檔名、console 提示、未處理之 rejection);百萬列之檔以 `runHostCase(..., { readFile: false })` 只核對已產檔與列數.

#### 偏離與 setup 例外

- **取消選檔**(C_cancel):Playwright 無法操作作業系統選檔視窗之取消鈕,改對 input 派發瀏覽器於取消時所派發之 `cancel` 事件(L5).
- **前置狀態以 grid API 建立(setup 例外,模擬使用者先前之操作)**:download-extended 之移欄、排序、表頭過濾;showKeys 之拖曳、調寬、排序;filters 之隱藏欄過濾(FL6)、複合過濾(FL12)、先後過濾兩欄(FL13);lifecycle 之過濾為空白(C10);api-pasteText 之排序(PA2,程式契約層,以 grid API 排序屬 setup);e2e-pasteEditable 與 e2e-pasteText 全檔之系統剪貼簿(headless 瀏覽器之剪貼簿與作業系統隔離,授權 clipboard-read/write 後以頁面剪貼簿 API 寫入;實測不改動作業系統剪貼簿;排序與過濾已改為真滑鼠點表頭、真鍵盤於過濾列輸入,不再用 grid API);lifecycle 之元件或 ag-grid 銷毀(宿主切換功能區、呼叫端經 getApi 銷毀).
- **pasteText**(2026-10-28 agv-run03 解除原偏離):使用者貼上行為 e2e-pasteText(PT1–PT4)與 e2e-pasteEditable 全部走真滑鼠單擊起點格 + 真鍵盤 Ctrl+V(L1;單擊起點格取得焦點後 `keyboard.press('Control+V')`,實測第一次 Ctrl+V 即貼上,未見「keydown 先於 paste 事件而取到舊文字」之現象);公開方法 pasteText 之程式契約(位置參數:畫面列索引、欄 key)正名為 api-pasteText(PA1–PA4),以宿主按鈕呼叫元件方法(L3 點宿主按鈕,同官方範例 ex-pasteText 之用法),不掛 `e2e-` 前綴.鍵盤路徑與程式契約的偵測分工已以變異驗證:令 Ctrl+V 觸發條件失效 → PT1–PT4 紅而 PA1–PA4 綠;令隱藏欄不略過、唯讀欄照寫、忽略畫面排序 → 各令對應之 PT 與 PA 皆紅.貼上相關共用 helper(`cell`、`waitCellFocused`、`focusCell`、`pasteByKeyboard`、`hostRows`、`nowRows`、`waitRows`)在 `test/tools/e2e-setup.mjs`,e2e-pasteEditable、e2e-pasteText、e2e-rowDrag 共用,宿主頁須提供 `window.__vm.opt[表格 id]` 與 `window.__vm.$refs[表格 id]`.
- **api- 層之落地**:本套件為元件庫,ag-grid 需真瀏覽器之 DOM,故 `api-` 測試仍於 Playwright 頁面內執行(不經使用者動作、以程式呼叫公開方法);launch 等契約同 e2e 檔.
- **e2e-rowDrag**(2026-10-28):列拖曳全為真滑鼠(L2:`mouse.move/down/up`,按住 a 欄把手 `.ag-row-drag`、先移開 8px 才算開始拖曳、分段移到目標列、需要時續移出表格);頁內標記沿用 `window.__rd`(宿主回呼記錄)、`window.__vm.opt`;拖曳完成之訊號為 `rowDragChange` 回呼已觸發(寫回 `opt.rows` 之同一時點),再等表格靜止;「原位放開」(RD7)以 `rowDragEnd` 觸發後 500ms 觀察窗確認未多發 `rowDragChange`(負向斷言).
- **e2e-rowDragFilter、e2e-pinnedRows**(2026-12-15 ag157):拖曳 act 共用 `test/tools/dragLib.mjs`(`dragRow`:把手依畫面由上而下排序後取第 from、to 個〔過濾、換數據後 ag-grid 列元素之 DOM 順序不等於畫面順序,不可直接 `nth`〕;`afterMove`、`beforeUp` 供拖曳途中執行宿主動作);**偏離(L6 之類)**:①拖曳途中改 filterall 或表頭過濾(真滑鼠按住中無法另行輸入)、②e2e-pinnedRows 之換 opt、換 rows、就地 push/splice/改欄位、換產生函數、改 filterall,皆為宿主端對 Vue 資料之變更(無對應之使用者介面操作),由宿主 vm 方法執行,為 setup 而非被測 act;被測之儲存格編輯、貼上、列拖曳、上傳、表頭過濾輸入皆走真滑鼠鍵盤.下載(回呼內 `downloadData` 觸發之下載)落 `test/_tmp/e2e-rowDragFilter/`,由該檔 `after` 清除.計數之斷言於各案靜止窗(700ms)後讀取,使重複重算現形.
- **headerscroll**(R21):宿主頁以查詢字串切換標頭範本、釘選、寬度、欄數、列數(`head=default|slot|focusable&pin=1&w=&cw=&n=&rows=`);頁首以 `EventTarget.prototype.addEventListener/removeEventListener` 包裝記錄 `.ag-header-viewport` 上 scroll 監聽之註冊與移除(HS17 驗成對).HS9(`focus()`)、HS10、HS18(`scrollIntoView()`)之 act 為呼叫端程式觸發(L5),因其模擬的是呼叫端程式或瀏覽器自身之捲入可見,不是使用者操作;其餘 act 為 L2 真滑鼠(`mouse.click`、`mouse.wheel`)、L1 真鍵盤、L3 `locator.click`(HS1–HS8、HS11 之主觸發,即 issue #9 之重現路徑).`locator.click` 會先把目標捲入可見,故「真滑鼠點擊」格(HS12)改以座標點擊露出之部分,對照組(HS13)先以滾輪捲到完整可見.一致性判準 `alignedProblem`:標頭與資料區 scrollLeft 差 <1px、已渲染各欄標頭格與第 0 列儲存格左緣差 ≤0.5px(至少 3 欄含目標欄);補償於下一個畫面幀後才生效,以偵測等待(`pollUntil`,上限 3 秒)判定;「不得捲動」之負向斷言以 400ms 觀察窗.

- **e2e-overlay / api-localeText**(2026-10-30,issue #26):宿主頁 `test/pages/overlay.html` 以查詢字串 `?g=o1,o5` 只建立所需之表(每格只載入要用的表);空表(無儲存格)之頁面以 `openPage(url, { minCells: 0 })` 開啟.act:過濾為真鍵盤於表頭浮動過濾列(`typeIntoFloatingFilter`,L1)與宿主搜尋框(click + `keyboard.type`,L1);宿主端動作為宿主按鈕(L3,其處理函數呼叫 `getApi().showLoadingOverlay()/hideOverlay()`、`setHeadFilter`/`clearHeadFilter`、更換 `opt`,同官方範例「按鈕呼叫元件方法」之用法,模擬宿主程式的行為);api-localeText 以宿主按鈕取文字掛鉤回傳(`window.__cases` 登錄案例,`runHostCase`).**ag-grid 載入中覆蓋層會攔截指標事件**(`.ag-overlay-loading-wrapper` 蓋住整個表含表頭,Playwright `locator.click` 逾時),故「載入中時過濾」只能由宿主按鈕呼叫 `setHeadFilter`(OV16、OV17),真鍵盤輸入只用於載入中隱藏後.**浮動過濾列輸入框無 placeholder**(`filterOoo` 只用於過濾彈窗),非覆蓋層鍵之覆寫以載入中覆蓋層之 `loadingOoo` 驗(OV5).**列數 0 之偵測等待**:ag-grid 以動畫移除列,覆蓋層文字出現時 `.ag-row` 的 DOM 可能尚未移除,斷言列數前先 `waitRowCount`;表頭過濾清除有防抖,列數本來就是 0 時以過濾模型為空作訊號(OV10).否定斷言(OV4、OV14、OV16、OV17、OV21)皆於終態達成後再觀察 300–700ms 短窗.
- **e2e-fadeState**(2026-11-01 agg31,R26):宿主頁 `test/pages/fade.html` 於 `window.__log` 記錄:`states`(根節點 `state` 屬性以 MutationObserver 記錄每次變動,每筆含當下外層 div 之 opacity、進行中之 CSS 過場數〔任何屬性〕、已發生之補繪次數)、`fadeStartAt`(外層 div 之 style 出現 opacity:1)、`tEnds`(外層 div 之 transitionend/transitioncancel)、`hostEndAt`(容器寬度過場結束)、`widenAt`、`resizes`(根節點 ResizeObserver)、`refreshes`(包裝同一個 api 物件之 `refreshCells`,元件內呼叫取得的是被包裝後的函數;輪詢至 api 建立後包裝,補繪發生於淡入結束後,來得及)。**act 為頁面自帶之計時行為**(宿主程式於淡入開始後 N ms 改容器寬度、改背景色、銷毀元件或 ag-grid),屬本檔要驗的情境本身(宿主彈窗最大化等),非使用者輸入,不掛真滑鼠鍵盤;時序前提(改寬落在淡入期間、背景色過場晚於 opacity 結束、容器過場晚於淡入結束)以 `widenAtFade`/`bgAtFade` 相對淡入開始計時並於案例內先斷言前提,不依賴表格就緒時間(實測就緒約在掛載後 8ms)。否定斷言(FD6、FD7、FD9、FD10)於終態達成後再觀察 500–1500ms 短窗。像素組(FD11、FD12)每輪新 context、逐 byte md5 比對同機同旗標之畫面(不存標準圖;差異約 180 px 之次像素,容差比對會掩蓋)。**變異法**:`mkmut.mjs`(證據夾;本機 `./tmp` 已清)以字串取代 dist 內壓縮後之程式碼產生單點變異檔,`session.mjs` 於取得測試鎖後逐一換入 `dist/`、只跑預期偵測之案例(`--grep`)、`finally` 還原並以雜湊核對。
- **e2e-invisibleScrollbar**(2026-11-02 ag284,R27):宿主頁 `test/pages/invisibleScrollbar.html` 以查詢字串造情境(`rows`、`w`、`h`、`n`、`rw`、`pin`、`pinb`),**表格高度須以元件 `height` 屬性設定**(元件根 div 之 style 高度不影響內層外層 div,其 `height` 屬性預設 300px;以 style 設高度為無效);按鈕以 `cell-render` slot 渲染並於 `window.__vm.clicked` 記錄(`<欄>:<列識別>`).`open(q)` 每格都先驗前置(`getComputedStyle` 無法取捲軸寬,以「100×100 之 `overflow:scroll` 元素 `offsetWidth - clientWidth`」量,須為 0,且橫向捲軸帶 `ag-scrollbar-invisible`),否則紅——本檔只在隱形捲軸環境有意義(Chromium headless 之 `--hide-scrollbars`);`assertClickable` 之判準為「按鈕中央 `elementFromPoint` 為按鈕本身、按鈕下緣在橫向捲軸上緣之上、真滑鼠點中央後 `clicked` 恰為該按鈕一筆」,等待以「按鈕已渲染且矩形連續 3 次〔各 100ms〕不變」之偵測(`pollUntil`),不用固定延時.**列數恰填滿資料區之案例(IS5)**依列高 28px(balham)、表頭區 65px 推出表格高 207px(資料區 140px = 5 列),升 ag-grid 或換主題時須重驗其前置斷言(列總高度大於資料區上緣至橫向捲軸上緣之距離).
- **修前紅/變異**(2026-10-30 agv-run01):見 R24、R25 測試節與報告.

#### 已知缺口

- 標準圖未產製(C6、C7、C9、C13),待裁示.本輪新情境(空表覆寫文字、過濾 0 筆覆蓋層)同樣只以語意斷言(文字、種類、位置於表頭下方且在表格外框內)驗,未新增標準圖.
- Playwright 之 profile 仍落於系統暫存區(C1 之偏離).
- e2e 於 Linux(CI)未實測.

## 8. 破壞性與可見行為變更紀錄

npm 最新為 2.1.5(2026-10-06 查).版本欄為該提交時 package.json 之值.

| 時點 | 變更 | 類別 | 相關規則 |
|---|---|---|---|
| 2.0.56 | 移除 opt.kpCellRender、kpCellTooltip、kpHeadRender、kpHeadTooltip,改用 scoped slot | 破壞性 | R10 |
| 626fbda(2026-09-04,2.0.79) | 範例 ex-kpCellRender 等 4 頁改名為 ex-slotCellRender 等,舊網址失效 | 破壞性(文件網址) | R18 |
| d5a8d81(2026-09-04,2.0.80) | 預設 renderer 對物件、陣列顯示 JSON 字串(原拋 appendChild 例外,整表停止渲染);head slot 補齊選單常駐、filter 圖示、排序序號;已移除鍵改為警告 | 修正 | R06、R08、R10 |
| 58b2d36(2026-09-04,2.0.81) | HeaderSlotRenderer 銷毀時移除監聽 | 修正 | R08 |
| 9ce2e47(2026-09-05,2.0.83) | 新增 opt.kpCellFormat;slot props 增加 valueFormatted | 新增 | R06、R07 |
| d91f842(2026-09-16,2.0.87) | no-border 欄之子控制項取得焦點時不再顯示焦點框 | 修正 | R09 |
| 673d2b3(2026-09-16,2.0.88) | showKeys 新增 opt.applyOrder(預設 true,行為不變);改為只傳最小欄位狀態 | 新增、修正 | R11 |
| 940696a(2026-09-24,2.1.4) | uploadData 取消選檔改為 reject { msg: 'no file' }(原拋 TypeError) | 修正 | R17 |
| ef9df5a(2026-10-06,未發布) | 下載:表頭與數據同源(原過濾下載會錯位);disp 欄序依畫面含固定欄,getDisplayDataKeys、getDisplayData 隨之改變;keys 掛鉤回 [] 或非陣列由還原全部欄位改為拋錯;無可下載欄位、掛鉤回 Promise 或形狀不符改為同步拋錯且不產檔(原只出表頭、產空白檔或不產檔而無訊號);null 由字串 'null' 改為空白;掛鉤加回之隱藏欄有值;格式化函數之 row 改為完整來源列;取出值深複製;useHead 無對應之鍵退回 key;fileName 無副檔名補 .xlsx;銷毀後 disp 拋 grid is not available(原為 TypeError);移除未載於文件之 methods.formatDataByKpCellFormat | 破壞性 | R02、R12–R16 |
| 工作樹(未提交,2026-10-06) | 上傳:beforeUpload 回傳不合約定、無可寫入之列、欄名全不吻合、全部空白,由清空表格或寫入空白列並 resolve 改為 reject 且不寫入;thenable 可用;選檔失敗包成 { msg: 'can not read file' };分頁不存在之 err 改為說明字串(原為 TypeError);新 err 加前綴 | 破壞性 | R02、R17 |
| 工作樹(未提交,2026-10-06) | 選項無效改為預設並於 console 提示:下載之掛鉤非函數、sheetName 不合法原為拋錯(ef9df5a);上傳之 opt 為 null 原 reject TypeError、opt 為字串原靜默取代;uploadMode、parseSheetInd、beforeUpload 無效原為靜默退回 | 可見行為 | R01 |
| 工作樹(未提交,2026-10-06) | 相依 wsemi 升為 ^1.9.10(hucre 1.2.0):上傳之日期儲存格讀為 'YYYY-MM-DDTHH:mm:ss.SSS'(1.9.9 為 '') | 可見行為(相依) | 第 6 節 #3 |
| 工作樹(未提交,2026-10-07) | 過濾:有關閉過濾之欄(kpHeadFilter、defHeadFilter)之表,getFilters 由永不結束改為結束,opt.filterChange 由完全不觸發改為於掛載、filterall 與表頭過濾變更時觸發(w-table-vue 之「下載過濾後數據」鈕因此可出現);clearHeadFilterAll 於有生效過濾時由觸發 2 次改為 1 次;opt 換成 keys 內容相同之新陣列時不再多發 1 次 from filterall 之事件;掛載之事件改於 gridReady 之前發出(回呼內可取得數據);flts 為觸發後下一個更新週期之狀態、依觸發順序發出 | 破壞性、可見行為 | R20 |
| 工作樹(未提交,2026-10-07) | 表格不可用(元件銷毀後,或呼叫端經 getApi 銷毀 ag-grid):showKeys、getDisplayDataKeys、getDisplayData、getNowData、pasteText 由原生 TypeError 或空結果改為拋 `grid is not available`;setHeadFilter、clearHeadFilter、clearHeadFilterAll、getFilters 由 reject TypeError、靜默或回 [] 改為 reject 同訊息(await 期間銷毀亦然);downloadDisplayData 於 ag-grid 已銷毀時由 `no downloadable keys` 改為 `grid is not available`;refresh、fitColumns、固定列不再印 TypeError 或 ag-grid 警告;銷毀後不再發 filterChange | 破壞性、可見行為 | R19 |
| 工作樹(未提交,2026-10-07) | showKeys:keys 非陣列或含非字串、空字串之元素時拋錯且不改欄位(原為全部隱藏、略過或 ag-grid 原生 TypeError);opt、applyOrder 無效時於 console 提示 | 破壞性、可見行為 | R01、R02、R11 |
| 工作樹(未提交,2026-10-07) | getDisplayData、getNowData 對恰 1 列 {}(含過濾後恰剩 1 列)由 [] 改為 1 列空白列;opt.rowDragEnd、rowDragLeave 收到之 rows 隨之改變 | 可見行為 | R04 |
| 工作樹(未提交,2026-10-07) | 下載:分頁名改以 UTF-16 碼元計長度並須為字串原始值(16 個表情符號、new String() 由不產檔而無訊號改為 'data' 並提示);最終二維陣列含表頭超過 1048576 列或任一列超過 16384 欄改為同步拋錯(原為產出讀不回之檔,或不產檔而無訊號);寫檔失敗改以 `can not write excel file` 前綴記錄 | 破壞性、可見行為 | R03、R15、R16 |
| 工作樹(未提交,2026-10-07) | 元件 prop opt:有給予而非非空物件時提示表格不更新(原靜默);opt.keys、opt.rows 無效之訊息改為 `[w-aggrid-vue] opt.keys is invalid, ...`(原 'invalid opt.keys') | 可見行為 | R01、R03 |
| 工作樹(未提交,2026-10-20) | 標頭容器被程式或瀏覽器單獨捲動(Playwright locator.click 點只露出一部分之欄名、呼叫端對標頭內元素 scrollIntoView 或 focus())後,資料區跟上標頭之位置,欄名不再對到相鄰欄之資料(原標頭單獨位移直到使用者再捲動);真滑鼠點擊、鍵盤導覽、滾輪捲動之行為不變 | 修正 | R21 |
| 工作樹(未提交,2026-10-28) | 貼上(Ctrl+V、pasteText)對 `opt.kpCellEditable` 之函數型值逐儲存格求值(原以真值判斷,函數恆為真,唯讀列仍被寫入);非布林非函數之真值(如 `1`)原會寫入,改為同 ag-grid 視為不可編輯;函數拋錯時該儲存格略過並於 console 說明一次(原無此情形);判斷於寫入前全部完成;filterall 生效時貼上寫入畫面上被判斷之那一列(原寫入 `vo.rows[node.id]`,即畫面以外之列).布林值行為不變 | 修正、可見行為 | R22 |
| 工作樹(未提交,2026-10-28 agv-run03) | 列拖曳排序(kpRowDrag)後寫回 `opt.rows` 保留各列全部欄位(原只留 `opt.keys` 之欄位,不在 keys 內之欄位如供 editable 函數判斷之旗標隨之消失,使唯讀列變可編輯);`opt.rows` 內之列物件為 ag-grid 之原列物件(依新列序),不再是提取後之新物件(缺少某 key 之列不再被補成 `''`,物件身分與原列相同);回呼 `rowDragEnd/Leave/Change` 之 `rows` 引數仍為依 keys 提取者(不變,但為副本:在回呼內就地修改 `rows` 不再影響寫回之 `opt.rows`;修改 `row` 現會改到 `opt.rows` 內之同一列物件) | 修正、可見行為(資料遺失) | R23 |
| 工作樹(未提交,2026-10-30 agv-run01) | **過濾成 0 筆之覆蓋層預設開啟(可見行為變更)**:`opt.rows` 非空而顯示列數為 0 時,①表頭過濾使然:原只剩表頭與空白,現顯示「無符合過濾條件之資料」(en `No Rows Match The Filter`、zh-cn「无符合过滤条件的数据」)覆蓋層;②filterall 使然:原顯示「無資料可顯示」(`noRowsToShow`),現改顯示過濾 0 筆文字.`opt.showOverlayWhenFilteredEmpty=false` 恢復舊行為.顯示列回到 > 0 即隱藏;不蓋掉宿主顯示之載入中覆蓋層.另新增 `opt.localeText`(覆寫表格文字之字典,先查覆寫再走內建,未給時行為不變).截圖或測試若拍到過濾成 0 筆之表會與舊版不同(本套件無此類標準圖).對外說明於範例頁 localeText、showOverlayWhenFilteredEmpty 之說明文字與 JSDoc(2026-10-30 agv-run02;README 不改,R18) | 新增、可見行為 | R24、R25 |

| 工作樹(未提交,2026-11-01 agg31) | 元件根節點新增 DOM 屬性 `state`(`showing` → `shown`,淡入 0.5 秒結束後為 shown;不改外觀與淡入時間、既有 API 與事件);**可見行為**:表格建立後淡入期間若根節點尺寸改變(寬或高差 > 1px),淡入結束且尺寸穩定(0.2 秒)後自動 `api.refreshCells({ force: true })` 一次(使淡入期間補繪之儲存格字形像素固定;自訂 cell-render slot 之儲存格被重建一次);淡入期間尺寸未改變者不重繪.新增範例頁 `state`(選單群組 `dom`) | 新增、可見行為 | R26 |
| 工作樹(未提交,2026-11-02 ag284) | **可見行為(版面)**:捲軸寬為 0 之環境(無頭瀏覽器、浮動捲軸之瀏覽器)下,有橫向捲動之表格,橫向隱形捲軸由疊在資料區底部 16px 之上改為占位排列,**資料區高度少 16px**(同有實體捲軸時之版面);捲到最下時最後一列不再被橫向捲軸蓋住,儲存格內按鈕可點.無橫向捲動者、有實體捲軸之瀏覽器、直向隱形捲軸(仍疊在資料區右緣 16px,第 6 節 #26)不變.使用端以無頭瀏覽器產製之 e2e 標準圖,凡拍到有橫向捲軸之表格者,底部列位置改變,升版後須重產(本套件無標準圖) | 修正、可見行為 | R27 |
| 工作樹(未提交,2026-11-19 agv492i) | 相依 wsemi 升為 ^1.9.69(判斷函數只收原始值,包裝物件判為 false):下載 `sheetName` 為 `new String(...)` 時仍改用 'data' 並於 console 提示(不變),**提示中之無效值由 `boxed` 改為 `[object String]`**(依型態表示,同陣列、布林等非原始值);非字串原始值(`5`、`{}`、`null`)之處置不變 | 可見行為(相依) | R01、R16 |
| 工作樹(未提交,2026-11-24 tag1) | **可見行為(console 輸出,R28)**:①本套件於 console 輸出之診斷訊息預設不再印使用端給予之值與錯誤訊息原文、堆疊:無效選項之提示由 `invalid <鍵>[<值>]` 改為 `invalid <鍵>` 加 `{ valueShape: '(string)' }`(型別、長度、鍵名之形狀),寫檔失敗與 fitColumns、triggerFilterChange、finishFade 之 catch 由印出錯誤本體改為 `{ errType, errCode? }`,貼上時 kpCellEditable 函數拋錯由 `kpCellEditable[<欄>] threw…: <訊息原文>` 改為 `kpCellEditable threw…` 加 `{ colKey, errType }`;②新增公開選項 `opt.logDetail`(true 時 console 改印遮罩後之細節)與 `opt.funLog`(函數時全部輸出只交給它,`() => {}` 即關閉);③已移除鍵之警告由 `console.warn` 改為 `console.log`(經 wsemi getDiag 之單一出口,其 level 無 warn);功能、畫面、無效選項之處置(用預設)、error 與 reject 值皆不變;依賴 console 文字之使用端日誌過濾須隨之調整(列表見報告) | 可見行為、新增 | R28、R01、R03、R10、R22 |
| 工作樹(未提交,2026-12-15 ag157) | **可見行為(列拖曳與置頂/置底列)**:①`filterall` 非空字串時關閉列拖曳(拖曳把手隱藏,清空後恢復;原仍可拖曳且寫回只含過濾後之子集而使 `opt.rows` 遺失被隱藏之列);拖曳開始後、放開前 `filterall` 才變為非空者,放開時仍觸發 `rowDragEnd`/`rowDragLeave`,但不寫回 `opt.rows`、不觸發 `rowDragChange`;②列拖曳寫回後、觸發 `rowDragChange` 之前,元件內部 rows 與 `opt.rows` 為同一新陣列(原內部 rows 待 Vue 下一次更新才跟上),回呼內同步呼叫 `pasteText` 不再把列序覆寫回舊序、`downloadData` 得新列序;③置頂/置底列於換 opt、換 `opt.rows`、就地改 `opt.rows`、貼上、上傳、列拖曳、換產生函數時一律依當下表內全部數據重算(原只於表格就緒與儲存格編輯〔僅置底〕重算),儲存格編輯時置頂亦重算;產生函數改為 null 時清除置頂/置底列;**新增之產生函數呼叫**:使用端之 `genRowsPinnTop`/`genRowsPinnBottom` 於上列途徑多被呼叫(每次改變各一次),產生函數須無副作用或可重複呼叫 | 修正、可見行為 | R23、R29 |
| 工作樹(未提交,2026-11-26 oag492k) | **可見行為(console 輸出,R28 規則 5;相依 wsemi 1.9.79)**:下載寫檔失敗(mat 掛鉤之儲存格為寫檔器無法寫出之物件等)時,console 由兩則(wsemi 預設自行輸出 `[wsemi downloadExcelFileFromData] can not convert workbook to Excel` 加 `{ errType }`,加本套件一則 `{ errType: 'string' }`)改為**只有本套件一則** `can not write excel file` 加 `{ errType: '<寫檔器原生錯誤之型別>' }`(如 `TypeError`);`opt.logDetail` 時細節為寫檔器原生錯誤之遮罩副本(同修前,含原因),`opt.funLog` 之細節同;**使用端之 `funLog` 不再收到 wsemi 之那一則**(本就不經使用端 funLog);功能、error 與 reject 值不變 | 修正、可見行為(相依) | R28 規則 5、R16、第 6 節 #27 |
| 晚於 2.1.102 | **可見行為(儲存格文字)**:預設呈現之儲存格與 cell-render slot 之後備文字,NaN 由 'null' 改為 'NaN'(與下載檔一致);無法轉為 JSON 字串者(函數、Symbol、toJSON 回 undefined)之文字化結果由 undefined 改為 '' | 修正、可見行為 | R06 |

## 9. 候選規則與待裁示(未裁示,僅記錄)

- (已定案移出:e2e-pasteText(PT1–PT4)之 act 為宿主按鈕呼叫公開方法 → 2026-10-28 agv-run03 兩者皆做:PT1–PT4 改真滑鼠單擊 + 真鍵盤 Ctrl+V,程式契約正名 api-pasteText PA1–PA4,7.5 之偏離已解除.)
- (已定案移出:filterall 時列拖曳之 `opt.rows` 僅剩顯示子集〔第 6 節 #21〕→ 2026-12-15 ag157 依主控派工改為 filterall 生效時關閉列拖曳並守門寫回,不需決定隱藏列之放置規則,見 R23 規則 5、6.)
- **evPaste 取 `event.clipboardData` 而非參數 `e`**(既有,2026-10-28 提出):mounted 內 `vo.evPaste = (e) => { let clipboardData = event.clipboardData || ... }` 讀的是全域 `event`(window.event),瀏覽器皆可用,但寫法易誤讀;不影響行為,本輪不改.
- **位置參數是否比照 R01**:setHeadFilter 之 type 誤植(如 'containz')時 ag-grid 靜默改用預設並套用;setHeadFilter、clearHeadFilter 之 key 為物件或 null 時靜默結束;皆不拋原生錯誤.type 之有效值依該欄過濾器類型(文字、數值、日期)而異,若比照須逐類型列出有效值.(2026-10-07 複審提出,本次維持現況)
- **標準圖**:渲染類之格是否加 pixel 補強層(第 7.4 節),須使用者逐張審圖.
- **帳本盤點之自動化**:以 unit 測試重跑各條盤點指令並斷言命中數與帳本相同(2026-10-07 複審提出);須先把命中數改為機器可讀,暫不採.
- (已定案移出:元件銷毀後呼叫需 grid API 之方法 → R19,2026-10-07.)
- (已定案移出:uploadData 是否需「略過不可編輯欄」之選項 → 維持不受 `kpCellEditable` 約束,JSDoc 已載,主控 2026-10-28 裁示.)
