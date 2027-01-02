# 規則帳本:資料寫回

本檔為 `rulebook.md` 之分冊(2026-12-26 起,只搬移),總說明與〈分冊索引〉見該檔.內文之「本檔」「上節」「下表」等為拆分前之說法,所引之條號與節依〈分冊索引〉找到所在之檔.

本檔於 2026-12-30 續拆為 `rulebook_rows.md`(本檔)、`rulebook_editable.md`、`rulebook_pinned.md`(只搬移,標題與內容不變);各條所在之檔見 `rulebook.md` 之索引,或以條號 Grep 本資料夾.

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
  - 提取站點:`git grep -nE "pickRowsByKeys\(" -- src/components/WAggridVue.vue`(4 筆:列拖曳交給回呼之 rows、getDisplayData、getNowData、uploadData;函數為共用者,見 R04;**不得**有任何 `set(vo, .opt\.rows., <提取結果>)` 之列拖曳或貼上路徑)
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

### R38 rowsChange 第 2 引數之 from 為引發該次觸發之動作

- **規則**(晚於 2.1.110):
  1. `opt.rowsChange(rows, { from })`:`from` 為固定字串,依引發該次觸發之動作給名;觸發之次數與時機不因此改變.只多給一個引數.

     | from | 動作 |
     |---|---|
     | `'load'` | 使用端換入或改動數據:換整個 `opt`、換 `opt.rows`、filterall 生效中就地改動、經 `getApi()` 更新數據;`filterall` 改變而使顯示之列改變;編輯途中換入數據時,表格結束編輯所附帶之觸發(輸入寫入已換掉之列,表內數據未因此改變) |
     | `'edit'` | 編輯儲存格(含置頂、置底列),含 filterall 生效中因該編輯而重新過濾者 |
     | `'paste'` | 鍵盤貼上、`pasteText` |
     | `'upload'` | `uploadData`(取代與附加) |
     | `'rowDrag'` | 列拖曳寫回 |

     切換欄位顯示(`showKeys`、`kpHeadHide`、`keys`)與只換回呼者不觸發.初次載入不觸發.
  2. **判斷依動作,不以時間或送達時之狀態推定**:ag-grid 之 `rowDataUpdated` 延後送達,送達時之狀態可能已是其後之動作所致;但由誰接收於發出當下即排定.故於引發事件之呼叫前後掛上、解除同一事件之監聽函數(`bindRowsLoad`),該函數先於元件之 `agRowDataUpdated` 執行,交出其成因.
  3. **同一更新週期內數個動作**:每個 ag-grid 事件依自身之成因各自交出(先貼上再換入者依序為 `paste`、`load`);合為一個載入事件者,以實際交給表格之列陣列由誰給予為準(貼上後又換入另一陣列者為 `load`).理由:使用端以 `from` 判斷表內數據是否為自己所給,列陣列由誰給予即為答案.
  4. filterall 生效時編輯會再引發一次重新過濾之載入:以掛上監聽後有無新送達且未用過之編輯判斷為 `edit`,一次編輯只用一次.
  5. 編輯事件以被改之列是否仍在表格內判斷:以最近一次已送達之載入(`rowsIn`)為準而不以 `vo.rows`,因編輯完成後隨即換入者其編輯事件先送達.
  6. 判斷用之狀態(`vo.rowsFrom`)非響應式;各函數為模組層函數,不經 ref 外露.新增寫回 `vo.rows` 之途徑時,須於其後呼叫 `setRowsAct(vo, rows, from)` 並於上表加列.
- **單一擁有者**:F 模組層 `initRowsFrom`、`bindRowsLoad`、`setRowsAct`、`watchRowsLoad`、`takeRowsLoad`、`takeCellEdit`.
- **盤點**:
  - 交出站點:`git grep -nE "vo\.rowsChange\(" -- src/components/WAggridVue.vue`(5 筆:`agRowDataUpdated`、`agCellChange` 各 1 個呼叫點,另 3 筆為註解)
  - 寫回 `vo.rows` 之途徑:`git grep -nE "setRowsAct\(vo|from: 'paste'" -- src/components/WAggridVue.vue`(5 筆:定義 1、`triggerRowDragChange` 1、`pasteText` 2、`uploadData` 1)
- **站點**:`agRowDataUpdated`(經 `takeRowsLoad`)、`agCellChange`(經 `takeCellEdit`):已套.
- **對 w-table-vue**:其新增列、刪除列亦以換入列陣列為之,由 w-table-vue 改為 `'insert'`、`'delete'`(其帳本 R11).
- **測試**:`test/e2e-rowsFrom.test.mjs` 之 RC1～RC15(真瀏覽器,逐一斷言 from 與觸發次數:連續換入兩次、換入後立即編輯、編輯後立即換入、編輯途中換入、切換欄位顯示、filterall 改變、貼上、上傳、列拖曳、經 getApi 更新);`test/unit-rowsFrom.test.mjs` 之 RU1～RU9(各函數之判斷);`test/unit-keyWiring.test.mjs` 之 KW2、KW14～KW18(各觸發站點之接線).
- **未涵蓋**:使用端自行以 `getApi()` 呼叫 `applyTransaction` 者依 ag-grid 之事件,未另測.
- **來源**:2027-01-02 ag2116(使用端須分辨換入數據與使用者修改).
