# 規則帳本:資料寫回與置頂／置底列

本檔為 `rulebook.md` 之分冊(2026-12-26 起,只搬移),總說明與〈分冊索引〉見該檔.內文之「本檔」「上節」「下表」等為拆分前之說法,所引之條號與節依〈分冊索引〉找到所在之檔.

### R22 元件自寫之資料寫入路徑一律經 isCellEditable 判斷,語意同 ag-grid 之 colDef.editable

- **成因(2026-10-28,Gitea issue #13,w-web-perm 提出)**:`opt.kpCellEditable[key]` 原樣指給 `colDef.editable`(F:1947),ag-grid 原生入口(雙擊、F2、鍵入)皆依 `column.isCellEditable(rowNode)` 判斷,傳入函數即可逐列唯讀.元件自寫之貼上(Ctrl+V → agCellKeyDown → pasteText)原本把各欄 `colDef.editable` 存成表、以真值判斷,函數恆為真值 → 唯讀列上貼上仍寫入(修前 HEAD:pasteText 之 `kpEditable[v.field] = v.editable`、`if (!kpEditable[trueColKey])`).
- **規則**:
  1. `kpCellEditable` 之值型態同 ag-grid `colDef.editable`:布林值(整欄)、函數 `(params) => boolean`(逐儲存格求值,`params` 為 EditableCallbackParams:node、data、column、colDef、api、columnApi、context);其他型態(非布林非函數,如 `1`、`'yes'`)ag-grid 視為不可編輯(`Column.isColumnFunc` 僅認布林與函數),貼上同之.
  2. 元件自寫、不經 ag-grid 編輯器而直接寫入資料列之儲存格路徑,寫入前一律經模組層 `isCellEditable(column, node, onError)`;不得另存 editable 表、不得以真值判斷、不得自行讀 `colDef.editable`.
  3. `isCellEditable` 委由 ag-grid 之 `column.isCellEditable(node)`(與 ag-grid 自身入口同一個判斷,升版時語意隨 ag-grid),回傳依真假(`!!`);**函數拋錯 → 視為不可編輯並回 false,拋錯交 `onError` 通報,不使整批寫入失敗;通報本身再拋錯(拋出之值無法轉字串)亦不外傳**(外審 terra 指出,PT18).editable 函數須無副作用(ag-grid 亦同要求).
  4. pasteText 之處置:逐儲存格判斷(`column` 為 `getAllGridColumns()` 之 Column、`node` 為 `forEachNodeAfterFilterAndSort` 之畫面列節點,故排序、表頭過濾後仍依畫面列);唯讀者略過,**欄位索引照常遞增**(起點格唯讀亦然);**判斷於寫入前全部完成**(先收集 `writes`,迴圈結束後才寫,同次貼上先寫入之儲存格不影響後面儲存格之判斷,與欄/列迴圈順序無關);**寫入落在被判斷之 `node.data`**,不以 `node.id` 索引 `vo.rows`(filterall 生效時 rowData 為過濾後之子集,`node.id` 為子集索引,與 `vo.rows` 索引不同——修前 `rows[node.id]` 會寫到畫面以外之列,使逐列唯讀亦可被繞過);函數拋錯時同一次貼上同一欄於 console 說明一次:`[w-aggrid-vue] pasteText: kpCellEditable[<key>] threw, the cell is treated as not editable: <錯誤訊息>`(R03 前綴).
  5. 布林值行為不變:`true` 全欄寫入、`false`/未給(`undefined`)整欄略過.
  6. **colId 與 field 不同之欄不貼上**(`opt.keys` 重複時 ag-grid 以 `<key>_1` 為第二欄之 colId,其讀取之 field 仍為 `<key>`;寫入以 colId 為資料鍵,會新增 `<key>_1` 屬性或覆蓋他欄):`kpColumn` 只收 `colDef.field === colId` 者,其餘 `continue`(欄位索引照常遞增).同修前之實際行為(修前以 field 建表,colId 查不到而略過);首版修正曾誤改為依該欄判斷並寫入 `<key>_1`(外審 terra 指出,PT17).**晚於 2.1.108**:改以 Column 物件逐欄處理,`opt.keys` 重複時只貼該 key 之第一欄(`findColumn(api, key) !== column` 者 `continue`),結果同前;與物件內建成員同名之 key(colId 為 `<key>_1` 而不重複)照常貼上(R32,`e2e-ownKeys` 之 OK4).
- **單一擁有者**:F 模組層 `isCellEditable`(234)(pasteText 內另有 `onEditableError` 負責通報、重複 key 之篩選用 `findColumn`,不另作可否編輯之判斷).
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

### R23 元件寫回 opt.rows 時保留列之全部欄位(列拖曳、貼上);只有整表載入(uploadData)依 opt.keys 提取

- **成因(2026-10-28 agv-run03;agv-run02 報告遺留,實測於第 6 節原 #18)**:列拖曳排序(kpRowDrag)後 `triggerRowDragChange` 以 `set(vo, 'opt.rows', rows)` 寫回,`rows` 為 `getNowData()` 之結果(`pickRowsByKeys` 依 `opt.keys` 提取),故不在 keys 內之欄位(如供 `kpCellEditable` 函數判斷唯讀之旗標 `ro`)寫回後消失,其後 editable 判斷改變——被拖曳過之表格,唯讀列變成可編輯(資料遺失).
- **判定:缺陷,非設計**.證據:①JSDoc(`opt.rows`、`opt.kpRowDrag`)與 README 皆未宣告只留 keys,`opt.rows` 之定義為「各列為物件,內含各欄位 keys 之值」(未禁止多餘欄位);②ag-grid 原生列拖曳(`rowDragManaged`)只重排節點,資料物件不重建,應用端之列物件完整保留;③元件另一寫回 opt.rows 之路徑(pasteText)保留全欄(R22:寫入落在 `node.data`,`set(vo, 'opt.rows', vo.rows)`);④該提取為重用 `getNowData`(供回呼之 `rows` 引數)之副作用,註解(原 F:1069)之意圖只是「讓外面數據同步新列序」;⑤回呼 `rowDragEnd/Leave/Change` 之 `row` 引數為 `node.data`(完整列),`rows` 引數卻只含 keys,同一回呼內不一致.
- **規則**:
  1. 元件寫回 `opt.rows` 之路徑,除整表載入(uploadData:取代或附加,「寫入時只保留 opt.keys 之欄」已載於 JSDoc)外,一律寫回原列物件(`node.data`),不得依 `opt.keys` 提取、不得複製成新物件.
  2. 列拖曳:`getNodeRows(api)`(F 模組層,`forEachNode` 之 `node.data`,順序同 `getNowData`)取得 `rowsFull`,於 `agRowDragEnd`/`agRowDragLeave` **呼叫端回呼之前**取得(回呼可能已銷毀表格),傳給 `triggerRowDragChange` 之第 4 參數(2026-12-15 ag157b 起為 `(indFrom, indTo, row, rowsFull)`,原第 4 參數 `rows` 已不傳,寫回後之 `rows` 於內部重取,見規則 8);寫回之值為 `mergeRowDragRows(cur, rowsFull)`(以寫回當下之 `opt.rows` 為基準,只重排兩邊共有之列,見規則 8),**不再**是 `rowsFull` 本身.
  3. 回呼(`rowDragEnd`、`rowDragLeave`、`rowDragChange`)之 `rows` 引數維持 `getNowData()`(依 keys 提取之副本),`row` 為被拖曳之整列;行為不變,JSDoc(`opt.kpRowDrag`)已載.
  4. `indFrom === indTo`(原位放開)不寫回、不觸發 `rowDragChange`(既有行為,RD7 守護).
  5. **filterall 生效時關閉列拖曳**(原第 6 節 #21,2026-12-15 ag157 解除):`filterall` 含有效關鍵字(computed `hasFilterall`,與 `filterRows` 過濾數據同一判準,R33;2.1.108 以前為 `filterall !== ''`)時,template 以 `:suppressRowDrag="hasFilterall"` 綁給 ag-grid,拖曳把手隱藏、不可拖曳,清空後恢復.成因:`filterall` 生效時給 ag-grid 之 `rowData` 為過濾後之子集,`getNodeRows`(`forEachNode`)只含該子集,寫回會使 `opt.rows` 遺失被隱藏之列.綁定於執行期即時生效(ag-grid-community 31.3.4 `main.esm.mjs:16742` 之 `addManagedPropertyListener("suppressRowDrag")` → `workOutVisibility` `16748-16756`,`neverDisplayed = shouldPreventRowMove && !hasExternalDropZones || suppressRowDrag`);表頭過濾、排序、群組生效時 ag-grid 自行隱藏把手(`shouldPreventRowMove`,`18430-18444`,實測 RF4),元件不另處理.
  6. **寫回守門**:拖曳開始後、放開前 `filterall` 才變為非空者,ag-grid 之 `doManagedDrag` 只檢查 `shouldPreventRowMove`(`18497-18503`),不檢查 `suppressRowDrag`,故拖曳不被中止;`triggerRowDragChange` 開頭以 `hasFilterall` 守門,生效中不寫 `opt.rows`、不觸發 `rowDragChange`;`rowDragEnd`、`rowDragLeave` 照常於其前觸發(End 與 Leave 兩路徑皆守,RF2、RF3).**界線為終止回呼觸發當下之 `filterall`,不是滑鼠放開之時點**:Leave 於游標移出表格之當下即觸發並寫回,其後(仍按住滑鼠)才使 `filterall` 非空者不追溯——列序已寫回、`rowDragChange` 已觸發 1 次,放開時無任何回呼(RF7 釘住;外審 #5 指出原文字以「放開前」為界與實作不符,已改文字,行為不改;`triggerRowDragChange` 之原始碼註解與 `kpRowDrag` JSDoc 之「放開前」已於 2026-12-15 ag157b 一併改為「終止回呼觸發當下」).
  7. **寫回後同步 `vo.rows`**(原第 6 節 #22,2026-12-15 ag157 解除):`triggerRowDragChange` 於 `set(vo, 'opt.rows', rs)` 之後、`rowDragChange` 之前以 `vo.rows = rs`(`rs` 為規則 8 之寫回結果;ag157 時為 `rowsFull`)使內部 rows 與 `opt.rows` 為同一新陣列;`changeOpt` 其後之 `vo.rows = vo.opt.rows` 為同參照不再通知,故不多觸發 `rowsChange` 或 ag-grid 載入數據(RS1、RS2 斷言各恰 1 次,修前即 1 次).修前 `vo.rows` 待 Vue 下一次更新才跟上,回呼內同步之 `pasteText` 取舊 `vo.rows` 並以之 `set(vo, 'opt.rows', rows)`,把拖曳後之列序覆寫回舊序,`downloadData`(讀 `vo.rows`)得舊列序.
  8. **寫回以終止回呼之後之 `opt.rows` 為基準,只重排兩邊共有之列**(原已知限制①②③,2026-12-15 ag157b 主控裁示解除):
     - 定義:`cur` = 於終止回呼(`rowDragEnd`/`rowDragLeave`)**之後**讀取之 `opt.rows`;`full` = ag-grid 節點列序(`rowsFull`,回呼之前取得);共有列 = 兩邊皆有之同一列物件(以參照比,非欄位值).
     - 結果 = `cur` 之複本,共有列所占之各位置依 `full` 之次序重新填入(`src/components/mergeRowDragRows.mjs` 之 `mergeRowDragRows`,線性時間與空間;重複之同一列物件依出現次數計〔multiset〕,不多列不少列);使用端於拖曳期間或回呼內新增之列(非共有列)留在原位置;已自 `cur` 移除之列不復原;兩邊完全相同(拖曳期間使用端未動數據)時結果逐位等於 `full`,即修前行為.
     - 被拖曳之列已不在 `cur`(使用端刪除該列,或整批換成新物件)時**不寫回、不觸發 `rowDragChange`、不輸出 console**;`rowDragEnd`、`rowDragLeave` 照常觸發.
     - `rowDragChange` 之 `rows` = 寫回後列序依**當下** `opt.keys`(有效時;否則取終止回呼觸發前之 `vo.keys` 複本 `keysBefore`〔`slice()`,因 `changeOpt` 令 `vo.keys` 與 `opt.keys` 為同一陣列(晚於 2.1.108 起 `vo.keys` 為副本,R32 規則 8;`keysBefore` 照留),宿主於回呼內就地清空或改 `opt.keys` 會連帶改到 `vo.keys`,若回頭取 `vo.keys` 即得被改後之值;外審 #2,RW13 釘住〕)之投影(同 `getNowData`:各列 `cloneDeep` 後 `pickRowsByKeys`);`indTo` = 被拖曳之列於寫回後陣列之位置(寫回後 `rs[indTo]` 即該列者沿用 ag-grid 之顯示位置,故拖曳期間使用端未動數據時四個引數同修前,既有 RD、RS、PN10 斷言不變;否則取 `rs.indexOf(row)`,例如列數位移或拖曳中 ag-grid 已重新載入而 `indTo` 過時);`indFrom` 仍為 ag-grid 之 Enter 位置.終止回呼(`rowDragEnd`/`rowDragLeave`)收到之 `rows` 維持回呼前之投影(行為不變).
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
