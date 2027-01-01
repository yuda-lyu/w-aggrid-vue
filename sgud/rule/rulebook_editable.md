# 規則帳本:寫入路徑之可編輯判斷與貼上文字之解析

本檔由 `rulebook_rows.md` 於 2026-12-30 續拆(只搬移,標題與內容不變),索引見 `rulebook.md`.內文之「本檔」「上節」「下表」等為拆分前之說法.

### R22 元件自寫之資料寫入路徑一律經 isCellEditable 判斷,語意同 ag-grid 之 colDef.editable

- **成因(2026-10-28,Gitea issue #13,w-web-perm 提出)**:`opt.kpCellEditable[key]` 原樣指給 `colDef.editable`(F:1947),ag-grid 原生入口(雙擊、F2、鍵入)皆依 `column.isCellEditable(rowNode)` 判斷,傳入函數即可逐列唯讀.元件自寫之貼上(Ctrl+V → agCellKeyDown → pasteText)原本把各欄 `colDef.editable` 存成表、以真值判斷,函數恆為真值 → 唯讀列上貼上仍寫入(修前 HEAD:pasteText 之 `kpEditable[v.field] = v.editable`、`if (!kpEditable[trueColKey])`).
- **規則**:
  1. `kpCellEditable` 之值型態同 ag-grid `colDef.editable`:布林值(整欄)、函數 `(params) => boolean`(逐儲存格求值,`params` 為 EditableCallbackParams:node、data、column、colDef、api、columnApi、context);其他型態(非布林非函數,如 `1`、`'yes'`)ag-grid 視為不可編輯(`Column.isColumnFunc` 僅認布林與函數),貼上同之.
  2. 元件自寫、不經 ag-grid 編輯器而直接寫入資料列之儲存格路徑,寫入前一律經模組層 `isCellEditable(column, node, onError)`;不得另存 editable 表、不得以真值判斷、不得自行讀 `colDef.editable`.
  3. `isCellEditable` 委由 ag-grid 之 `column.isCellEditable(node)`(與 ag-grid 自身入口同一個判斷,升版時語意隨 ag-grid),回傳依真假(`!!`);**函數拋錯 → 視為不可編輯並回 false,拋錯交 `onError` 通報,不使整批寫入失敗;通報本身再拋錯(拋出之值無法轉字串)亦不外傳**(外審 terra 指出,PT18).editable 函數須無副作用(ag-grid 亦同要求).
  4. pasteText 之處置:逐儲存格判斷(`column` 為 `getAllGridColumns()` 之 Column、`node` 為 `forEachNodeAfterFilterAndSort` 之畫面列節點,故排序、表頭過濾後仍依畫面列);唯讀者略過,**欄位索引照常遞增**(起點格唯讀亦然);**判斷於寫入前全部完成**(先收集 `writes`,迴圈結束後才寫,同次貼上先寫入之儲存格不影響後面儲存格之判斷,與欄/列迴圈順序無關);**寫入落在被判斷之 `node.data`**,不以 `node.id` 索引 `vo.rows`(filterall 生效時 rowData 為過濾後之子集,`node.id` 為子集索引,與 `vo.rows` 索引不同——修前 `rows[node.id]` 會寫到畫面以外之列,使逐列唯讀亦可被繞過);函數拋錯時同一次貼上同一欄於 console 說明一次:`[w-aggrid-vue] pasteText: kpCellEditable[<key>] threw, the cell is treated as not editable: <錯誤訊息>`(R03 前綴).
  5. 布林值行為不變:`true` 全欄寫入、`false`/未給(`undefined`)整欄略過.
  6. **colId 與 field 不同之欄不貼上**(`opt.keys` 重複時 ag-grid 以 `<key>_1` 為第二欄之 colId,其讀取之 field 仍為 `<key>`;寫入以 colId 為資料鍵,會新增 `<key>_1` 屬性或覆蓋他欄):`kpColumn` 只收 `colDef.field === colId` 者,其餘 `continue`(欄位索引照常遞增).同修前之實際行為(修前以 field 建表,colId 查不到而略過);首版修正曾誤改為依該欄判斷並寫入 `<key>_1`(外審 terra 指出,PT17).**晚於 2.1.108**:改以 Column 物件逐欄處理,`opt.keys` 重複時只貼該 key 之第一欄(`findColumns(key)` 之第一欄不是該欄者 `continue`),結果同前;與物件內建成員同名之 key(colId 為 `<key>_1` 而不重複)照常貼上(R32,`e2e-ownKeys` 之 OK4).
- **單一擁有者**:F 模組層 `isCellEditable`(234)(pasteText 內另有 `onEditableError` 負責通報、重複 key 之篩選用迴圈外建妥之 `findColumns`(R32 規則 6),不另作可否編輯之判斷).
- **盤點**:
  - 寫入站點:`git grep -nE "applyTransaction\(|setDataValue\(|\.setData\(|setRowData\(|setGridOption\('rowData'|set\(vo, .opt\.rows.|\.data\[[^]]+\] *=|rows\[[^]]+\]\[[^]]+\] *=" -- src/components/WAggridVue.vue`(晚於 2.1.108 為 4 筆,pasteText 寫入改為 `setRowValue(node.data, ...)`〔R32〕而不命中,另以 `git grep -n 'setRowValue(' -- src/components` 盤點;原為 5 筆:1081 triggerRowDragChange、1837 pasteText 寫入、1842 pasteText applyTransaction、1846 pasteText set、3206 uploadData;2026-10-28 agv-run03 工作樹;出現表外之命中,或 `setDataValue`、`setData(`、`rows[..][..] =` 命中,須先補列站點並給狀態)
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

### R30 貼上文字之解析與各列之欄數

- **成因**:原 `parseText` 先對全文 `trim`,再以 wsemi `sep`(逐段去頭尾空白並捨棄空段)取列,`\t` 亦屬空白,故①任一列之首欄空白者整列左移、列尾空白者該欄不變更;②空白列被捨棄,其後各列上移;③含換行之儲存格(試算表以引號包住)被拆成多列並留下引號.`pasteText` 另以首列之欄數為全部列之欄數,較長之列被截、較短之列寫入 `undefined`.空白列與空白儲存格在試算表之複製內容中是正常資料,不是雜訊.
- **規則**:
  1. 剪貼簿文字只經 `src/js/parsePasteText.mjs` 轉為二維陣列,他處不得自行以 `trim`、`sep`、`split` 解析表格文字.
  2. 解析(各格之輸入與應然見 `test/unit-parsePasteText.test.mjs`):列分隔 `\r\n`、`\n`、`\r`,欄分隔 `\t`;全文起首之 U+FEFF 去除;結尾恰一個列分隔不算一列,其餘空白列為 `['']`;不去空白;以 `"` 起首、有成對之結尾 `"`(緊接分隔或全文結尾)且引號內含分隔者去外層引號並還原 `""`,其餘照原文;非字串與空字串為 `[]`.
  3. 寫入:欄數上限取各列之最大欄數,逐列只寫該列有給予之欄,其餘不動(不寫入 `undefined` 或空字串);空白儲存格寫入 `''`.整列空白者只有一個空白儲存格,只清除起點欄:試算表複製多欄之空白列時該列仍有 `\t`,各欄皆會清除;沒有 `\t` 之空行無從得知來源之欄數.沒有可寫入之儲存格(`writes` 為空)即返回,不呼叫 `applyTransaction`、不設 `opt.rows`.鍵盤貼上取用 `dataPasted` 後即清空,未收到 paste 事件之 Ctrl+V 不貼上前一次之內容.
  4. 寫入之值一律為字串,不依欄位原值之型別轉換(與改前相同,見下表).
  5. 解析為單次走訪:引號儲存格之掃描於第一個單獨之 `"` 即停止,各格之掃描範圍不重疊到平方級(PP48、PP49 以 10 萬列 × 10 欄與各種引號起首之輸入驗).
- **盤點**:`git grep -nE "\b(trim|sep|split)\(" -- src/components src/js`(命中 0;出現即核對是否為解析表格文字).
- **表格文字之入口全集**:

| 入口 | 文字解析 | 狀態 |
|---|---|---|
| 鍵盤 Ctrl+V(`agCellKeyDown` → `pasteText`) | `parsePasteText` | 已套 |
| 公開方法 `pasteText` | 同上 | 已套 |
| `uploadData`(Excel 檔) | 無;由 wsemi `getDataFromExcelFileU8Arr` 讀儲存格 | 範圍外(整列皆無值之列略過,見 R17) |
| 拖入檔案或文字 | 元件無此功能 | 不適用 |
| ag-grid 編輯器開啟中之瀏覽器原生貼上 | 無;整段文字進輸入框,其後由 `pasteText` 覆寫(第 6 節 #19) | 範圍外 |

- **各型別欄位之寫入(改前改後相同)**:

| 欄位原值 | 編輯器 | 貼上 `'5'` | 貼上空白儲存格 |
|---|---|---|---|
| 文字 | 文字 | `'5'` | `''` |
| 數值 | 數值 | `'5'`(字串) | `''` |
| `Date` 物件 | 日期 | `'5'`(字串) | `''` |
| 日期字串 | 日期 | `'5'` | `''` |
| 布林(ag-grid 推斷為勾選) | 勾選 | `'5'`(字串) | `''` |
| 物件 | 物件 | `'5'`(字串) | `''` |

  元件沒有下拉選單型別之欄位;`kpHeadCheckBox` 為列之選取方塊,不是資料.改前空白儲存格位於列首、列尾或整列空白時不會寫入(即本條所修),位於兩個有值儲存格之間者改前即寫入 `''`.
- **測試**:`test/unit-parsePasteText.test.mjs`(PP1–PP50)、`test/e2e-pasteText.test.mjs`(PT19–PT27,真鍵盤 Ctrl+V,驗畫面、`opt.rows` 與 `rowsChange` 最後一次送出之值).
