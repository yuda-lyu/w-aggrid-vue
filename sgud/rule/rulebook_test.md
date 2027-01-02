# 規則帳本:測試帳本

本檔為 `rulebook.md` 之分冊(2026-12-26 起,只搬移),總說明與〈分冊索引〉見該檔.內文之「本檔」「上節」「下表」等為拆分前之說法,所引之條號與節依〈分冊索引〉找到所在之檔.

## 7. 測試帳本

### 7.1 執行

- `npm test`(package.json 既有之 `mocha --parallel "test/*.test.mjs" --timeout 180000`,不改).單檔 `npx mocha test/<檔>.test.mjs --reporter spec --timeout 180000`,單格另加 `--grep "<代號>"`.
- 測試對象為本地 `dist/w-aggrid-vue.umd.js`(宿主頁以 file:// 載入 `../../dist/` 與 `../../node_modules/vue/dist/vue.min.js`;範例頁之 CDN 改路由至本機):**改 src 後須先 `node toolg/gDistRollupComps.mjs`**.
- **自 src 打包之測試檔**:e2e-pasteText、e2e-download-extended、api-consoleNoValues、e2e-ownKeys、e2e-filterall、e2e-tooltip、e2e-optKeep、e2e-pasteUploadSync、e2e-funThrew、e2e-rowsFrom、e2e-numKeys、e2e-kpEmpty 於 `before` 以 `test/tools/srcDist.mjs` 之 `buildSrcDist`(同發布之打包設定)自 `src/components` 打包至各自之 `test/_tmp/<測試檔名>/`,測完即刪,不受專案 `dist/` 是否已重建影響.環境變數 `E2E_DIST_DIR` 給一個含 `w-aggrid-vue.umd.js` 之資料夾時,全部經 `openPage` 開啟之頁改用該檔(上列各檔亦不再打包),供修前版、變異版與未重建 dist 時之驗證:`E2E_DIST_DIR=<資料夾> npx mocha test/<檔>.test.mjs --timeout 180000`.
- **以 node 執行元件原始碼之測試**:`test/tools/vueScript.mjs` 之 `loadVueScript(名稱陣列, 替身)` 執行 `.vue` 之 `<script>`,回傳元件定義與所指名之模組層函數,不起瀏覽器、不需 dist(unit-cellText、unit-vueFuns、unit-ownKeys、unit-rowsFrom、unit-keyWiring 用);ag-grid 與提示元件以空物件或空函數代之,故與 ag-grid 互動者仍須有 e2e.
- 新增之格須先在修正前之 dist 跑一次:「修」之格紅、「保留」之格綠,才證明測得到缺陷(2026-10-07 之 74 格紅、153 格綠即如此驗過;其後補之 PB1 以 HEAD 之 dist 驗紅).
- **改動範圍 → e2e 檔**(主控共通守則 12:非最末輪只跑受影響者;改到共用基礎〔`test/tools`、樣式區、建置設定〕即擴大):

| 改動範圍 | 跑 |
|---|---|
| 樣式區 `<style>`(版面、捲軸、焦點框) | e2e-invisibleScrollbar(R27)、e2e-headerscroll(R21)、e2e-focus(R09)、e2e-display-*、e2e-overlay、e2e-rowDrag、e2e-pasteText、e2e-pasteEditable、e2e-examples-*;幾何有共用變動時全套 |
| 下載、上傳方法 | e2e-download-*、e2e-upload-matrix、e2e-lifecycle、e2e-showKeys、unit-hucre-limits、e2e-examples-download、e2e-examples-upload |
| 欄位 key 之查找(`getOwn`、`getRowValue`、`setRowValue`、任何以變數 key 取值之站點) | unit-ownKeys、e2e-ownKeys、unit-getLangText,另依站點所在功能跑其既有檔 |
| 提示(cell-tooltip、head-tooltip) | e2e-tooltip、e2e-display-slots |
| `rowsChange` 之觸發、寫回 `vo.rows` 之途徑、`agRowDataUpdated`、`agCellChange`(R38) | unit-rowsFrom、unit-keyWiring、e2e-rowsFrom、e2e-rowDragData、e2e-pinnedRows、e2e-pasteUploadSync |
| 對照表之空值、數值之 key(R32 規則 9、10) | e2e-kpEmpty、e2e-numKeys、e2e-ownKeys、unit-keyWiring、unit-rowsFrom |
| 方法選項之讀取(`genOptReader`)、檔名、showKeys 所依之設定、使用端函數拋錯之處置 | unit-vueFuns、unit-diagSites、api-consoleNoValues、e2e-funThrew、e2e-pinnedRows、e2e-download-extended、e2e-upload-matrix、e2e-showKeys |
| `changeOpt`、`keys2columns`、`showKeys`、`refresh` | e2e-optKeep、e2e-showKeys、e2e-ownKeys、e2e-kpCellFormat、e2e-lifecycle |
| filterall | e2e-filterall、unit-ownKeys、e2e-rowDragFilter、e2e-overlay、e2e-pasteEditable |
| 過濾、覆蓋層、localeText | e2e-filters、e2e-overlay、api-localeText、unit-getLangText、e2e-examples-overlay |
| 診斷輸出(console;任何 `logUseDefault`、`warnUseDefaultOpt`、`logErr`、`logFixed`、`diagOf` 之改動;新增或改動任一 console 站點) | unit-diagSites、api-consoleNoValues、e2e-consoleNoValues,另依站點所在功能跑其既有格:e2e-showKeys、e2e-upload-matrix、e2e-download-extended(R01 之 log 斷言)、e2e-overlay、api-localeText(R24、R25)、e2e-display-slots(R10)、e2e-pasteEditable(R22)、e2e-fadeState(R26)、e2e-filters(R20)、e2e-lifecycle(R19);改 `test/pages/consoleNoValues.html` 或 `test/tools/consoleCapture.mjs` 者跑前三者 |
| 儲存格文字(`cvCellText`、`cvCellTextByParams`) | unit-cellText、e2e-display-objcell、e2e-display-slots、e2e-kpCellFormat |
| 淡入、`state` | e2e-fadeState、e2e-examples-state |
| 貼上文字之解析(`src/js/parsePasteText.mjs`) | unit-parsePasteText、e2e-pasteText |
| 貼上事件之採用範圍、uploadData 之完成時點 | e2e-pasteUploadSync、e2e-pasteText、e2e-upload-matrix |
| 貼上、列拖曳(含 filterall 與列拖曳之互動、寫回後之 vo.rows 同步、寫回以終止回呼後之 opt.rows 為基準〔R23 規則 8〕、置頂/置底列之重算與 `agReady` 之錯誤保護) | e2e-pasteText、api-pasteText、e2e-pasteEditable、e2e-rowDrag、e2e-rowDragFilter、e2e-rowDragData、unit-rowDragMerge、e2e-pinnedRows |
| 變異驗證 `.vue` 之接線(`mergeRowDragRows.mjs` 以 mutcheck:`--files src/components/mergeRowDragRows.mjs --test-files test/unit-rowDragMerge.test.mjs`) | mutcheck 已支援 `.vue` 之 `<script>`:以 `--test-files` 指定以 node 執行元件原始碼之單元檔(unit-vueFuns、unit-ownKeys、unit-rowsFrom、unit-keyWiring、unit-diagSites),加 `--inproc` 較快(413 項約 10 分);其中 unit-diagSites 仍逐行程執行而暫時改寫 `src`,跑期間不得取用 `src`,跑完重新打包與 `dist/` 比對;只由 e2e 涵蓋者,對 dist 之**壓縮執行碼**逐點取代(非 `sourcesContent` 內之原文,見 R23 規則 8),先跑一個必殺之對照變異,跑完核對 dist 雜湊 |
| 範例(`src/App*.vue`)、`docs/examples`、`test/tools/exampleBuild.mjs` | unit-appExamples、e2e-examples-* |
| `test/tools/e2e-setup.mjs`、`e2eLib.mjs`、建置設定 | 全套 |

- CI(`.github/workflows/ci-test.yml`,ubuntu-latest,push 時 `npm install`、`npm test`)執行同一組測試;e2e 於 Linux 尚未實測(瀏覽器由 w-package-tools-e2e 於缺少時自動安裝;CJK 字型差異可能影響幾何量測之格,如 AL-*、S 系列),同組織之 w-component-vue、w-web-sso 亦於 CI 跑 e2e.

### 7.2 測試檔

| 檔 | 層 | 格數 | 宿主頁(test/pages)或對象 | 規則 |
|---|---|---|---|---|
| unit-hucre-limits | unit | 44 | wsemi 之寫檔與讀檔路徑(node);拒絕原因經本地 funLog 取得(R16 升版時、R28 規則 5):逐拒絕條件斷言原因片段,另 1 格斷言四類分頁名條件之原因互異 | R15、R16;第 6 節 #10、#12 |
| e2e-download-matrix | e2e | 27 | download-matrix.html | R02、R12–R15 |
| e2e-download-extended | e2e | 108 | download-extended.html.**自 src 打包後之檔為受測對象**(見 7.1) | R01、R02、R04、R12–R16、R31 |
| e2e-upload-matrix | e2e | 64 | upload-matrix.html | R01、R02、R04、R17 |
| e2e-kpCellFormat | e2e | 11 | kpCellFormat.html | R06、R07 |
| e2e-display-objcell | e2e | 1(16 格) | objcell.html | R06 |
| e2e-display-text | e2e | 4 | displayText.html | R06 |
| e2e-display-slots | e2e | 8 | slots.html | R06、R08、R10 |
| e2e-focus | e2e | 4 | focus.html | R09 |
| e2e-headerscroll | e2e | 31 | headerscroll.html | R21 |
| e2e-showKeys | e2e | 29 | showKeys.html | R01、R02、R11 |
| e2e-filters | e2e | 26 | filters.html | R19、R20 |
| e2e-lifecycle | e2e | 51 | lifecycle.html | R03、R04、R17、R19 |
| e2e-pasteText | e2e | 15 | pasteText.html(真滑鼠單擊 + 真鍵盤 Ctrl+V,頁內無貼上按鈕);PT1–PT4 為列序與隱藏、不可編輯欄,PT19–PT28 為空白儲存格、空白列、含換行之儲存格、各列欄數不同、各型別欄位、編輯器開啟中、列數超過表格.**自 src 打包後之檔為受測對象**(見 7.1) | R13、R30 |
| unit-parsePasteText | unit | 56 | `src/js/parsePasteText.mjs`(node 直接載入,不起瀏覽器):PP1–PP46 與 PP50 逐格、PP47 隨機二維陣列依試算表寫法編碼後對拍(固定種子)、PP48 四種輸入與 PP49 之 10 萬列時限 | R30 |
| api-pasteText | api | 28 | pasteTextApi.html(宿主按鈕呼叫公開方法 pasteText) | R13 |
| e2e-pasteEditable | e2e | 14 | pasteEditable.html | R22 |
| e2e-rowDrag | e2e | 9 | rowDrag.html(真滑鼠拖曳列;拖曳 act 抽至共用之 `test/tools/dragLib.mjs`,斷言不變) | R23 |
| e2e-rowDragFilter | e2e | 10 | rowDragFilter.html(真滑鼠拖曳列、真鍵盤於表頭過濾輸入;拖曳途中改 filterall 或表頭過濾由宿主 vm 方法執行;RF1–RF7、RS1–RS3) | R23(規則 5、6、7) |
| e2e-rowDragData | e2e | 26 | rowDragData.html(真滑鼠拖曳列 0;拖曳途中之資料變更由宿主 vm 方法於 `afterMove` 掛鉤執行,終止回呼內之變更由 `window.__act` 於回呼內執行;13 情形 RW1–RW13 × End/Leave;每案斷言 `opt.rows` 之物件身分與次序、列數、`rowDragChange` 次數與引數、畫面欄、`rowsChange` 與 ag-grid 載入次數、無 console error) | R23(規則 8) |
| unit-rowDragMerge | unit | 11 | `src/components/mergeRowDragRows.mjs`(node 直接載入,不起瀏覽器):UM1–UM11 兩邊相同、僅新增、僅移除、增刪並存、無共有、重複(multiset)、空與無效輸入、非物件元素、隨機對拍獨立參考解(固定種子)、10 萬列寬鬆上界、`full` 為子集 | R23(規則 8) |
| e2e-pinnedRows | e2e | 24 | pinnedRows.html(儲存格編輯、貼上、列拖曳、上傳為真滑鼠鍵盤;其餘改變途徑由宿主 vm 方法執行;計數 `window.__cnt`、時序 `window.__ev`;查詢字串 `init=boomTop` 或 `init=boomBottom` 造產生函數於初始化拋錯;PN1–PN24,其中 PN22、PN23 為 `agReady` 之錯誤保護、PN24 為已套用之產生函數記入快照) | R29 |
| unit-getLangText | unit | 4 | `src/components/getLangText.mjs`(node 直接載入,不起瀏覽器) | R24、R25 |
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
| unit-cellText | unit | 5 | 共用之 `cvCellText`(匯入)與 `src/components/WAggridVue.vue` 之 `cvCellTextByParams`(取原始碼以 node 執行,不起瀏覽器,不需建置 dist) | R06 |
| unit-ownKeys | unit | 8 | `src/js/getOwn.mjs`、共用之 `getRowValue.mjs` 與 `pickRowsByKeys.mjs`、`setRowValue.mjs`、`cvWidth.mjs` 與元件原始碼(node,不起瀏覽器):UK1～UK4 函數、UK5 過濾之有效性判準、UK6 排序、UK7 以變數 key 取值之站點守門、UK8 接線 | R32、R33、R36 |
| e2e-ownKeys | e2e | 12 | mount.html(通用宿主頁,由 `test/tools/mountLib.mjs` 之 `openMount` 給 opt 與 slot).**自 src 打包後之檔為受測對象** | R32 |
| e2e-filterall | e2e | 12 | mount.html,同上 | R33 |
| e2e-funThrew | e2e | 7 | mount.html,同上;kpCellFormat、kpRowStyle、genRowsPinnTop、genRowsPinnBottom 拋錯或回傳非陣列時之畫面與 console | R37 |
| unit-vueFuns | unit | 27 | `src/components/WAggridVue.vue` 之模組層函數與方法、`src/js/genFindColumns.mjs`(node 執行,不起瀏覽器):各方法選項之採用值與提示、檔名、showKeys 所依之設定、找欄之 getColumns 次數、使用端函數拋錯 | R01、R07、R16、R29、R32、R33、R35、R37 |
| e2e-tooltip | e2e | 9 | mount.html,同上;含內容安全政策禁止行內事件、同頁兩份套件、換列 200 次 | R34 |
| e2e-optKeep | e2e | 11 | mount.html,同上;KP7 逐幀記錄編輯後之儲存格;KP10、KP11 為同一更新週期內 showKeys 與設定變更之次序 | R35、R36 |
| e2e-pasteUploadSync | e2e | 13 | mount.html,同上;PS5～PS7 各跑 opt 經與未經響應式處理 | R13、R17 |
| unit-diagSites | unit | 11 | `src/components/*`、`toolg/gDistRollupComps.mjs`、`dist/`(node 讀檔,不起瀏覽器):DS0 去註解掃描器之正向對照、DS1 元件碼 console 站點為 0、DS2 單一出口(getDiag 一處)、DS3 站點全集 26(5+5+8+4+3+1,範圍含 `src/js`)與 vo 第一引數、DS4 label 固定詞彙(內插限 name、k、slotName)與 safe 形狀、DS9 getOptReader 只在 genOptReader 內與 11 鍵全集、DS5 範例不在 dist、DS6 JSDoc 載 logDetail 與 funLog、DS7 dist 含 R28 鍵名、DS8 相依固定詞彙函數之匯入全集與唯一呼叫點之形狀(本地 funLog、不給 logDetail、不轉交 opt.funLog;規則 5) | R28 |
| api-consoleNoValues | api | 80 | consoleNoValues.html(**自 src 打包後之檔為受測對象**,見 7.1;宿主按鈕呼叫元件公開方法;查詢字串 `fl`、`ld`、`extra` 造 opt.funLog、opt.logDetail 與其他鍵;fitColumns、triggerFilterChange、finishFade、寫檔 reject 之 catch 以替換該實例 api 或 `URL.createObjectURL` 之方法造成,屬 setup 例外):D_ 28 站預設輸出恰為預期且不含 CANARY 值與堆疊、console 無 wsemi 自行輸出(含 `write_fileNul`:wsemi 於診斷出口前拒絕,errType 為 string)、D2_ 2 格(寫檔類之預設輸出不含原生錯誤之訊息原文,原文取自同案例 funLog 之細節)、F_ 27 站 funLog 接線(label、safe 同預設,附細節;console 無本套件與 wsemi 輸出)、L_ 6 站 logDetail、N_ 6 空函數關閉(含寫檔類二站)、T_ 6 funLog 拋錯或回傳 rejected Promise 之容錯(含 write_fail)、X1 執行中變更 opt 即時生效、X2 同一頁連續三次寫檔失敗(拒絕 → NUL → 拒絕)errType 依序 TypeError、string、TypeError(取回之原因不跨次殘留) | R28(規則 5);R01、R03 |
| e2e-consoleNoValues | e2e | 4 | consoleNoValues.html(表 tp;真滑鼠單擊起點格加真鍵盤 Ctrl+V 之貼上,其中一欄之 editable 函數拋含 CANARY 之錯誤):CNV-001 預設只印固定詞彙加 `{ colKey, errType }`、CNV-002 funLog、CNV-003 空函數、CNV-004 logDetail | R28;R22 |
| e2e-rowsFrom | e2e | 17 | mount.html,同上(**自 src 打包後之檔為受測對象**);連續換入、換入後立即編輯、編輯途中換入、切換欄位顯示、`filterall` 改變、貼上、上傳、列拖曳之 `from` 與觸發次數 | R38 |
| e2e-numKeys | e2e | 11 | mount.html,同上;含有限數值之 `opt.keys` 之顯示、排序、過濾、編輯、貼上、上傳、下載與各回呼之 `key` | R32 |
| e2e-kpEmpty | e2e | 7 | mount.html,同上;全部對照表 × 未給、`null`、`undefined`、有效值 | R32 |
| unit-rowsFrom | unit | 11 | `src/components/WAggridVue.vue` 之 R38 各函數與 uploadData(node 執行,不起瀏覽器):成因之判斷、上傳寫入之成因、上傳對照之空值、取值拋錯 | R38、R17、R32 |
| unit-keyWiring | unit | 20 | `src/components/WAggridVue.vue` 各接線處(node 執行,不起瀏覽器):事件回呼與 slot props 之 key、欄位定義、對照表之空值、opt 選項之提示、貼上之起點、rowsChange 各觸發站點之 from、表格就緒 | R01、R03、R13、R29、R32、R38 |

晚於 2.1.102 之版本另增 unit-cellText 5 格,晚於 2.1.103 之版本另增 unit-parsePasteText 53 格與 e2e-pasteText 10 格,晚於 2.1.105 之版本 e2e-download-extended 另增 CF_* 10 格(R31)與 K_infElem、K_infElemDisp、K_numElem 3 格(R15)、api-consoleNoValues 另增 dl_colFmt、dl_colFmtVal 之 D_、F_ 共 4 格(R28),晚於 2.1.107 之版本另增 e2e-display-text 4 格,晚於 2.1.109 之版本另增 unit-vueFuns 27、e2e-funThrew 6、e2e-download-extended 4、e2e-optKeep 2、e2e-showKeys 1、e2e-upload-matrix 1、e2e-filterall 1、unit-diagSites 1、api-consoleNoValues 2,晚於 2.1.108 之版本另增 unit-ownKeys 8、e2e-ownKeys 12、e2e-filterall 11、e2e-tooltip 9、e2e-optKeep 9、e2e-pasteUploadSync 12、unit-getLangText 1、api-pasteText 2 共 64 格,皆不含於下列合計.

**現行合計 987 格**(2027-01-02,以 `npx mocha --dry-run --reporter json "test/*.test.mjs"` 逐檔計數;上表之格數以此為準,下段為歷次之合計紀錄).晚於 2.1.110 之版本新增 e2e-rowsFrom 17、e2e-numKeys 11、e2e-kpEmpty 7、unit-rowsFrom 11、unit-keyWiring 20,既有檔增 15 格.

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
