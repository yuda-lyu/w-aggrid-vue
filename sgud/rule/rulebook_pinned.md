# 規則帳本:置頂／置底列之重算

本檔由 `rulebook_rows.md` 於 2026-12-30 續拆(只搬移,標題與內容不變),索引見 `rulebook.md`.內文之「本檔」「上節」「下表」等為拆分前之說法.

### R29 置頂/置底列於表內全部數據或產生函數改變時,一律由單一函數依當下 vo.rows 重算

- **成因(原第 6 節 #23,2026-12-15 ag157 解除)**:修前置頂/置底列只於表格就緒(`agReady`)與儲存格編輯(`agCellChange`,僅置底)時重算,換 opt、換 `opt.rows`、貼上、上傳、列拖曳、換產生函數等其餘途徑皆不重算,產生函數之輸出(依列序、內容或列數取值者)隨之過時;產生函數改為 null 時亦不清除舊列.
- **規則**:
  1. **單一函數**:F `syncRowsPinn(force)`(F:3173)為重算之唯一入口,依當下 `vo.rows`(表內全部數據,非 filterall 過濾後之子集)呼叫 `setRowsPinnTop`、`setRowsPinnBottom`;置頂與置底各至多重算一次,先置頂後置底.
  2. **何時重算**(時序一律在 `rowsChange` 之後,同修前 `agCellChange` 之既有時序):`agReady` 首次(強制)、`agCellChange`(強制,置頂置底皆算,修前只算置底)、`agRowDataUpdated`(ag-grid 載入或更新數據之後:換 opt、換 `opt.rows` 新陣列、貼上、上傳、列拖曳)、`syncRowsPinnByOpt`(`changeOpt` 之 `$nextTick`:ag-grid 不通報者——就地改 `opt.rows`〔push、splice 等,列序或各列參照改變〕、換產生函數;opt.rows 已指到新陣列者讓位給 `agRowDataUpdated`,維持 rowsChange 先於重算).
  3. **何時不重算**:全部數據(列陣列參照、各列參照與列序,快照 `pinnSnap`)與產生函數皆同於上次重算、且未被標記待重算(`pinnDirty`,貼上就地改欄位值時標記)者略過——filterall 改變時 ag-grid 之 `rowDataUpdated` 照常觸發 `rowsChange`,但數據未變,不重算(修前即如此,PN18 釘住).
  4. **產生函數改變**:以參照比對,各側各自判斷;null → 函數、函數 → 他函數只重算該側;函數 → null 以 `clearRowsPinn` 清除該側(只清除本元件先前套用者:先前未套用過任何產生函數、現亦無者不動 `pinnedTopRowData`/`pinnedBottomRowData`).
  5. **產生函數拋錯**(置頂晚於 2.1.109、置底晚於 2.1.110,兩側同一段處置 `applyRowsPinn`):視為沒有該側之列:清除該側既有之列、以 console error 提示一次、更新快照(數據與函數未變前不重試),另一側照常重算;誤給 async 函數與回傳非陣列者同(R37;PN20、PN22、PN23).
  6. **已知不修**:就地改列內欄位值(`rows[i].b = x`)而未經儲存格編輯、貼上、換列者,Vue 2 對無相依處之屬性賦值不通知、ag-grid 亦無事件(主表同樣不更新),元件無從得知,不重算(PN6);其後任一被通報之改變重算時依當下 `vo.rows`,已含該改動.就地 push、splice 時主表因 ag-grid 以參照比對 `rowData` 而不更新(既有限制),但置頂/置底依當下 `vo.rows` 重算(PN4、PN5),二者此時可能不一致——如需主表同步,呼叫端應換 `opt.rows` 為新陣列.
  7. **已知限制(錯誤路徑與罕見時序,2026-12-15 ag157 外審;①已於 ag157b 解除,②晚於 2.1.110 不再成立,③–⑦未改程式;逐項處置見報告)**:**現行(晚於 2.1.110)**:產生函數之錯誤皆於 `applyRowsPinn` 內處置,不傳到 `agReady`,故其 `try/finally` 已移除;就緒之動作(`pinnSnap.seen`、`rowsFrom.rowsIn`、`opacity`、`watchFade`、`isReady`)仍全部完成,由 `unit-vueFuns` VF27 與 PN22、PN23 釘住.以下①、②為當時之記錄:①**初始資料使產生函數拋錯**(**已於 2026-12-15 ag157b 解除**):修前 `agReady` 於 `vo.syncRowsPinn(true)` 拋出而中斷,`opacity`、`isReady` 未設,表格維持透明且其後事件皆因未就緒而返回(修前 `agReady` 內之 `setRowsPinnTop` 即同樣中斷,非 ag157 引入;外審 #2).解除:`agReady` 以 `try { vo.syncRowsPinn(true) } finally { … }` 包住,`finally` 內依序執行原有之 4 個動作〔`vo.pinnSnap.seen = vo.rows`、`vo.opacity = 1`、`state === 'showing'` 時 `vo.watchFade()`、`vo.isReady = true`;無拋錯時順序與次數同修前,本版元件無另行之 ready 回呼〕,錯誤**照常往外傳**(Vue 之事件處理記為 console error 恰 1 次,不吞、不重複),其後換數據照常重算(規則 5).測試 PN22(置頂產生函數於初始化拋錯;晚於 2.1.109 起由元件處置,見規則 5)、PN23(置底於初始化拋錯,[1,1],置頂已先成功),皆斷言 `opacity` 1、`state` shown、`isReady` true、console error 恰 1 次、其後 `swapRows` 各重算 1 次,並以測試頁之 `Vue.config.errorHandler`(記錄後原樣重拋,故 console error 仍恰 1 次)斷言**錯誤確實交給 Vue 恰 1 次**(現行為 0 次)(`info` 為 `'v-on handler'`、已帶元件實例;ag157b 外審 #4:原只看 console error,吞掉錯誤後以其他途徑印出者亦會通過);②**單側拋錯後快照停在上一批**:置頂已更新而置底拋錯時,其後僅改 `filterall` 之 `rowDataUpdated` 會把同一批列再判為變更,置頂多算一次、置底再拋(規則 5 之推論:該次不更新快照;外審 #3);③**`filterall` 生效中就地增列**:`filterRows` 另產生子集陣列使 ag-grid 之 `rowData` 參照改變而有 `rowDataUpdated`,但 `syncRowsPinnByOpt`(`$nextTick`)可能先重算,重算次數仍為 1(其後比對相同不再算),只是早於 `rowsChange`(外審 #4);④**產生函數於執行中就地增列**:快照於兩側皆算完後才取,會掩蓋該次置頂結果已過時(病態用法,外審 #7);⑤**函數改為 null 一律清除該側**,含宿主以 `setGridOption('pinnedTopRowData', …)` 自行換入之列(元件只記得曾套用過產生函數;外審 #11);⑥**兩次相鄰之 opt 更新間資料事件尚未送達**時,第二次補算可能早於該批新列之 `rowsChange`,是否發生取決於 Vue 包裝層之事件派送,無法判定(外審 #12);⑦**宿主之 `rowsChange` 拋錯**會跳過同一事件處理內其後之 `syncRowsPinn`(`agRowDataUpdated`、`agCellChange` 皆然,修前 `agCellChange` 之置底同樣;外審 #13).
- **單一擁有者**:F `syncRowsPinn`;`setRowsPinnTop/Bottom` 為其呼叫之底層,皆只呼叫模組層 `applyRowsPinn(vo, kind, rows)`(單側呼叫產生函數、處置失敗、套用並記錄已套用之函數於 `pinnSnap`)、`clearRowsPinn` 為清除.
- **盤點**:
  - 產生函數之呼叫只在 `applyRowsPinn`:`git grep -nE "vo\[name\]\(" -- src/components/WAggridVue.vue`(1 筆)、`git grep -nE "vo\.genRowsPinn(Top|Bottom)\(" -- src/components/WAggridVue.vue`(應為 0);`git grep -n "applyRowsPinn(" -- src/components/WAggridVue.vue`(3 筆:定義 1、`setRowsPinnTop` 與 `setRowsPinnBottom` 各 1);後二者只由 `syncRowsPinn` 呼叫:`git grep -nE "setRowsPinn(Top|Bottom)\(" -- src/components/WAggridVue.vue`(呼叫 2)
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
| 置頂產生函數拋錯 | — | — | 置頂列清除、置底照常(各呼叫 1 次),console error 恰 1 次(R37),其後改變仍正常重算 | PN20 |
| 貼上重算後僅改 filterall(數據未變) | 過時(貼上不重算) | 過時 | 貼上各 1 次;其後改 filterall 不再重算(待重算標記已清除),0 次 | PN21 |
| 初始資料使置頂產生函數拋錯(agReady) | 就緒流程中斷:表格 opacity 維持 0、`isReady` 為 false、`state` 不落定、其後換數據不重算 | 同(置底該次未呼叫) | `agReady` 以 `try/finally` 完成其餘動作(opacity 1、state shown、isReady true),錯誤記為 console error 恰 1 次,其後 `swapRows` 各重算 1 次;晚於 2.1.109 起錯誤由元件處置而不交給 Vue,置底照常產生,呼叫次數 [1,1](原 [1,0]) | PN22 |
| 初始資料使置底產生函數拋錯(agReady) | 置頂已套用;其餘同上中斷 | 同上中斷 | 同上;呼叫次數 [1,1],置頂列保留、置底無列;晚於 2.1.110 起錯誤由元件處置而不交給 Vue | PN23 |
| 置頂、置底產生函數皆換過(各重算 1 次)後僅改 filterall | 不重算(PN24 於修前即綠;其用途為守護「已套用之產生函數記入快照」,見變異 P22/P23) | 同 | 不重算(0 次),仍為 C、D 之結果 | PN24 |

- **測試**:`test/e2e-pinnedRows.test.mjs`(宿主頁 `test/pages/pinnedRows.html`,網址參數 `init=boomTop|boomBottom` 使初始資料令置頂/置底產生函數拋錯,供 PN22、PN23)PN1–PN24(PN6 為已知不修,無案);儲存格編輯、貼上、列拖曳、上傳為真滑鼠鍵盤(上傳為真點擊後以 `filechooser` 餵檔,同 e2e-upload-matrix),換 opt、換 rows、就地變更、換產生函數、改 filterall 為宿主端資料變更(無對應之使用者介面操作)由宿主 vm 方法執行;每案斷言畫面置頂/置底儲存格文字、各產生函數呼叫次數(靜止窗 700ms 後)與事件時序(`rowsChange` 先於置頂、置頂先於置底).產生函數之輸出含全部數據依序(置頂)與反序(置底)之 a:b,故列序、內容、列數任一改變輸出即不同(逐筆相異).
  - **修前紅**(2026-12-15,HEAD dist):21 格 **20 紅 1 綠**;綠者為 PN18(filterall 改變本即不重算).
  - **變異**(2026-12-15 ag157;`.vue` 不在 mutcheck 範圍,對 dist 副本做字串取代〔每處須恰出現 1 次〕,跑 e2e-pinnedRows,每項結束還原並核對雜湊;名稱 P1–P23 為本輪另編,與 R23 之 D1–D6 無關):23 項(+P3b)**全數擊殺**——去掉各觸發站點之重算(`agReady` P1、`agRowDataUpdated` P2、`agCellChange` P3/P3b〔只置底＝修前行為〕、貼上標記 P4、`changeOpt` 補算 P5)、補算不讓位 P6、只比陣列參照不比各列與列序 P14、重算先於 `rowsChange` P16、置頂/置底各多算一次 P17/P18、去重關閉 P13、強制重算 P15、數據或產生函數之改變被忽略 P7–P10、函數改 null 不清除 P11/P12、拋錯被吞 P19、快照不更新 P21、標記不清除 P20;**P20 首跑存活**(原 20 格無「貼上後再改 filterall」案),補 PN21 後擊殺;P18 首跑因取代錨點寫錯未執行,修正後重跑擊殺;**P22、P23(已套用之產生函數不記錄)原為非特異擊殺**:每次 `agRowDataUpdated` 皆判為函數改變而重算、表格不靜止,於首案 `beforeEach` 之 `waitGridIdle` 逾時,其後各案未執行;2026-12-15 ag157b 補 PN24(兩側產生函數皆換過後僅改 filterall,呼叫 0 次)後,P22、P23 由 PN24 之「呼叫 0 次」斷言特異擊殺(實跑 2026-12-15:P22、P23 各 1/1 失敗,失敗之案為 PN24_swapGensThenFilterall,訊息「換產生函數後各重算一次」;逐點變異表見 R23 規則 8 之「修前紅與變異」,另含 M5、M6、M12–M15 對 `agReady` 保護之變異).
  - **50000 列整批換數據(修前 vs 修後,headless Chromium,各 7 次取中位數、2 輪)**:無產生函數 154/150 對 150/148 ms(同量級);有產生函數 149/161 對 167/161 ms(+0~18 ms,為各一次產生函數呼叫與設值),產生函數呼叫恰每次換數據各 1 次;filterall 改變(數據未變)產生函數 0 次呼叫,耗時 97~108 ms 同修前.
- **未涵蓋**:`kpRowDrag` 以外之列重排途徑(排序、群組不影響 `vo.rows`,不重算);置頂/置底列自身之編輯與貼上(`opt.rows` 不含衍生列;pasteText 自置頂/置底列起貼為既有邊界,第 6 節 #20 ①);ag-grid 未通報之 `rowData` 參照更換(元件不使用).
