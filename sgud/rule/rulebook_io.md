# 規則帳本:下載、上傳與範例

本檔為 `rulebook.md` 之分冊(2026-12-26 起,只搬移),總說明與〈分冊索引〉見該檔.內文之「本檔」「上節」「下表」等為拆分前之說法,所引之條號與節依〈分冊索引〉找到所在之檔.

## 3. 下載

### R12 兩個下載方法共用 downloadCore

- **規則**:downloadData、downloadDisplayData 只負責取定欄位 keys 與來源列 rows(disp 於執行任何掛鉤前取定),其餘流程只在模組層 `downloadCore(vo, name, keys, rows, opt)`.downloadCore 不放 methods(不經 $refs 外露)、不呼叫 grid API(downloadData 可於表格就緒前呼叫);寫檔只此一處.處理順序:keys → funGetKeysHook → 依 keys 由來源列取值並格式化 → funGetLtdtHook → 轉二維並加表頭 → funGetMatHook → Excel 上限檢查(R15)→ 觸發下載 → 同步回傳二維陣列.
- **單一擁有者**:downloadCore(223).
- **盤點**:`git grep -nE 'downloadCore\(|downloadExcelFileFromData\(' -- src/components/WAggridVue.vue`(4 筆:定義 223、寫檔 409、呼叫 2807 與 2832)
- **站點**:兩個方法皆已套.
- **測試**:`test/e2e-download-matrix.test.mjs`(27 格)、`test/e2e-download-extended.test.mjs`(108 格)、`test/e2e-examples-download.test.mjs` 之 EXD1–EXD3.
- **來源**:2026-10-06 下載複審 Q7、R15、R19、R20.

### R13 下載與顯示數據之欄位與列來源

- **規則**:
  - downloadData:keys 為 vo.keys(opt.keys 順序,含隱藏欄),rows 為 vo.rows(全部列,不受表頭過濾、filterall、排序影響).
  - downloadDisplayData、getDisplayData:keys 為 `getDisplayDataKeys()`,即 `getAllDisplayedColumns()` 各欄之 `colDef.field`(晚於 2.1.108;原為 colId,鍵重複之第二欄得 `<key>_1`;畫面欄序:左固定、中間、右固定,含拖曳後之順序);rows 為 `forEachNodeAfterFilterAndSort` 之 node.data.
  - 兩者皆不含置頂、置底列.畫面欄序不得用 getColumnState(其順序不反映固定欄位置).
- **單一擁有者**:getDisplayDataKeys(2659).
- **盤點**:`git grep -nE '^[^/]*(getAllDisplayedColumns|getAllGridColumns|getColumnState|forEachNodeAfterFilterAndSort|forEachNode)\(' -- src/components/WAggridVue.vue`(9 筆;下表行號為 2026-10-07 之值,以函式名定位)
- **站點**:

| 行 | 位置 | 狀態 |
|---|---|---|
| — | showKeys(記錄套用後各欄之顯示與欄序,R35)、`genFindColumnsByApi`(由 key 找欄,用 `getColumns`,R32) | 範圍外:非下載與顯示數據 |
| 2668 | getDisplayDataKeys | 已套 |
| 2688 | getDisplayData | 已套 |
| 2803 | downloadDisplayData | 已套 |
| 2711 | getNowData(forEachNode,鍵為 vo.keys) | 範圍外:取全部列,非畫面欄序 |
| 592 | HeaderSlotRenderer 數排序欄數 | 範圍外:只計數,與欄序無關 |
| 1597 起 | pasteText(列序 forEachNodeAfterFilterAndSort;欄序 getAllGridColumns,略過隱藏欄與不可編輯儲存格〔逐儲存格 isCellEditable,見 R22〕;固定欄另分區、只貼固定欄;鍵盤貼上為 Ctrl+V 或 Cmd+V〔同時按 Alt 或 Shift 者維持原處置〕,`evPaste` 讀參數 `e`,且只採用事件路徑上最近之表格根元素為本元件者,頁面他處與儲存格內巢狀表格之貼上不寫 `vo.dataPasted`) | 已驗:一般、排序後、隱藏欄、不可編輯欄(e2e-pasteText PT1–PT4 真滑鼠單擊 + 真鍵盤 Ctrl+V;api-pasteText PA1–PA4 宿主呼叫公開方法之契約)、起點列 `showRowIndNow`(收非負整數或整數字串並先轉為數值,其餘不貼上;PA11、PA12)、函數型 editable 與真鍵盤 Ctrl+V(e2e-pasteEditable PT5–PT18)、文字之解析與各列欄數(R30,e2e-pasteText PT19–PT27);貼上之發生處與 Cmd+V(e2e-pasteUploadSync PS1–PS4);**未驗**:固定欄之貼上規則 |

- **測試**:P_pinnedLeft_disp、P_pinnedLeft_raw、P_moved_disp、Q_sort_disp、Q_sort_raw、Q_filterall_disp、Q_filterall_raw、Q_pinnedRows_disp、Q_pinnedRows_raw、Q_filteredToZero_disp、H_addHidden、H_hiddenOnly、H_allHiddenAdd、D_hideViaHook、G_getDisplayData_pinned、G_getDisplayData_plain、G_keys_pinned、N_preReady_disp、N_preReady_raw、N_destroyed_raw、X3、K_displayExcludeHidden;pasteText PT1–PT4(e2e-pasteText)、PA1–PA4、PA11、PA12(api-pasteText).
- **來源**:2026-10-06 下載複審 R1、R9、R14、R24.

### R14 下載之值:提取、格式化與正規化

- **規則**:
  1. 依 useKeys 由來源列以 `getRowValue`(R32)取原值,寫入新列用 `setRowValue`;useFormat 時以 `(原值, key, 完整來源列, null)` 呼叫格式化函數,回傳非 null、undefined 才採用;仍為 undefined 者為 ''.
  2. 取出之值 cloneDeep 後寫入新列物件,掛鉤改寫巢狀值不影響表格數據.
  3. funGetLtdtHook 之後另建列物件,把 useKeys 欄之 null 轉為 ''(畫面亦顯示空白);掛鉤收到的仍是原值.
  4. 表頭一律 map 為新陣列,不與 useKeys 或呼叫端之陣列同址;useHead 時取 kpHead,無對應者退回 key.
  5. 其餘值依 wsemi ltdtkeys2mat 轉換(wsemi 1.9.61 起,下載檔之文字表示):布林為 'true'、'false',物件與陣列為鍵排序後之 JSON 字串,NaN 為 'NaN'、Infinity 為 'Infinity'、-Infinity 為 '-Infinity',Date 為不帶引號之 ISO 字串(如 `2026-01-02T00:00:00.000Z`),函數視為 null(第 6 節 #2).本套件先把 useKeys 欄之 null 轉為空白(第 3 點),故 wsemi 之 null ⇒ 'null' 不會出現在下載檔;undefined 亦為空白.1.9.60 以前為 NaN ⇒ 'null'、Infinity ⇒ 空白、Date ⇒ 帶引號之 JSON 字串,已不適用.
- **單一擁有者**:downloadCore(320–377).
- **盤點**:`git grep -nE 'cloneDeep\(v\)|isnull\(getRowValue\(t, key\)\)|let heads = map|getOwn\(vo\.kpHead,' -- src/components/WAggridVue.vue`(4 筆)
- **站點**:皆在 downloadCore,已套.
- **測試**:V_types_raw、V_types_disp、R_nestedRaw、R_nestedDisp、R_constKeys1、R_constKeys2、R_constKeysDisp1、R_constKeysDisp2、L_keysAlias、R_retMutate、K_unknown、K_unknownHead、K_dup、K_permute_disp、K_permute_raw、D1、D1b、D1c、D7、E_displayNoRows、W_wtable_emptyHead.
- **來源**:2026-10-06 下載複審 R2、R7、R10、R11、R12.

### R15 三個下載掛鉤之回傳契約;最終二維陣列之 Excel 上限

- **規則**:皆須同步回傳.回傳 Promise 時先以 wsemi `pm2resolve(() => r)()` 接手其 rejection(避免未處理之 rejection),再拋 `<掛鉤名> must return synchronously, Promise is not supported`.
  - funGetKeysHook:陣列,元素為非空字串或有限之數字,不符者拋 `... must return an array of non-empty strings or finite numbers`;通過後另存快照.非有限之數字(Infinity)拒絕:wsemi `ltdtkeys2mat` 於各列略去該欄而表頭不略,其後各欄錯位.結果為空陣列時拋 `no downloadable keys`,不還原為全部欄位.
  - funGetLtdtHook:陣列,各列為非空物件(iseobj),錯誤訊息指出列索引;回傳 [] 合法(只輸出表頭).
  - funGetMatHook:二維陣列(外層為陣列且每列為陣列),至少一列非空.其儲存格值原樣交給寫檔器,套件不偵測、不轉換(同 R07 對呼叫端函數回傳值之裁示);寫檔器之轉換與失敗見第 6 節 #1、#10.
  - 無數據列時只輸出表頭 1 列,不得改(w-table-vue 以此提供表頭範本下載).
  - **Excel 上限**:於 funGetMatHook 段之後(無掛鉤時亦然)以最終二維陣列檢查:含表頭超過 1048576 列拋 `too many rows, Excel allows at most 1048576 rows including the header row`;任一列超過 16384 欄拋 `too many columns, Excel allows at most 16384 columns, invalid row[i]`.只在此一處檢查,不另於 useKeys 階段檢查(keys 超過而 mat 掛鉤裁窄者為合法輸出).理由:寫檔器雖皆會拒絕(欄索引逐格拒絕;列數自 wsemi 1.9.137 所用之 hucre 1.4.0 起亦拒絕,原為接受),但寫檔為非同步,其錯誤只能寫於 console,下載方法已回傳二維陣列而呼叫端無從得知;於此同步檢查者才能拋錯且不產檔.
- **單一擁有者**:downloadCore 內 `checkSync` 與各掛鉤之檢查段、上限檢查段.
- **盤點**:`git grep -nE 'checkSync\(|throw newError' -- src/components/WAggridVue.vue`(13 筆:checkSync 呼叫 3、throw 10)
- **站點**:三個掛鉤與上限檢查皆已套.
- **測試**:D2、D2b、D3、D4、D5、D6、X1、X2、L_emptyObj、L_emptyIntent、L_noRowsHookPass、M_empty、M_promise、K_asyncKeys、K_badElem、K_infElem、K_infElemDisp、K_numElem、K_emptyStr、K_rejected、L_rejected、M_rejected、L_mixedRows、L_singleEmpty、M_1d、M_ltdt、M_nullRow、M_emptyRows、M_oneBlankRow、W_wtable_singleCol;上限 C_keys16384、C_mat16384、C_rows1048576(上限照常產檔)、C_keys16385、C_keys16385_disp、C_mat16385、C_matRow1Wide、C_rows1048577、C_rows1048577_disp(拋錯)、C_keysWideMatTrim(不得誤擋);儲存格值 M_cellObject、M_cellStyleBad.
- **來源**:2026-10-06 下載複審 Q1、Q2、Q5、Q6、Q8、R4、R5、R6、R13;2026-10-07 三方複審(上限以最終二維陣列判定、列數上限可於瀏覽器觸發).

### R31 下載之各欄 Excel 格式以欄位 key 指定

- **規則**:`opt.kpColumnFormat`(欄位 key ⇒ Excel 格式代碼)於 funGetKeysHook 之後、其餘掛鉤之前,依 useKeys 排成陣列,交 wsemi `downloadExcelFileFromData` 之 `columnFormats`;格式之套用(整欄,含表頭與尚無資料之儲存格)只在 wsemi.
  - 以 key 而非欄序指定:下載之欄可由 funGetKeysHook 增刪調換,downloadDisplayData 另依畫面欄序,呼叫端無從得知位置.
  - 只取自有之鍵(`hasOwnProperty`):欄位 key 與內建成員同名(如 `constructor`)而未指定時,`haskey` 會誤取.
  - funGetMatHook 增刪或調換欄時不隨之調整(其輸出為任意二維陣列,無從對應欄位 key),由呼叫端自行負責.
  - 不改變寫出之值,亦不檢查格式代碼是否為 Excel 可接受者(同 wsemi).
  - `opt.kpColumnFormat` 本身同其他選項於呼叫時取定一次,其內各欄之值則於 funGetKeysHook 之後讀取:掛鉤就地改寫該物件者生效,於掛鉤內換成另一個物件者不生效.物件之存取器拋錯者照拋(同其他選項).
  - funGetMatHook 給予帶 `style` 鍵之儲存格者,該格以其 style 為準(寫檔器以單格樣式取代整欄樣式).
- **why**:無數據列時之下載供使用端填寫後上傳(R15).未指定格式之欄,使用者於 Excel 輸入 `1-3`、`0780809014`、`1.10` 會被轉為日期或數值,上傳後即非原文字;文字欄給 `'@'` 即維持原樣.
- **單一擁有者**:downloadCore 之 `columnFormats`.
- **盤點**:`git grep -n 'columnFormats' -- src/components/WAggridVue.vue`(5 筆,皆在 downloadCore)
- **站點**:downloadData、downloadDisplayData 皆經 downloadCore,已套.
- **測試**:CF_none、CF_raw、CF_disp_moved、CF_keysHook、CF_headOnly、CF_hookMutate、CF_objStr、CF_objNull、CF_valBad、CF_unusedBad(`e2e-download-extended`;格式以 `test/tools/readXlsxParts.mjs` 直接讀 OOXML 原文).

### R16 分頁名規則照抄 hucre;檔名一律以 .xlsx 結尾

- **規則**:downloadCore 之 sheetName 有效判準須與 wsemi 寫檔器 hucre 之 `validateSheetName` 完全一致;不符時用 'data' 並提示(R01).理由:hucre 拒絕時 wsemi 以 resolve 回 { error },同步介面無從得知,只能事前檢查.
- **檔名**:fileName 未以 `.xlsx` 結尾(不分大小寫)者補上 `.xlsx`,如 `v1.2` 為 `v1.2.xlsx`、`x.xls` 為 `x.xls.xlsx`、`A.XLSX` 不變;補上時不提示.原只在檔名不含「.」時補(至 2.1.109).測試:Fn_noExt、Fn_dot、Fn_xls、Fn_upper 與 `test/unit-vueFuns.test.mjs`.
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
     同名表頭於讀檔時改名(wsemi 1.9.137 起):第一欄用原名,其後為 `<名>_1`、`<名>_2`(與其他表頭同名者序號續增),故 keys 含該名者取第一欄之值;原為後者覆蓋前者.
  4. 套用 kpConvertKeysWhenUploadData 之鍵轉換;對照之值為 `null`、`undefined` 者該表頭名不轉換(R32 規則 9).
  5. beforeUpload:一律 `await`(同步陣列、Promise、thenable 皆可);回 undefined、非陣列、含非物件之列(`!isobj`,允許 {})→ `invalid beforeUpload return`(undefined 時 err 提示 missing return?,列錯誤指出索引).
  6. 寫入前檢查,須在 beforeUpload 之後(w-table-vue 之包裝於無有效數據時先 reject 其哨兵)、投影之前(投影後各列皆有 keys 之鍵,無從判斷原列有無值):0 列 → `no data`;無任一列有任一 keys 之值(`!isundefined(getRowValue(row, key))`,與 pickRowsByKeys 取值一致)→ `no matching keys`;全部列於 keys 之值皆為 ''、null、undefined → `no data`(0 與 false 為有值;個別空白列照寫).
  7. pickRowsByKeys(R04;讀取列之欄位值即拋錯者〔beforeUpload 所回傳之列以取值函數提供〕以該錯誤 reject,不寫入)→ replace 或 append(append 重建既有列物件)→ `set(vo, 'opt.rows', rows)` → 同步 `vo.rows` 為同一陣列並 `await $nextTick()`(晚於 2.1.108;使完成後立即呼叫之 pasteText、downloadDisplayData、uploadData 皆以新列為準,opt 未經 Vue 響應式處理者亦同)→ resolve 該陣列(即 opt.rows);其間元件已銷毀者照常 resolve.
  8. 不需表格(R19 刻意不套):元件銷毀後呼叫仍開窗、resolve 並寫入呼叫端之 opt.rows(與 downloadData 一致);開窗前不得加入表格狀態之檢查(違反第 1 步).
- **單一擁有者**:uploadData.
- **盤點**:`git grep -nE '^[^/]*(await |Promise\.reject\(|pickRowsByKeys\(rows|set\(vo, .opt\.rows)' -- src/components/WAggridVue.vue`,取 uploadData 範圍內之 18 筆核對順序:第一個 await 為選檔;12 個 reject 中 11 個在 pickRowsByKeys 之前,1 個緊接其後(取值拋錯);寫入在其後,末筆為寫入後之 `await $nextTick()`.範圍外之命中(其他方法之 await、pasteText 之寫入)不屬本條.
- **站點**:uploadData,已套.
- **多次呼叫**:前一次尚未選檔即再次呼叫者,各次獨立完成,依完成先後寫入(wsemi 1.9.132 之選檔函數各次用各自之元素);不加佇列.
- **測試**:`test/e2e-upload-matrix.test.mjs`(上傳 64 格,含取消選檔 C_cancel、同名表頭 R_dupHead)、`test/unit-rowsFrom.test.mjs` 之 RU10(對照之空值)、RU11(取值拋錯)、`test/e2e-pasteUploadSync.test.mjs` 之 PS5～PS9(完成當下之同步)、PS10(前一次尚未選檔即再次呼叫)、`test/e2e-examples-upload.test.mjs`(官方範例 8 情境)、E17(銷毀後上傳).
- **來源**:2026-10-06 上傳複審 Q1–Q4、Q8、R1–R4、R9–R11、R17、R18.

## 5. 範例與文件

### R18 範例即對外文件

- **規則**:對外文件為範例 `src/App<名稱>.vue`,建置為 `docs/examples/ex-<名稱>.html` 與 `test-html/ex-<名稱>.html`;README 不改(使用者指示;2026-10-30 agv-run01 曾依主控派工新增 README 兩節〔`opt.localeText`、過濾 0 筆覆蓋層與 Breaking changes〕,經主控裁定為派工之誤,agv-run02 已撤回,README 回到 agv-run01 之前之內容;其後 2026-12 之 README 共同格式定稿含〈定位〉〈何時用／不適用〉〈用法〉〈Breaking changes〉,晚於 2.1.103 起破壞性變更另寫於 README〈Breaking changes〉,其餘仍依本條).新選項、破壞性變更之對外說明並寫在範例頁之說明文字與 `WAggridVue.vue` 之 JSDoc(例:`AppLocaleText.vue`、`AppShowOverlayWhenFilteredEmpty.vue`).命名為 API 名之 camelCase(方法如 AppDownloadData、選項如 AppKpCellFormat),slot 範例以 Slot 為前綴(AppSlotCellRender),變體加後綴(AppShowKeysApplyOrder、AppUploadDataWithConvertKeys、AppSlotCellRenderAlign).新增或改名範例時,App.vue 之選單、v-if、import、components 四處一致.重產順序依 script.txt:gDistApp → gExtractHtml → gDocExams(gDistApp 會清空 docs/examples).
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
