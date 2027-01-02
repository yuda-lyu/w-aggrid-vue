# 累積經驗

本檔為執行工作時特有之累積經驗,留給後續之嘗試、執行與判斷,由agent自行編列、擴充與維護.

各條為實際踩過或實測確認者,附日期.行號會隨改版漂移,引用時以函式名或檔名定位.

較早之章節於 2026-12-26 抽出至下列各檔(只搬移,標題與內容不變;檔名之日期為所含最後一則之日期),需要時以項次或代號 Grep:

| 檔 | 內容 |
|---|---|
| `experience_20261102.md` | 2.2～2.8(2026-10-06 至 2026-11-02):tmp 驗收腳本、標頭與資料區錯位、貼上路徑、空表覆蓋層與 localeText、範例頁、淡入與改寬補繪、隱形捲軸 |
| `experience_20261215.md` | 2.9～2.11(2026-11-24 至 2026-12-15):診斷輸出、相依之固定詞彙函數、列拖曳與置頂／置底列重算 |

## 1. 建置、lint 與文件

- **建置 dist**:`node toolg/gDistRollupComps.mjs`(以 cwd 相對路徑讀 `./src/components/`、寫 `./dist`,約 15~60 秒).dist 會把 wsemi、hucre 一併打包,**相依套件升版後必須重建**,否則測到的是舊行為.
- **lint**:`node_modules/.bin/eslint --no-fix --ext .vue src/components/WAggridVue.vue`.既有 2 個錯誤(`vue/no-unused-components` 之 CellSlotRenderer、HeaderSlotRenderer)為原本就有,只允許這 2 個.
- **拋錯形狀**:`.eslintrc.js` 繼承 `standard`,`no-throw-literal` 為 error(定義在 `node_modules/eslint-config-standard/.eslintrc.json`,不在 `.eslintrc.js` 本身),同步拋錯須 `new Error(...)`;`prefer-promise-reject-errors` 已關閉,所以 `uploadData` 可 reject `{ msg, err }`.
- **重產範例**:`gDistApp` 會清空 `docs/examples`,必須依 `script.txt` 順序執行 `gDistApp → gExtractHtml → gDocExams`.
- **對外文件與 JSDoc 之規則**:見 `sgud/rule/rulebook.md` 之 R05(共用契約只寫一處)、R18(範例即對外文件;README 只另寫〈Breaking changes〉).

## 2. 實測方法(Playwright)

本節之 §2.2～§2.11 已分冊,所在之檔見檔頭之表.

### 2.1 正式測試(`./test`,2026-10-06 起)

- 結構與規則依全域技能 role-coder-for-test-e2e,落地映射(共用層函式、偏離與依據)見規則帳本之 e2e 映射節;執行 `npm test`,單檔 `npx mocha test/<檔> --reporter spec --timeout 180000`,單格加 `--grep "<代號>"`.
- **新測試要先在修正前之 dist 上跑一次**:「修」之格必須紅、「保留」之格必須綠,才證明測得到缺陷(2026-10-06 之 e2e-filters、e2e-lifecycle、下載上限、showKeys 輸入皆如此驗過).
- **以 `vm.runInNewContext` 讀入之 fixture**,其物件原型屬另一個 realm,`assert.deepStrictEqual` 會因原型不同判為不等;以 `JSON.parse(JSON.stringify(...))` 轉回本 realm(`loadFixtureData`).
- **範例頁於掛載時就可能下載**:download 事件之收集要在 `page.goto` 之前掛上(`openPage` 之 `ctx.downloads`),在點擊時才掛會漏掉.
- **自帶計時器之範例**(數秒後才改數據):`waitGridIdle` 會一路等到最終狀態而錯過中間狀態;要觀察中間狀態時開頁只等首批儲存格(`openPage` 之 `idle: false`),再以偵測等待各狀態.
- **開頁時須至少有一個表格**(2026-12-30):`openPage`、`openMount` 以 `waitGridIdle` 等表格靜止,頁面沒有任何表格者等到逾時(30 秒)才失敗,訊息只說「表格仍未靜止」.要在開頁後才掛載受測表格者,先放一個一般表格.新增之案定稿前先單獨執行一次,不留到全套才首跑:全套一次約 20～40 分,為一個寫錯之測試須整個重跑.
- **範例頁之標題**:`.bkh` 之 innerText 含「example code」等按鈕文字,取第一行才是標題.
- **元件銷毀後之情境**:掛載後隨即 `$parent.$destroy()`,掛載時排定之非同步工作(過濾事件)會在銷毀後才執行,其 console 訊息落在呼叫之後;宿主頁之處理函數於呼叫後再等約 300ms 才寫結果,訊息才收得到.

- **發布流程改寫範例頁引用時,測試之外部資源對照表須同步**(2026-11-02 ag268,全庫連動跟跑測試 26 案紅):發布腳本 `toolg/gDocExams.mjs`(實檔名;呼叫 w-package-tools `genDocsExams`)把範例頁內其他自有套件之 jsDelivr/unpkg 網址改為 `https://<擁有者>.github.io/<套件>/dist/<檔>`、本套件 dist 保持相對路徑 `../dist/`.`e2e-setup.mjs` 之 `EXTERNAL` 只認舊形時,範例頁 e2e 一律以「未對照之外部資源」或「`jv is not a function`」(w-jsonview-tree 被中止所致)紅;**產品程式無誤**.查因順序:①看 `docs/examples/ex-*.html` 的 `<script src>` 實況(Grep 或一支只讀腳本列出全部引用與頁數)②讀 `node_modules/w-package-tools/src/genDocsExams.mjs` 與其 `test/unit-genDocsExams.test.mjs` 確認改寫規則(不臆測)③比對 `EXTERNAL`.處置:對照表補新形、移除不再出現之舊形(留著會成過期項);產製器 `exampleBuild.mjs` **直接呼叫 `genDocsExams`** 而非複製其改寫規則,規則再變時產製結果自動跟隨,測試只需同步對照表(`unit-appExamples` EXT1 在 node 先紅,指名未對照之網址,不必等整批 e2e 紅).
- **本套件 dist 改為相對路徑後,`routeExternal`(只攔 http/https)見不到它,另以 `file:` 路由改由專案 `dist/` 供應**(2026-11-02 ag268):範例頁以 `../dist/w-aggrid-vue.umd.js`(file:)載入,`openPage` 的 `routeLocalDist` 對 `file:` 且以 `/dist/w-aggrid-vue.umd.js` 結尾的請求 `route.fulfill` 專案 `dist/` 的內容並記 mapped `'w-aggrid-vue'`;`assertRouted`(`e2e-setup.mjs` 共用)驗未對照為 0 且 dist 恰載入一次.**`page.route` 可攔截 `file:` 子資源請求且 `route.fulfill` 有效**(以尾端標記實測).探測時須先供應 vue(UMD 依賴全域 Vue,缺了 `window['w-aggrid-vue']` 不會定義),否則會把「元件未定義」誤判成「攔截無效」——本輪第一版探測即因此誤判,後以補上 vue 之對照組(無路由/fulfill/continue 三模式)才釐清.
- **不以 `docs/dist` 與 `dist/` 逐位元組相同作為測試之把關**(2026-11-02 ag268 首版曾如此,後撤回):`docs/dist` 是 genDocsDist 自 `dist/` 複製之發布副本,改 src 重建 dist 後在發布前必然落後;本套件測試又不得手動更新 `docs/`,把關會使範例頁測試在下一輪改 src 時永遠紅.改以路由供應專案 `dist/`,副本新舊不影響測試;`docs/dist` 檔是否存在仍由 EXT2 驗(頁內相對路徑不致懸空).
- **取得測試鎖之前,工作樹就已是被測對象**(2026-11-02 ag268):`quiet-run --lock` 排鎖等待中(可達數分鐘)若修改測試檔,取得鎖後跑的就是改後的檔,「修前」基準因此污染(mocha `--parallel` 的工作者行程於不同時點才載入共用模組,同一輪可能前後版本混用).要取修前基準:送出前先確認 `git status` 乾淨,送出後到該輪結束(`summary.txt` 出現)之間**不改任何測試樹之檔**(工作在 `./tmp/` 備稿、改 sgud 不受影響);已污染者停掉重跑(`TaskStop` 後 `quiet-run --release-stale --cwd <repo>` 回收殘留鎖),不拿混合版本當基準.
- **變異驗證改測試檔後的還原**:以暫存備份 `cmp` 驗位元組一致(用 `Edit` 刪除整行可能連同換行一起吞掉,2026-11-02 實測 `Edit` 還原一行後與備份差一個換行),不一致就從備份複製回來.

### 2.12 列拖曳寫回以終止回呼後之 `opt.rows` 為基準、`agReady` 之錯誤保護(R23 規則 8、R29 規則 7 ①,2026-12-15 ag157b)

- **寫回語意定案後,先用純函式與參考解釘住,再接線**:`mergeRowDragRows(cur, full)` 以 `Map` 計數做 multiset 比對(共有列依出現次數計、以參照比),`cur` 複本中共有列所占之位置依 `full` 次序重填;非共有列留原位、已移除之列不復原;兩邊相同時逐位等於 `full`.單元測試對拍一個獨立寫成之參考解(嵌套掃描,與實作不共用結構),隨機資料含重複與增刪,種子固定;另加 10 萬列之寬鬆上界以擋非線性.
- **拖曳進行中 ag-grid 重新載入,事件之 `node.rowIndex`(即 `ind`)會過時**:RW1(拖曳中把 `opt.rows` 換成「原列 + 新增」之新陣列)修後首跑 `indTo` 不符——`ind` 為舊顯示位置、被拖曳之列在寫回後陣列內已在別處.故 `indTo` 取「`rs[indTo] === row` 則沿用,否則 `rs.indexOf(row)`」;最初寫成「兩邊逐位相同即沿用 `indTo`」亦不對:RW1 重載後節點序即新陣列、兩邊相同,但 `ind` 為過時之 2,被拖曳之列在陣列位置 0,以實測修正.此案首版只斷言不變式(各列恰 1 次、畫面與 `opt.rows` 一致),外審 #1 指出元件漏掉寫回時它仍可通過;改為逐位斷言(`opt.rows` 為宿主新陣列之列序、`rowDragChange` 恰 1 次且 `indFrom`=0、`indTo`=被拖曳之列於寫回後陣列之位置、`rowsChange` 與 ag-grid 載入各 2 次),並以前提斷言守住「終止事件之 `ind` 異於 0」——ag-grid 31.3.4 對已銷毀之拖曳節點回報過時之 `rowIndex`(實測 End 為 2、Leave 為 5,各 3 次皆同;Leave 之節點序另含被拖曳列兩次,合併須以出現次數計).**此依賴 ag-grid 之行為,升版後前提斷言先紅即表示案須改寫,不是產品缺陷**;「只斷言不變式」之案要先問「漏掉該行為時它會紅嗎」.
- **「被拖曳之列已不在 `cur`」須獨立成一條規則並以案守護**:刪除該列與整批換成全新物件兩種情形皆不寫回、不觸發 `rowDragChange`、不輸出 console(RW4、RW8、RW9);若只比對共有列而不核對,整批換新時共有列為 0,結果即 `cur` 複本,表面無害卻會多發一次 `rowDragChange`,故變異 M2(去掉核對)須由專屬案擊殺.
- **`rowDragChange` 之 `rows` 須重取,不沿用回呼前之投影**:終止回呼內改 `opt.keys`(RW11)時,回呼前之投影欄位已過時;重取之作法同 `getNowData`(各列 `cloneDeep` 後 `pickRowsByKeys`,依當下有效之 `opt.keys`,無效者 `changeOpt` 本就忽略而留回呼前採用之 keys——取**回呼前之 `vo.keys.slice()` 複本 `keysBefore`**,不取回呼後之 `vo.keys`:`changeOpt` 令 `vo.keys = vo.opt.keys`〔同一陣列〕,宿主於回呼內就地 `opt.keys.splice(0)` 會連帶清空 `vo.keys`,投影得 `[]`〔`pickRowsByKeys(rows, [])` 回 `[]`〕,外審 #2,RW13 守護、M20 變異擊殺).**凡「回頭讀元件內部狀態作後備」之處,先查該狀態是否與使用端傳入之物件同參照(別名),是則於使用端程式碼可能執行之前先複製**.不 `cloneDeep` 之變異(M11)會使 `rows` 與 `opt.rows` 共用巢狀值:首輪 22 案全數存活(資料無巢狀值於 keys 內、回呼亦不修改 `rows`),補 RW12(keys 含巢狀物件欄 `o`,`rowDragChange` 內修改 `rows[i].o.x`,斷言 `opt.rows` 內 `o.x` 不變)後擊殺;「回呼引數為副本」類規則須有「修改引數後檢查原物」之案,只比引數內容抓不到.
- **`agReady` 之保護只包 `syncRowsPinn`,其餘不動**:先列出其後之全部動作與次序(`vo.pinnSnap.seen = vo.rows`、`vo.opacity = 1`、`state === 'showing'` 時 `watchFade()`、`vo.isReady = true`),以 `try { … } finally { … }` 原樣放入 `finally`,錯誤原樣往外傳——Vue 2 對事件處理中之錯誤以 `console.error` 記錄一次(`try/finally` 重拋原錯誤,不重複);吞掉錯誤(`catch {}`)之變異(M6)由「console error 恰 1 次」之斷言擊殺;`finally` 缺 `isReady`、`opacity`、`watchFade` 之變異(M12–M14)分別由 PN22–PN24 之「其後換產生函數照常重算」「`opacity` 為 1」「`state` 落定為 `shown`」擊殺;缺 `pinnSnap.seen = vo.rows` 之變異(M15)存活——**以探測證明為冗餘寫入而非測試缺口**:`changeOpt` 於首次渲染即排入 `$nextTick(syncRowsPinnByOpt)`,其首行無條件寫 `sn.seen`,故 `agReady` 進入 `finally` 時 `seen` 已等於 `vo.rows`(探測腳本於 dist 副本之 `finally` 首行記錄比較結果,5 個場景皆為真).**存活者先查「該行是否冗餘」再決定補案或判等價**,別為了擊殺而造出不可達之案.初始資料使置頂/置底產生函數拋錯時,修前 `agRowDataUpdated` 因 `isReady` 為 false 而返回,故其後換數據亦不重算——PN22、PN23 以「其後 `swapRows` 各重算 1 次」斷言此面.
- **dist 內嵌一份 `.vue` 原文**(樣式 sourcemap 之 `sourcesContent`,含字面 `\r\n`):對 dist 做字串取代之變異,錨點若取自原始碼寫法,常恰好命中該份副本而與實際執行之壓縮碼無關——取代成功、測試照綠,表面像「測試太弱」(M1 首次實跑 22/22 存活即此).變異執行器須:①錨點取壓縮碼(變數名為混淆後者,如 `Et`=`get`、`Vn`=`set`、`uo`=`isearr`、`UP`=`pickRowsByKeys`,隨每次建置可能改變,先以 `--check` 逐點核對命中次數);②**必先跑一個「必殺」之對照變異**(如寫回直接用 `full`),它存活即判執行器壞掉而非測試弱;③跑完以雜湊核對 dist 已還原.中途中止(`TaskStop`)時 dist 可能停在變異狀態,事後須以備份還原並核雜湊.
- **mutcheck 存活者之處置**:機械變異對 `mergeRowDragRows` 首輪 64/75 擊殺,11 存活——5 個為等價之捷徑變異(「兩邊相同時提早回傳」之各邊界條件,拿掉捷徑後結果仍同),**改寫碼移除捷徑**(使變異不再產生)比寫等價說明更乾淨;6 個為索引邊界(`i < n` 改 `i <= n` 等),僅當元素為 `undefined` 時可觀察,補 UM10(非物件元素,含 `undefined`)與 UM11(`full` 為 `cur` 之子集)擊殺.第二輪 57/57.
- **真滑鼠之限制與分工**:按住滑鼠時無法另行輸入,故拖曳途中之資料變更由宿主頁 `vm` 方法於 `dragLib.dragRow` 之 `afterMove` 掛鉤執行(仍為真拖曳,只有「途中改資料」是程式動作);終止回呼內之變更由 `window.__act` 於回呼內執行.每案之斷言含 `opt.rows` 之物件身分與次序、列數、`rowDragChange` 次數與引數、畫面欄文字、`rowsChange` 與 ag-grid 載入次數、無 console error,不只比畫面.
- **寫入測試前先量改前**:`redrun.mjs`(pre-change dist 副本之鏡像執行)確認 e2e-rowDragData 24 案於修前全紅(RW1_leave 見被拖曳列重複)、PN22、PN23 紅、PN24 綠(釘住保留行為,用途為守護 P22/P23).對「修前即綠」之格須以變異另證鑑別力(PN24 → P22/P23).
- **外審(sol,唯讀,B 類)對 ag157b 之收穫**(2026-12-15,7 條,耗時約 5 分,屬實 6、部分屬實 1、誤報 0):①**唯一之程式缺陷**是 `opt.keys` 別名(#2,見上);其餘 4 條為測試漏洞(#1 RW1 太弱、#3 不寫回案未驗陣列身分與 console 靜默、#4 PN22/PN23 未證明原錯誤交給 Vue、#7 UM9 之移動列恰落在被移除之範圍而無共有列換位),#5 為純函式對原始值 `±0` 之細節、#6 為 `indTo` 語意之後果(兩者未改,列已知邊界與待裁示).②**測試強化之手法**:不寫回之案斷言 `opt.rows` 仍為宿主所給之同一陣列(`window.__hostArr`,`===`)且 `ctx.logs` 為空(`assertNoErrors` 只擋 error 與 pageerror,擋不到 `console.log`/`warn`);「錯誤須交給 Vue」之斷言於測試頁掛 `Vue.config.errorHandler`(記錄 `err`、`vm`、`info` 後**原樣重拋**,故 console error 仍恰 1 次、不重複計),template `@gridReady` 之 `info` 為 `'v-on handler'`(不是猜的 `/gridReady/`,首版斷言即因此紅);**單元測試之大輸入案要以「前提斷言」守住資料確實使結果異於輸入**(UM9:移動列取自未被移除之中段,並斷言共有列次序異於 `cur`).③**審查者之嚴重度與本庫評分不同**:#6 審查者評「高」(依其「同步貼上覆寫錯列」之情境),核對後情境成立但僅在宿主於回呼內改動列又同步以位置呼叫依 grid 節點定位之方法時才發生,與主控裁示之 `indTo` 定義直接相關,本庫評為「中、部分屬實」並交主控裁示;屬實判定看證據,不看審查者自評之嚴重度.
- **改碼後變異錨點須重新求取**:dist 為壓縮碼,混淆後之變數名(`Et`、`Vn`、`uo`、`UP`、`It`、`br`、`ro` 等)隨每次建置而變;外審後改 src 再重建 dist,舊變異表之錨點全部作廢.作法:先以 `--check` 逐點核對「每處恰命中 1 次」且 dist 雜湊於檢查後不變,再整批重跑;**中途中止變異執行器會使 dist 停在變異狀態**,須以備份還原並核雜湊(本輪一次實發).
- **Windows 上以 `cmd.exe /c` 起 mocha 時,`--grep` 之 `|` 是 cmd 之管線,不是正則之或**:變異執行器以 `cmd.exe /c npx mocha … --grep 'RW4|RW8|RW9'` 起測,cmd 於 `|` 處切斷,mocha 收到殘缺指令而以離開碼 255 結束、**未產生報告檔**,執行器卻把「無報告」記成 `KILLED(1/0)`——M17、M18 兩項因此首輪假擊殺.**判讀變異批次結果時,凡「擊殺」列之失敗案例欄為空或標「無報告」者,一律視為無效執行、須重跑**,不當作被擊殺;grep 之正則改用不含 `|` 之寫法(如 `RW[489]_`),或不經 `cmd` 起(`spawn(process.execPath, [mochaBin, …])`).此誤報只在「該變異真被測試擊殺」之預期下才難察覺——存活或擊殺皆可能被它掩蓋.

### 2.13 貼上文字之解析(R30,2026-12-26)

- **空白是資料**:試算表複製之空白列與空白儲存格是使用者要貼的內容.解析表格文字時不得先 `trim`:`\t` 也是空白字元,對整列 `trim` 會刪掉列首之欄分隔,使整列左移.wsemi `sep` 逐段去頭尾空白並捨棄空段,適合解析人手輸入之清單,不適合表格文字.
- **只看首列不足以重現**:任務原述為[首列首欄空白左移],實測任一列皆會左移(逐列去空白),列尾空白與空白列亦錯位;盤點以[位置(列首、列中、列尾、整列、檔尾) × 列]逐格實測.
- **以 undefined 寫入是另一種錯位**:欄數取自首列而逐列不核對時,較短之列會把 `undefined` 寫入資料列,畫面為空白而 `opt.rows` 之值不是空字串;斷言須比對宿主 `opt.rows` 之值,不只看畫面.
- **剪貼簿之換行隨平台而異**:Windows 之 Chromium 以頁面寫入純文字時將 `\n` 一律轉為 `\r\n`,測試之儲存格內換行因此為 `\r\n`;預期值依 `process.platform` 決定,元件照原文保留.
- **不依賴 dist 之驗法**:改 src 而不得改 dist 時,以 `test/tools/srcDist.mjs` 自 src 打包至暫存夾,`E2E_DIST_DIR` 指向該夾即可跑全部經 `openPage` 之測試;修前版(現行 dist)與逐點改回之版本亦以同一變數餵入.

### 2.14 欄位取值與選項提示統一(R01、R32、R33、R35、R37,2027-01-01 ag2014)

- **「整個表格不顯示」之成因以讀取者之堆疊判定,不以推論**:列之欄位讀取即拋錯而表格不顯示時,在該取值函數內記下呼叫堆疊,才看出除過濾外另有兩處讀取——ag-grid 建立欄位時以第一列推斷資料型別(`inferCellDataType`),ag-grid-vue 對 props 之 deep 監看會走訪各列之自有欄位(凍結之列除外).測試若讓全部列皆拋錯,修好過濾後表格仍開不起來,看似沒有修好;拋錯者應放第 2 列起,自有取值函數者把列凍結.
- **元件(`.vue`)之函數與方法可於 node 執行**:`test/tools/vueScript.mjs` 執行 `<script>`,取得未匯出之模組層函數與 methods、computed,以假實例呼叫.選項讀取改用 `getOptReader` 前後之採用值比對即以此進行:新舊兩版之元件碼各跑 12 鍵 × 57 值共 684 格,不到 1 秒;同一比對以真瀏覽器逐格開頁約需 20 分鐘.比對前先確認每鍵之結果至少有 3 種,否則「全部相同」不能證明什麼.
- **事件晚多少,以 microtask 與計時器兩種標記夾住**:於變更後先等 `$nextTick` 與其後 20 個 microtask,再看事件是否已到;`rowChecked([])` 皆在其後之計時器到達(ag-grid 之事件以 `setTimeout` 送出).毫秒數隨機器負載而變,文件只寫「計時器」.
- **待驗之主張先實測再寫入文件**:原以為改變欄位、隱藏欄或固定欄也會清空勾選,實測只有換列陣列與改變 `filterall` 才會;原以為非物件之列改用共用函數後畫面變空白,實測畫面由 ag-grid 自行取值而不變,變的是 `getNowData` 與下載.
- **驗「退回欄 id」與「以文字查數值 key」兩條路徑者,欄 id 須與 key 之文字不同**:欄 id 恰等於該文字時,拿掉其中一條路徑仍由另一條補上而全綠(VF15 原為此,改回舊寫法才發現).
- **單元測試於每案前 `getOptReader.resetWarned()`**:提示每行程一次,不重設者同一行程內第二次執行即紅,機械變異檢查之單一行程模式因此逐批作廢而退回逐行程(每項由毫秒級變為約 5 秒).

### 2.15 對照表之空值、數值之 key、rowsChange 之成因(R32、R37、R38,2027-01-02 ag2116)

- **ag-grid 之事件延後送達,但由誰接收於發出當下即排定**:`rowDataUpdated` 送達時,表格之狀態可能已是其後之動作所致,讀當下之 `vo.rows` 或旗標皆會誤判成因;於引發事件之呼叫前掛上監聽、呼叫後解除,則只收到該次者.連續換入兩次、貼上後隨即換入,皆須以此方式才分得開.
- **`colDef.context` 之內容會使 ag-grid 印出警告**:要把原值帶在欄位定義上者,放 `cellRendererParams`.
- **數值之 `field` 使整個表格無法建立**(ag-grid 於其上呼叫 `indexOf`),不是只壞該欄;NaN、布林、物件亦同,`null`、`undefined`、`''` 則照常建立而該欄空白.改前先逐型別實測,才知哪些屬本輪範圍.
- **`null` 之表頭不是空白**:`headerName` 為 `null`、`undefined` 時 ag-grid 以欄名改寫為首字大寫之文字(`a` 為 `A`),與未給 `kpHead` 者不同;下載檔又另以空白輸出.驗空值須畫面與下載檔各看一次.
- **改用共用函數之前,以讀取即拋錯、稀疏陣列、非陣列逐值對拍**:`pickRowsByKeys` 對讀取拋錯者給空字串(自寫者拋錯),對有空位之 `keys` 拋錯(自寫者視為 `undefined` 之欄).前者會使上傳把錯誤寫成空白資料,以其 `onError` 取回;後者於讀入 `keys` 時以 `Array.from` 補為 `undefined`.
- **就地 `push` 於 `opt.rows` 不更新表格**:ag-grid 以參照比對列陣列.測試要造「換入數據」者一律換新陣列,否則改前改後皆不觸發而看不出差別.
- **node 內 `$nextTick` 之回呼拋錯會使同一批其餘回呼不執行**,其後之 `await vm.$nextTick()` 永不完成,測試以逾時收場而看不到原錯誤;真瀏覽器內只記於 console.假表格缺 `ensureIndexVisible` 時,同一檔其後數案因此連帶逾時.成批逾時者先查回呼是否拋錯,不先加長時限.
- **事件接線由單元案直接呼叫方法驗**:以元件之 `data`、`created` 與 `methods` 組成假實例(`unit-keyWiring`),不起瀏覽器即可逐站點驗 key、from 與呼叫次序,機械變異亦由此判殺;真瀏覽器之案仍驗觸發次數.

## 3. 相依套件之非顯而易見行為

### wsemi

- **`isearr` 單元素特例**:長度為 1 且唯一元素為「空」(`{}`、`''`、`null`、`[]`)時回 false.`ltdtmapping([{}], keys)` 曾因此回 `[]`,wsemi 1.9.137 已改為 1 列(列數與輸入相同;但非物件之列得 `{}`,取值函數由類別定義者取得空白,故本套件用 `pickRowsByKeys`,見 R04);`[[]]` 為 false 而 `[[],[]]` 為 true.不可拿 `isearr` 當「非空陣列」或二維判準.
- **`ltdtkeys2mat`**:任一列非物件(`null`、陣列、字串)即整批回 `[]`(不是只丟該列;2026-11-16 以 1.9.61 實測);`{}` 自 1.9.61 起為有效列(各欄給 `empty`,原判無效),本套件之下載列皆含 useKeys 全部之鍵故不受影響.`returnWithStateAndMsg` 對 `[]` 也回 error,不能用來區分「無數據」與「列無效」.
- **`ltdtkeys2mat` 之值表示法**(1.9.61 起,2026-11-16 實測):`null` ⇒ `'null'`(本套件先轉空白,故不出現)、自有 `undefined` ⇒ `empty`、`NaN` ⇒ `'NaN'`、`±Infinity` ⇒ `'Infinity'`／`'-Infinity'`、Date ⇒ 不帶引號之 ISO 字串、函數 ⇒ `'null'`、BigInt ⇒ `String(v)`、物件與陣列 ⇒ 鍵排序後之 JSON;有限數字 `0` 仍為數字.1.9.60 以前為 NaN ⇒ `'null'`、Infinity ⇒ 空白、Date ⇒ 帶引號之 JSON(本庫 `V_types_raw`、`V_types_disp` 之期望曾記舊表示,wsemi 升版後轉紅,2026-11-16 改為新表示).**升 wsemi 後若下載檔內容之測試轉紅,先以 `node_modules/wsemi` 實測該函數對各型別之輸出,再判斷是期望過時或產品缺陷**;`ltdtkeysheads2mat` 不在本套件之下載路徑上(`downloadExcelFileFromData` 只在 `iseobj(data[0])` 為真時才走,本套件傳二維陣列,首列為陣列,`iseobj` 為 false).
- **`cstr`**:非字串、非數值、非 Symbol、非 BigInt 一律回 `''`(Date 會變空字串).
- **`haskey`** 用 `key in obj`(含原型鏈、不解析路徑);`ltdtmapping` 取值用 lodash `get`(會解析 `a.b` 路徑).判斷「列有沒有這個鍵之值」要與取值一致,用 `get(row, key) !== undefined`.
- **`ispm`** 只認原生 Promise 與帶 then 之函數,不認一般 thenable 物件;非同步路徑一律用原生 `await`.
- **`isDate`** 預設會解析字串(`'2024-01-02'` 為 true);判斷 Date 實例要用 `isDate(v, { onlyCheckDateObject: true })`(1.9.10 起).
- **`isp0int`** 接受整數字串(`'1'`);`Infinity` 預設會通過,加 `{ useLimitSafe: true }` 才排除.
- **`downloadExcelFileFromData`** 寫檔器拒絕時以 resolve 回 `{ error }`;觸發下載(Blob、createObjectURL)或 Node 寫檔之例外則使 async 函數 reject,所以 `.then` 檢查 `{ error }` 與 `.catch` 兩者都要(2026-10-07 更正:原載「.catch 幾乎是死碼」不成立).分頁名不合法、欄數超限要到 hucre 寫檔時才失敗,所以要在呼叫前同步檢查.
- **`isstr`／`isestr` 只收原始值**(wsemi 1.9.69 起,判斷函數一律只收原始值;1.9.68 以前以 `Object.prototype.toString` 判斷,`new String('x')` 亦為 true):包裝物件為 false.hucre 要求 `typeof === 'string'`,本套件仍以 typeof 判斷(兩者現已一致,不依賴 wsemi 之行為).wsemi `getExcelWorkbookFromData` 之 `sheetName` 以 `isestr` 守門,`new String(...)` 與 `5`、`{}`、`null` 同樣視為未給而用 `'data'`(2026-11-19 以 1.9.69 實測,修前放行至 hucre 才報錯).本套件原 `descInvalid` 以 `isstr`／`isnum` 決定提示中顯示原值或型態,故 `new String('boxed')` 於提示中由 `boxed` 變為 `[object String]`(升 wsemi 後以「包裝物件」字面盤點測試,會找到此類期望字串;2026-11-24 R28 起 `descInvalid` 已刪,提示只印 `diag.shape` 之形狀,包裝字串為 `(boxed)`).
- **`domShowInputAndGetFilesU8Arrs`**:取消選檔以空陣列 resolve;檔案超過 1000 MB 以「索引→訊息」物件 reject;每次呼叫先移除前一個隱藏 input.
- **讀檔器 `getDataFromExcelFileU8Arr`**:首列為表頭,空表頭之欄略過,重複表頭自 1.9.137 起改名(第一欄用原名,其後為 `memo_1`、`memo_2`,與其他表頭同名者序號續增;原為後者覆蓋前者),不 trim;整列皆 null 之列略過,含空字串儲存格之列保留;值預設讀成字串.**1.9.9 把日期讀成 `''`**(2026-08-17 改用 hucre 時之退化),**1.9.10 起讀為 `'YYYY-MM-DDTHH:mm:ss.SSS'`**(UTC 分量,與時區無關),日期表頭亦同.
- **寫檔器**以 Date 之 UTC 瞬間換算序號:在 +08:00 以本地午夜建立之 Date 會寫成前一天 16:00.

### hucre(wsemi 之 xlsx 讀寫器)

- 儲存格值型別只有 `string | number | boolean | Date | null`;套日期格式之數值讀為 Date,其 UTC 分量即 Excel 畫面上之日期時間.
- 分頁名規則在 `dist/_validate.mjs`(長度以 `name.length` 計 UTF-16 碼元至多 31、不含 `[ ] : * ? / \`、首尾非單引號、不可為 history).`downloadCore` 照抄此規則,**hucre 升版時要比對是否改變**(1.1.0→1.2.0 未變);逐項比對與現存之不一致見規則帳本 R16.
- lodash `size` 對字串計 Unicode 碼位(16 個 😀 為 16),與 `.length`(32)不同;要與 hucre 之長度判準一致須用 `.length`(2026-10-06 實測).
- **寫檔器逐格以 colToLetter 驗欄索引**(對象是最終二維陣列之每一列,不是 keys 數);列數自 1.4.0 起亦拒絕超過 1048576 列者(原不檢查,只有讀檔器拒讀);兩者皆於寫檔途中才拒絕,呼叫端已無從得知,故本套件於寫檔前自行檢查(R15).百萬列之二維陣列可共用同一個列陣列,瀏覽器約 1 秒即產出,記憶體不是瓶頸(2026-10-07 複審實測推翻「無法實測」之推測).
- **一般物件會被當成 inline cell**(取 value、formula、style、richText…):`{ value: 'x' }` 寫成 'x'、帶 formula 者寫成公式(讀回空白)、style 非物件則寫檔拋 `Invalid value used as weak map key`;其餘物件、陣列、NaN 等寫成空白格;'#N/A' 等寫成 Excel 錯誤值、讀回仍為原字串.詳見規則帳本第 6 節 #10、#12.

### ag-grid community 31.3.4

- **欄位定義之值為 null 者依鍵而異**:`getColDefValue` 以 `colDef[key] != null` 判斷,`sortable: null` 取其預設 true(仍可排序);`filter`、`floatingFilter`、`editable` 為 null 者等同關閉.對照表之值為 null 時之逐項結果見規則帳本 R32.
- `getColumnState()` 之順序不反映固定欄位置;畫面欄序要用 `getAllDisplayedColumns()`(與 ag-grid 匯出相同).本套件 `kpHeadFixLeft` 會設 `pinned: 'left'`,w-table-vue 之 `fixIds` 即轉為 kpHeadFixLeft.
- valueFormatter 之 row 為 `params.data`(完整列),下載時格式化函數也必須拿完整來源列,否則讀其他欄之格式化結果會與畫面不同.
- `getApi()` 在元件銷毀後回 null;掛載後、gridReady 前 api 已存在.`downloadData` 不需要 grid api,可於表格就緒前呼叫.
- **`getColumnFilterInstance(key)` 對沒有過濾器之欄(`filter: false`)或不存在之 key 永不 resolve**(`getFilterInstanceImpl` 找不到 column 或 filterPromise 時不呼叫 callback);對有過濾器之欄以 `setTimeout(callback, 0)` 回呼.逐欄 await 它會整個卡住,讀過濾狀態改用同步之 `getFilterModel()`／`getColumnFilterModel(key)`(2026-10-06 實測 getFilters 因此不結束、filterChange 永不觸發).
- **資料型別推斷等待首批數據時**(表格建立時 rows 為 [] 且未指定 cellDataType),`setColumnFilterModel` 把請求排入佇列,回傳之 Promise 要到首次給予數據列才 resolve;`setFilterModel` 亦排隊但同步返回.
- **`setFilterModel` 於模型確實改變時自行呼叫 `onFilterChanged`**;`setColumnFilterModel` 不會,須自行呼叫.兩者都呼叫會使 filterChange 發 2 次(2026-10-07 之 clearHeadFilterAll).
- **`getFilterModel()` 之鍵序為過濾器之建立順序**,不是欄序;要依欄序輸出須自行依 keys 迭代,且以 `fm[key]` 取值(key 含 '.' 時 lodash get 會解析為路徑).
- **computed 內同步呼叫 async 方法時**,該方法在第一個 await 之前讀到的響應式資料都會成為 computed 之依賴(2026-10-07:changeFilterall 經 getFilters 之 `cloneDeep(vo.keys)` 依賴了 keys,opt 換新陣列即多發事件);不要的依賴要放到 await 之後讀.
- **`api.destroy()` 後**:`$refs.agv.api` 仍在,`isDestroyed()` 為 true,其餘方法被換成「console.warn 後回 undefined」;判斷表格可用要同時看 null 與 `isDestroyed()`.
- `uploadData` resolve 時表格已更新,`opt.rowsChange` 於其後觸發;resolve 之陣列即 `opt.rows` 本身.

- **ag-grid 之 colId 不等於欄位 key**(2026-12-30 實測,31.3.4):key 重複之第二欄,以及 key 與 `Object.prototype` 成員同名者(`constructor`、`toString` 等),colId 為 `<key>_1`.由 key 找欄、由欄取 key 一律經 `colDef.field`;`getFilterModel`、`applyColumnState` 以 colId 為鍵,須先由欄取得 colId.
- **給 `valueGetter` 之欄 ag-grid 不推斷資料型別**(同上實測):編輯器與過濾器因此不同,故只給不得不給之欄.`suppressFieldDotNotation` 使含「.」之 field 為字面鍵.
- **`redrawRows` 之後該幀儲存格為空**:內容由 ag-grid 排至下一幀填入;要同一幀填好,於其後呼叫 `flushAllAnimationFrames`.逐幀記錄(`requestAnimationFrame` 內讀儲存格文字)才看得到,等靜止後再驗之測試看不到.
- **給 ag-grid 新的列陣列即重新載入並觸發 rowsChange**:computed 每次回傳新陣列時,使用端於 rowsChange 內重繪並給新 opt 者會無限循環;結果未變即回傳同一陣列.
- **儲存格渲染組件於值更新、開始編輯時亦會銷毀**,不等於該格被回收;在 `beforeDestroy` 清除掛於儲存格元素上之東西前,先判斷是否已由新組件取代或正在編輯.
- **`domTooltip` 於內容為空字串時改取元素自身之 HTML**:沒有內容者不要呼叫.

## 4. 下載與上傳路徑之契約

已移至 `sgud/rule/rulebook.md`(R01–R04、R12–R17,含站點、盤點指令與測試格表),本檔不重複記載.當時之分析檔(`tmp/dl-修正-全盤.md`、`tmp/ul-修正-全盤.md`)可能已清除.

- **修「完成後立即讀到舊資料」要分 opt 是否經 Vue 響應式處理兩種測**(2026-12-30,uploadData):使用端以計算屬性或模板內之物件(未在 `data` 內)給 opt 時,寫回 `opt.rows` 不會通知元件;只測響應式者修前即綠,會誤判為不成立.

## 5. 下游 w-table-vue 之連動

- w-table-vue 與 w-component-vue 由其他 agent 負責,**本 repo 之 agent 不得修改**;需要連動時在本 repo 根寫 `建議w-table-vue調整.md` 這類文件(使用者可能改名),內容引用以函式名、prop 名定位,因該檔行號經常漂移.
- `WTableEdit.downloadData(mode)` 以 try/catch 包住呼叫、同步呼叫完即發 success,所以本套件同步拋錯就會變成 error 事件;其 catch 丟棄 err 內容.
- `WTableEdit.uploadData(uploadModeSelect)` 包裝 beforeUpload:未給呼叫端 hook 時去除「useKeys 各值皆空」之列,處理後無數據即 reject 哨兵 `errNoEffData` 並以參照比對;`uploadModePreset` 只放行 `'replace'`、`'append'`.
- 驗收時可在本 repo 之測試頁逐字仿照 WTableEdit 之呼叫形狀與包裝,但要在文件中註明「仿照所測,非在 w-table-vue 內執行」.

## 6. 使用者之裁示與偏好

- **選項處理之統一風格**:無效即預設＋console 說明(見規則帳本 R01).即使 uploadMode 誤植會以 `'replace'` 清掉表格,使用者知悉後仍採此風格.擬方案時直接遵循,不要再提「無效選項 reject」.
- **呼叫端責任**:kpCellFormat 之回傳值原樣使用,套件不偵測、不轉換(例如不檢查 Promise);空值交不交給格式化函數由呼叫端決定.
- **不問 commit**,使用者自行提交;使用者也可能自行改名或移動 agent 產出之文件,先 `ls`／`git status` 確認現況再動.
- 外部提報文件(`建議*.md`)會被使用者更新;收到「請確認」時先 diff 新舊版本,只回報實際改動與對方案之影響.

## 7. 派工複審(n 個 Opus＋m 個 Sol)

- **隔離**:每位審查者一個 `git worktree`(以 HEAD 建立,**不含未提交之改動**;使用者可能在派工前剛提交,先看 `git log -1`),`node_modules` 以 junction 指向主 repo.
- **複製檔案會保留修改時間**:`fs.copyFileSync` 保留 mtime,git 可能不顯示為已修改;要確認內容以 `git hash-object` 比對.
- **限制句要點名暫存資料夾**:只寫「worktree 以外」擋不住寫入 `%TEMP%`、scratchpad(2026-10-06 兩位 Opus 皆犯);須寫明下載、暫存一律放 worktree 之 `tmp/`.收回後核對主 repo `git status` 與 `ls -A node_modules | wc -l`.
- **點名禁用仍擋不住第三方工具,須以環境變數導向**(2026-10-07 規則帳本修正之 2+1 審查,提示詞已點名禁用 `%TEMP%`,opusB 首輪 Playwright 仍於 `%TEMP%` 留下 `playwright-artifacts-*`、`playwright_chromiumdev_profile-*` 各 1 個,自承;之後改導向):Playwright 之瀏覽器 profile 與下載暫存預設寫 `os.tmpdir()`,且於模組載入時即決定,故跑測試前就要設好環境變數.派審提示詞除限制句外附現成寫法:所有 node 與 Playwright 一律經 `TEMP=<worktree>/tmp/systmp TMP=<同> node ...` 執行(第一次就要設,不是發現後才改).收回後另查系統暫存區有無當日之 playwright 目錄;事後要刪時,Claude Code 之安全檢查會擋含變數路徑之 `rm -rf`,只能留給使用者手動刪.
- **探測**:以與正式派工逐字相同之限制句,驗讀檔 canary、寫檔落地、能跑 node 與 Playwright;Sol 之探測順便確認額度.
- **清理 junction**:本 repo 路徑含中文,自 Git Bash 執行 `cmd //c rmdir` 會失敗(找不到路徑);改用 node 以 `lstatSync(p).isSymbolicLink()` 確認後 `rmdirSync(p)`(非遞迴,只移除連結).**不可 `rm -rf`**,會沿 junction 刪掉主 repo 之 node_modules.之後 `git worktree remove --force`、`git worktree prune`.
- **採納**:每條發現都對照原始碼或實測核對後才採納;審查者意見分歧時,以有原型實測之一方為重(例:列判準 `isobj` 與 `iseobj`).
- **等待**:VS Code 外掛內 cron／ScheduleWakeup 不會觸發;派工以 `nohup` detached 執行,等待用背景 Bash 迴圈(`timeout` 7200000、單段 6900 秒).

## 8. 自有套件升版(wsemi 等)

- 使用者發布後 npm 可能延遲數分鐘才出現新版:以背景迴圈每 120 秒執行 `npm view <套件>@<版本> version --prefer-online`(`--prefer-online` 略過本機快取),出現即 `npm i <套件>@<版本>`;**以 `node_modules/<套件>/package.json` 之 version 判定安裝成功**,不看 npm 離開碼.
- 安裝後要確認:npm 上之內容與本機開發 repo(wsemi 在 本機之 wsemi 開發 repo)之提交一致(比對改動之原始碼檔),以及**連帶升版之相依**(wsemi 1.9.10 把 hucre 升為 1.2.0),再重建 dist 跑完整回歸.

## 9. 踩過的錯

- **數字要從輸出重數,不要憑記憶**:曾把 kpCellFormat 驗收之 11 項回報成 13 項.
- **引用要核對 file:line**:曾把 lint 規則出處寫成 `.eslintrc.js:159`(實在 eslint-config-standard),把範例路徑寫成 `test-html/`(實在 `docs/examples/`),皆被審查者指出.
- **方案只沿投訴那一句走會漏格**:下載修正初版只修了表頭錯位、空陣列還原與無訊號失敗,審查者補出 disp 依可見欄取值、表頭陣列別名、固定欄序、null 寫成 `'null'`、格式化函數之 row 等漏格;動手前先依系統列舉輸入空間(入口 × 欄位狀態 × 掛鉤行為 × 選項 × 值型別),並以同類產品(ag-grid 匯出、SheetJS)對照.
- **issue 指出的站點只是入口之一**(2026-10-28 #13):建議書只列「函數被存成表、以真值判斷」,盤點整條貼上路徑後才發現另一個同族缺陷——寫入以 `node.id` 索引全集,filterall 時寫錯列,使逐列唯讀亦可被繞過;評估一條路徑時要確認「被判斷的那一格」與「被寫入的那一格」是同一格.
- **修一處要回看兄弟路徑**:表頭改用 `useKeys` 時,把原本只在 raw 之別名問題帶進了 disp;兩條路徑收斂成共用流程後,要逐條比對兩者原本之差異(取值來源、複製深度、格式化之 row)是否都該保留.
