# 累積經驗

本檔為執行工作時特有之累積經驗,留給後續之嘗試、執行與判斷,由agent自行編列、擴充與維護.

各條為實際踩過或實測確認者,附日期.行號會隨改版漂移,引用時以函式名或檔名定位.

## 1. 建置、lint 與文件

- **建置 dist**:`node toolg/gDistRollupComps.mjs`(以 cwd 相對路徑讀 `./src/components/`、寫 `./dist`,約 15~60 秒).dist 會把 wsemi、hucre 一併打包,**相依套件升版後必須重建**,否則測到的是舊行為.
- **lint**:`node_modules/.bin/eslint --no-fix --ext .vue src/components/WAggridVue.vue`.既有 2 個錯誤(`vue/no-unused-components` 之 CellSlotRenderer、HeaderSlotRenderer)為原本就有,只允許這 2 個.
- **拋錯形狀**:`.eslintrc.js` 繼承 `standard`,`no-throw-literal` 為 error(定義在 `node_modules/eslint-config-standard/.eslintrc.json`,不在 `.eslintrc.js` 本身),同步拋錯須 `new Error(...)`;`prefer-promise-reject-errors` 已關閉,所以 `uploadData` 可 reject `{ msg, err }`.
- **重產範例**:`gDistApp` 會清空 `docs/examples`,必須依 `script.txt` 順序執行 `gDistApp → gExtractHtml → gDocExams`.
- **對外文件與 JSDoc 之規則**:見 `sgud/rule/rulebook.md` 之 R05(共用契約只寫一處)、R18(範例即對外文件、README 不改).

## 2. 實測方法(Playwright)

### 2.1 正式測試(`./test`,2026-10-06 起)

- 結構與規則依全域技能 role-coder-for-test-e2e,落地映射(共用層函式、偏離與依據)見規則帳本之 e2e 映射節;執行 `npm test`,單檔 `npx mocha test/<檔> --reporter spec --timeout 180000`,單格加 `--grep "<代號>"`.
- **新測試要先在修正前之 dist 上跑一次**:「修」之格必須紅、「保留」之格必須綠,才證明測得到缺陷(2026-10-06 之 e2e-filters、e2e-lifecycle、下載上限、showKeys 輸入皆如此驗過).
- **以 `vm.runInNewContext` 讀入之 fixture**,其物件原型屬另一個 realm,`assert.deepStrictEqual` 會因原型不同判為不等;以 `JSON.parse(JSON.stringify(...))` 轉回本 realm(`loadFixtureData`).
- **範例頁於掛載時就可能下載**:download 事件之收集要在 `page.goto` 之前掛上(`openPage` 之 `ctx.downloads`),在點擊時才掛會漏掉.
- **自帶計時器之範例**(數秒後才改數據):`waitGridIdle` 會一路等到最終狀態而錯過中間狀態;要觀察中間狀態時開頁只等首批儲存格(`openPage` 之 `idle: false`),再以偵測等待各狀態.
- **範例頁之標題**:`.bkh` 之 innerText 含「example code」等按鈕文字,取第一行才是標題.
- **元件銷毀後之情境**:掛載後隨即 `$parent.$destroy()`,掛載時排定之非同步工作(過濾事件)會在銷毀後才執行,其 console 訊息落在呼叫之後;宿主頁之處理函數於呼叫後再等約 300ms 才寫結果,訊息才收得到.

- **發布流程改寫範例頁引用時,測試之外部資源對照表須同步**(2026-11-02 ag268,全庫連動跟跑測試 26 案紅):發布腳本 `toolg/gDocExams.mjs`(實檔名;呼叫 w-package-tools `genDocsExams`)把範例頁內其他自有套件之 jsDelivr/unpkg 網址改為 `https://<擁有者>.github.io/<套件>/dist/<檔>`、本套件 dist 保持相對路徑 `../dist/`.`e2e-setup.mjs` 之 `EXTERNAL` 只認舊形時,範例頁 e2e 一律以「未對照之外部資源」或「`jv is not a function`」(w-jsonview-tree 被中止所致)紅;**產品程式無誤**.查因順序:①看 `docs/examples/ex-*.html` 的 `<script src>` 實況(Grep 或一支只讀腳本列出全部引用與頁數)②讀 `node_modules/w-package-tools/src/genDocsExams.mjs` 與其 `test/unit-genDocsExams.test.mjs` 確認改寫規則(不臆測)③比對 `EXTERNAL`.處置:對照表補新形、移除不再出現之舊形(留著會成過期項);產製器 `exampleBuild.mjs` **直接呼叫 `genDocsExams`** 而非複製其改寫規則,規則再變時產製結果自動跟隨,測試只需同步對照表(`unit-appExamples` EXT1 在 node 先紅,指名未對照之網址,不必等整批 e2e 紅).
- **本套件 dist 改為相對路徑後,`routeExternal`(只攔 http/https)見不到它,另以 `file:` 路由改由專案 `dist/` 供應**(2026-11-02 ag268):範例頁以 `../dist/w-aggrid-vue.umd.js`(file:)載入,`openPage` 的 `routeLocalDist` 對 `file:` 且以 `/dist/w-aggrid-vue.umd.js` 結尾的請求 `route.fulfill` 專案 `dist/` 的內容並記 mapped `'w-aggrid-vue'`;`assertRouted`(`e2e-setup.mjs` 共用)驗未對照為 0 且 dist 恰載入一次.**`page.route` 可攔截 `file:` 子資源請求且 `route.fulfill` 有效**(以尾端標記實測).探測時須先供應 vue(UMD 依賴全域 Vue,缺了 `window['w-aggrid-vue']` 不會定義),否則會把「元件未定義」誤判成「攔截無效」——本輪第一版探測即因此誤判,後以補上 vue 之對照組(無路由/fulfill/continue 三模式)才釐清.
- **不以 `docs/dist` 與 `dist/` 逐位元組相同作為測試之把關**(2026-11-02 ag268 首版曾如此,後撤回):`docs/dist` 是 genDocsDist 自 `dist/` 複製之發布副本,改 src 重建 dist 後在發布前必然落後;本套件測試又不得手動更新 `docs/`,把關會使範例頁測試在下一輪改 src 時永遠紅.改以路由供應專案 `dist/`,副本新舊不影響測試;`docs/dist` 檔是否存在仍由 EXT2 驗(頁內相對路徑不致懸空).
- **取得測試鎖之前,工作樹就已是被測對象**(2026-11-02 ag268):`quiet-run --lock` 排鎖等待中(可達數分鐘)若修改測試檔,取得鎖後跑的就是改後的檔,「修前」基準因此污染(mocha `--parallel` 的工作者行程於不同時點才載入共用模組,同一輪可能前後版本混用).要取修前基準:送出前先確認 `git status` 乾淨,送出後到該輪結束(`summary.txt` 出現)之間**不改任何測試樹之檔**(工作在 `./tmp/` 備稿、改 sgud 不受影響);已污染者停掉重跑(`TaskStop` 後 `quiet-run --release-stale --cwd <repo>` 回收殘留鎖),不拿混合版本當基準.
- **變異驗證改測試檔後的還原**:以暫存備份 `cmp` 驗位元組一致(用 `Edit` 刪除整行可能連同換行一起吞掉,2026-11-02 實測 `Edit` 還原一行後與備份差一個換行),不一致就從備份複製回來.

### 2.2 tmp 驗收腳本(舊法,可能已清除)

- **啟動**:`chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })`,測試頁以 `file:///` 載入 `../dist/w-aggrid-vue.umd.js` 與 `../node_modules/vue/dist/vue.min.js`.
- **下載**:`page.waitForEvent('download')`＋`saveAs`,再以 wsemi `getDataFromExcelFileU8Arr(u8a, { fmt: 'array' })` 讀回比對.**分頁名欄位是 `sheetname`,不是 `name`**(2026-10-06 曾因此誤判 2 格).
- **上傳**:先 `page.waitForEvent('filechooser')`,再以 `page.click` 真滑鼠點擊(瀏覽器須使用者啟動才開窗),然後 `chooser.setFiles(檔)`;模擬取消選檔為對 input 派發 `cancel` 事件.測試用 xlsx 以 wsemi `getExcelWorkbookFromData`＋`getExcelU8ArrFromWorkbook` 產生;矩陣中之 `null` 會寫成「沒有儲存格」,可用來造出讀回為 `{}` 之列(表格旁之備註欄).
- **讀畫面欄序**:ag-grid 移動欄位時只改表頭格定位、不重排 DOM 節點,**須依 `getBoundingClientRect().left` 排序**,不可依 DOM 順序(2026-10-06 曾因此誤判 1 格).固定欄(pinned)在獨立容器,DOM 順序剛好正確,容易誤以為 DOM 順序可靠.
- **官方範例回歸**:`docs/examples/ex-*.html` 載入 `../dist/w-aggrid-vue.umd.js`(即 `docs/dist`,發布時才自 `dist` 複製;原為 CDN 固定版號),直接開啟只測到上次發布之版本;須以 `page.route('**/dist/w-aggrid-vue.umd.js', ...)` 導向本地 dist,並與修改前之 dist(`git show <commit>:dist/w-aggrid-vue.umd.js`)逐字比對下載檔與 `#ckmsg`.
- **無使用者啟動**:Playwright 之 `page.evaluate` 本身帶有使用者啟動,不能用來測「不開窗」;須在頁內以計時器延遲 5 秒以上呼叫.
- **時區**:Windows 上之 Node 以 `TZ=UTC` 可切換時區;`TZ=America/New_York` 等 IANA 名稱在本機未生效(偏移仍為 -480),時區比對以 +08:00 與 UTC 兩組為準.
- **比對腳本須先自我驗證**:以修改前之輸出跑比對腳本,FAIL 之格必須恰好等於分析表上「修」之格、PASS 恰好等於「保留」之格,再拿來驗修改後.
- **期望值由規格推導,不由輸出回填**;實測與程式碼結論衝突時先懷疑量測方法(2026-10-06 首輪 3 格失敗全是量測錯誤).
- **舊驗收腳本有修正前/後兩種期望**:zz_focus、zz_upload_cancel 以 `--expect-fixed` 切換,不帶參數時驗的是修正前之症狀,對現行 dist 會報 FAIL(2026-10-06 重跑 zz_focus 時出現 2 項 FAIL,帶參數後 8/8).重跑前先讀腳本開頭之參數說明.
- **計數前先看輸出格式**:各腳本 PASS 之寫法不一(`PASS <名>`、`== <名>: PASS`、JSON 之 `"ok": true`),套單一 grep 樣式會算錯(2026-10-06 zz_accept 曾被算成 0/0,實為 9 段皆 PASS).各腳本之指令與判定見規則帳本第 7 節.

### 2.3 標頭與資料區水平錯位(issue #9,2026-10-20)

- **Playwright `locator.click()` 會把只露出一部分之元素捲入可見(置中),且連 `overflow:hidden` 之容器一併捲動**:標頭容器 `.ag-header-viewport` 被單獨捲動(hv>0),資料區 `.ag-center-cols-viewport` 不動(cv=0).ag-grid 只做資料區→標頭之單向同步(`horizontallyScrollHeaderCenterAndFloatingCenter`),故欄名對到相鄰欄資料.原生 ag-grid 同樣重現,與本套件標頭範本無關.規則見 R21.
- **真滑鼠點擊(`page.mouse.click` 於露出之部分)、鍵盤 Tab/方向鍵都不會單獨捲動標頭**:前者瀏覽器之滑鼠聚焦不捲入可見,後者 ag-grid 先 `ensureColumnVisible`.重現「半露欄名」一定要用 `locator.click()`(或程式 `scrollIntoView`/`focus()`),用座標點擊測不到.
- **標頭可捲範圍可能比資料區大 4px**(7 欄×150px、表寬 950 時 hv 最大 106、cv 最大 102):資料區已在最右時對末欄做 `scrollIntoView({ inline: 'center' })`,hv=106、cv=102 且資料區不再有 scroll 事件可觸發 ag-grid 同步,故補償須有第二階段(標頭還原為資料區位置).
- **ag-grid 水平捲動只認一個來源(`isControllingScroll`)**:使用者拖曳橫向捲軸(`.ag-body-horizontal-scroll-viewport`)後 500ms 內只認捲軸,其餘認資料區;被拒之寫入不更新捲軸位置、頂/底釘選列 translateX、欄虛擬化(實測 fake=300、cv=276、最右欄未渲染,但標頭與資料區 scrollLeft 相等,只比 hv/cv 或欄名/資料左緣量不出來).程式要移動水平位置時,資料區與捲軸元件兩處都寫,當下掌控者會走完整同步.
- **Playwright headless 以 `--hide-scrollbars` 啟動,無法用真滑鼠拖曳原生捲軸**(thumb 拖曳後 scrollLeft 不動);測捲軸路徑以程式捲動捲軸元件模擬(L5,登錄為偏離).
- **外審副本放在 repo 之 `./tmp/` 內時,審查者會沿父目錄找到 node_modules、dist、Playwright 而自行跑真瀏覽器**(2026-10-20 sol 與 minimax 皆如此,產出有實測價值但未持有 web 測試鎖);提示詞要明寫是否允許,或把副本放到無法上溯至 repo 之位置(不得放主控資料夾下建立指向 node_modules 之連接點).
- **審查者之離線模型結論不等於真瀏覽器結論**:sol 以離線模型推演「拿掉 guard 仍綠」(F05),真瀏覽器變異則 M4→HS23、M5→HS24 皆轉紅;以變異實測為準.
- **src 與 `Edit` 之行尾**:`src/components/WAggridVue.vue` 為 CRLF;以腳本改 src 或比對字串時 `\n` 要換成 `\r\n`(變異腳本 `includes` 找不到變異點即此因).`grep -c $'\r'` 在 Git Bash 回 0 不可信,以 node 讀檔數 `\r\n` 為準.
- **變異測試作法**:腳本備份 src → 套用單點變異 → `node toolg/gDistRollupComps.mjs`(約 30 秒)→ 經 `quiet-run --lock` 跑單檔 → `finally` 還原 src 並重建 dist,結尾比對 src 與備份相同.變異執行期間不得改 src、dist、被測試檔.

### 2.4 貼上路徑與 kpCellEditable(Gitea issue #13,2026-10-28)

- **判斷 editable 一律委由 ag-grid 的 `column.isCellEditable(rowNode)`**(`Column.isColumnFunc`:布林直用、函數以 EditableCallbackParams 求值、其他型態為 false;非布林真值如 `1` 在 ag-grid 即不可編輯).不要讀 `colDef.editable` 後自行判斷真值——函數恆為真值是本案成因.`getAllGridColumns()` 回傳之 Column 物件即可呼叫,不需另讀 `getColumnDefs()`;colDef 以 `field` 為鍵,重複 keys 時 colId 為 `<key>_1`,與 field 對不上(修前以 field 查表之副作用).
- **filterall 生效時 `node.id` 不是 `vo.rows` 的索引**:`rowData` 綁 `filterRows`(過濾後子集),節點 id 為子集索引;修前 `rows[node.id]` 在 filterall 下寫到畫面以外之列(實測 filterall 顯示 r1、r2,貼 `P1\nP2` 寫入 r0、r1).寫入改用被判斷之 `node.data`(與 `vo.rows` 之列為同一物件,applyTransaction 依物件比對,故仍可更新).
- **headless 鍵盤 Ctrl+V 可測**:`page.context().grantPermissions(['clipboard-read','clipboard-write'])` 後 `navigator.clipboard.writeText(...)`,單擊儲存格(取得焦點)再 `keyboard.press('Control+V')`;headless 瀏覽器之剪貼簿與作業系統隔離,實測不動使用者剪貼簿(以 `Get-Clipboard` 核對為空).第一次 Ctrl+V 即貼上(未見 keydown 先於 paste 事件而取到舊文字).
- **單點變異驗證測試偵測力**:備份 src → Edit 變異 → 重建 dist → 單檔跑 → `cp` 備份還原 → 重建 dist 並 `cmp` 與修後 dist 逐位元相同.本輪三處變異各被不同格偵測(規則帳本 R22).
- **修前 dist 沙箱**:`git archive HEAD dist/w-aggrid-vue.umd.js | tar -x -C tmp/<名>/prefix`(archive 會把行尾轉 CRLF,內容等價);宿主頁複製一份指向它,測試檔複製後以 Edit 改 `pageUrl` 與 import 路徑,即可不動 repo 取得「修前紅」.
- **宿主頁記錄 editable 函數之呼叫要以旗標限定時段**(`window.__rec`):ag-grid 渲染時亦會呼叫 editable,不限定會混入渲染期之呼叫而無法斷言「貼上時每格恰 1 次」.
- **外審(terra)抓到首版兩個回歸,皆為「把舊行為的意外安全閥改掉」**:①修前以 `field` 為鍵建 editable 表,keys 重複時第二欄 colId 為 `<key>_1` 查不到而被略過;首版改為依 Column 物件判斷,卻仍以 colId 當資料鍵寫入,新增了 `a_1` 屬性。②首版通報訊息以模板字串轉型,拋出無原型物件時通報本身拋錯,整批失敗。改寫舊判斷時要先問「舊碼靠什麼意外條件才沒出事」,並為「判斷者可能拋錯」的每一層(含通報)加防護。
- **editable 函數在 Ctrl+V 自編輯器開啟中之儲存格時,看到的是編輯器已提交原生貼入文字後之資料**(ag-grid 編輯器處理原生 paste 後才輪到元件的 pasteText);要驗「判斷於寫入前」須讓編輯器未開(點擊後 Escape 保留焦點),見 PT13。
- **e2e 之 act 不以「宿主按鈕呼叫元件方法」代替使用者動作**(agv-run02,role-coder-for-test-e2e §4.1):貼上類格一律「寫剪貼簿(setup)→ 真滑鼠單擊起點格 → Escape(離開 singleClickEdit 開的編輯器)→ 真鍵盤 Control+V」;排序點表頭、過濾於過濾列輸入(`typeIntoFloatingFilter`),不用 grid API.完成訊號用「宿主 opt.rows 達預期終態」(預期含被貼入之格,故負向斷言也有正向訊號),不用固定等待;`waitUntilExist` 逾時時以 `deepStrictEqual` 呈現實際與預期之差異.
- **記錄 editable 函數呼叫之旗標在 Ctrl+V 前才開**:鍵盤版實測記錄窗內恰 3 次(b 欄 3 格各 1 次,貼上後 1.5 秒內 ag-grid 無額外求值);旗標要在單擊起點格之後、`keyboard.press` 之前開,單擊與渲染時 ag-grid 自身之呼叫才不混入.
- **新增測試檔也要過專案 eslint**(`node_modules/.bin/eslint --no-fix test/<檔>`;既有測試檔皆 0 錯):物件屬性需逐行(`object-property-newline`、`object-curly-newline`)、`brace-style`;案例表寫成多行物件,必要時 `eslint --fix` 只對自己的新檔.
- 掛有主控守門 hooks 的環境:PowerShell 字串內含 `>`(如 `'<null>'`)會被 `ps-redirect` 誤判為重導向寫檔,改寫不含 `>` 之字樣.
- **真滑鼠拖列(agv-run03,e2e-rowDrag)**:把手為 `.ag-row-drag`(列高 27px、把手 16×27);按住後先移開 8px 才算開始拖曳,再分段(steps 12)移到目標列把手中心 ±10px(越過其中線)才會換位;往下拖放開前續移到表格下方空白區(寫在宿主頁底部加 200px 空白區)才觸發 `rowDragLeave`(此時只有 leave、無 end 回呼);往上拖要離開表格須移到頁面頂端 y=4(表格上方為標題文字,從列往下續移會把列又拖回下方).完成訊號用 `rowDragChange` 回呼已記錄(與寫回 `opt.rows` 同一時點).
- **ag-grid 表頭排序狀態在 `aria-sort`(`ascending`/`descending`/`none`)**,不是 `.ag-header-cell` 的 class(`ag-header-cell-sorted-asc` 在內層 `.ag-cell-label-container`);選擇器用 `.ag-header-row-column .ag-header-cell[col-id=...]` 以免與浮動過濾列之格相混.升冪時列序與原序相同,等排序生效須用 `aria-sort` 而非列文字.
- **拖曳寫回的 `opt.rows` 要看新列序與欄位兩件事**:列序用畫面 `columnTexts` 驗、欄位用 `window.__vm.opt.<id>.rows` 的完整物件驗(`deepStrictEqual` 對 `{ro,note}` 這類不在 keys 內之欄位);只驗畫面或 `getNowData()`(依 keys 提取)會對「欄位消失」這個缺陷視而不見.
- **filterall 生效時拖曳會讓 `opt.rows` 只剩顯示子集**(rowData 為過濾後之子集,寫回的就是子集;與欄位保留無涉、修前修後相同),規則帳本第 6 節 #21.
- **變異驗證腳本化**(agv-run03,腳本 `mutate.mjs` 用完已自 repo 刪除,留存於 `dnow/20261028054319/agent-out/agv-run03-evidence/scripts/`):讀變異清單 json(`find` 須在 src 恰出現 1 次)→ 備份 src 與 dist 的雜湊 → 逐一套用、`node toolg/gDistRollupComps.mjs`、經 `quiet-run --lock` 跑指定測試檔 → `finally` 以備份位元組還原並比對雜湊.變異清單用單行字串(避免 CRLF 與縮排差異),例:令 Ctrl+V 條件失效 `param.event.code === 'KeyV'` → `'KeyW'`,令隱藏欄不略過 `continue //數據貼到隱藏欄位故跳過` → 註解.這樣可同時證明 e2e(真鍵盤)與 api(程式呼叫)兩層各自偵測不同缺陷.
- **e2e 共用 helper 放 `test/tools/e2e-setup.mjs`**:`cell`、`waitCellFocused`、`focusCell`、`pasteByKeyboard`、`hostRows`、`nowRows`、`waitRows`;宿主頁須提供 `window.__vm.opt[表格 id]` 與 `window.__vm.$refs[表格 id]`(表格 id 即選擇器 `#<id>` 去掉 `#`).

### 2.5 空表/過濾 0 筆覆蓋層與 localeText(Gitea issue #26,2026-10-30 agv-run01 修正輪)

- **ag-grid 31.3.4 之覆蓋層只在 `rowDataUpdated` 判斷**(`OverlayService.showOrHideOverlay`),判準 `paginationProxy.isEmpty()` 在 clientSide 模型為 `rootNode.allLeafChildren` 為空(**未過濾之全部列**)或欄位未就緒;表頭過濾使顯示列為 0 時不觸發,表格只剩表頭與空白(修前 HEAD dist 實測 `.ag-overlay` 為 `ag-hidden`).filterall 則不同:它改的是給 ag-grid 之 `rowData`(`filterRows`),rowData 為空 → ag-grid 自行顯示 noRows 覆蓋層(文字 `noRowsToShow`,即「無資料」,與真的無資料無從區分).兩種「過濾使然」之 0 列要分開處理:header 由本元件補顯示,filterall 只需換文字.
- **覆蓋層狀態無公開查詢,靠 DOM**:`.ag-overlay`(隱藏時帶 `ag-hidden`)內 `.ag-overlay-wrapper` 帶種類 class(`ag-overlay-loading-wrapper`、`ag-overlay-no-rows-wrapper`);**隱藏後 class 仍保留**,判斷「是否顯示」要同時看 `ag-hidden`.載入中覆蓋層只在宿主呼叫 `getApi().showLoadingOverlay()`(或 rowData/columnDefs 為 falsy)時出現;本元件傳 `[]` 故開頁不會自動出現載入中.
- **NoRowsOverlay/LoadingOverlay 於 `setTimeout` 內才取文字**(`localeTextFunc('noRowsToShow')`),所以「依狀態換文字」要在取文字當下判斷(`agGetLocaleText` 內讀 `getDisplayedRowCount`、`getGridOption('rowData')`),不能在顯示前預先設定;`getGridOption('rowData')` 是 ag-grid 實際採用之 rowData,比讀 Vue 的 `vo.rows` 不會在 prop 尚未傳進 ag-grid 時誤判.
- **ag-grid-vue 把 grid 事件包成非同步送達**(`globalEventListener` 走 ag-grid 的 async 佇列,`setTimeout(0)` 批次):`@modelUpdated` 之處理函數必在 ag-grid 同一輪同步邏輯(含 OverlayService 的 hide)之後執行,所以「ag-grid 自己先隱藏、我們再補顯示」之順序是確定的;代價是 rowData 換新且仍過濾為 0 時,覆蓋層可能閃隱一個 macrotask.
- **`api.showNoRowsOverlay()` 在資料非空時可用**(`manuallyDisplayed` 為 true,之後 `onNewColumnsLoaded` 不會因欄位重載而隱藏它);隱藏要用 `api.hideOverlay()`,且只該隱藏自己顯示者(`bOwnOverlay`)——ag-grid 自己顯示的 noRows(數據為空/filterall)與宿主顯示的 loading 不可動(OV17 守護).
- **浮動過濾列之輸入框沒有 placeholder**:`filterOoo` 只用於過濾彈窗(SimpleFilter)之輸入框;測 `localeText` 對非覆蓋層鍵生效,別用浮動過濾框的 placeholder,改用畫面上看得到的鍵(如 `loadingOoo` 之載入中覆蓋層)或直接取文字掛鉤(`api.getGridOption('getLocaleText')`).
- **測空表之頁面**:`openPage` 的 `minCells` 要給 0(空表無 `.ag-cell`,預設 1 會一直等);宿主頁用 `?g=o1,o5` 只建立所需之表,每格只載入該格要用的表.
- **ag-grid 的載入中覆蓋層會攔截指標事件**(蓋住整個表含表頭,`locator.click` 逾時並回報 `.ag-overlay-wrapper ... intercepts pointer events`);載入中時過濾只能由宿主程式(`setHeadFilter`/`clearHeadFilter`)進行,真使用者在載入中點不到表頭.noRows 覆蓋層則 `pointer-events: none`(實測 `.ag-overlay` 與 `.ag-overlay-wrapper` 皆 none),過濾 0 筆之覆蓋層顯示中仍可用真鍵盤改過濾框.
- **宿主換 `opt`(新物件、同一 `rows` 陣列)不會丟失表頭過濾**:實測過濾模型保留、列數維持 0、覆蓋層於約 20ms 內換文字或隱藏,中間無列數閃動(`tmp` 探測以頁內 10ms 取樣);`filterall` 改的是給 ag-grid 之 `rowData` 故為另一路徑(OV10 之快速序列:表頭過濾之清除有 500ms 防抖,於防抖作用前 rowData 換新會使浮動過濾框回填舊模型,測試要以過濾模型為空作訊號).
- **ag-grid 以動畫移除列**:覆蓋層文字出現時 `.ag-row` DOM 可能尚未移除(實測 3 列),斷言列數前先偵測等待到 0;不是元件缺陷.
- **外審(sonnet 讀碼,2026-10-30)找出 2 項,皆為我自己的測試與實作共同之盲點**:①文字更新守衛 `st.text !== ''` 把空字串當「尚未寫入」,與「空字串為有效覆寫」衝突;②覆蓋層以文件順序第一個 `.ag-overlay` 取得,巢狀表格(slot 內)會取錯.兩項在 36 格集上皆未被偵測(M17a、M18 之回退當時為存活或無對應格),補 OV28–OV30 後才被偵測——**變異回退「審查後之修正」本身,是檢驗補測是否到位的方法**.測試端之 helper 亦須限定本表之覆蓋層(`.ag-root > .ag-overlay`),否則裝飾用之巢狀殼會讓測試誤判.
- **w-table-vue 的 `WTableEdit`** 以 `{...vo.opt, language, rows, keys,...}` 加 `cloneDeep(vo.opt)` 逐鍵覆蓋組 `useOpt` 後 `:opt="useOpt"` 原樣給本元件(`WTableEdit.vue` 約 967–1050、228–232),新增之 `opt.localeText`、`opt.showOverlayWhenFilteredEmpty` 因此直接可用;只有 `language` 由 WTableEdit 自己的 prop 覆寫.

### 2.6 範例頁新增與驗證(Gitea issue #26 續,2026-10-30 agv-run02 修正輪)

- **README 不改(R18)**:agv-run01 曾依派工新增 README 兩節,主控裁定為派工之誤並撤回(agv-run02,以編輯還原內容,`git diff README.md` 為空).新選項與破壞性變更之對外說明寫在**範例頁之說明文字**與 `WAggridVue.vue` 之 JSDoc;發布時 script.txt 的 `modifyReadme.mjs` 會處理 README,不由本套件手改.
- **JSDoc 在 dist 內**:`dist/w-aggrid-vue.umd.js` 含 `@vue-prop` 說明字串,JSDoc 改一個字 dist 雜湊就變(行為不變);改 JSDoc 後要 `node toolg/gDistRollupComps.mjs` 重建,測試才與 src 同源.
- **docs/examples 隨發布才重產**(script.txt:gDistApp → gExtractHtml → gDocExams,gDistApp 會清空 docs/examples),所以新增範例後、發布前 `docs/examples` 沒有該頁,既有的 e2e-examples 系(以 `exampleUrl` 開 docs/examples)測不到.作法:`test/tools/exampleBuild.mjs` 自 `src/App<名稱>.vue` 當場產製同形頁(複製 gExtractHtml 之 head/選項與 gDocExams 之 CDN 換址)到 `test/_tmp/<案名>/`;**同形性以 BLD1 驗**(既有 5 個範例自 src 產製後與 docs/examples 逐字相同,僅 CDN 版號除外;實測 5/5 相同).gExtractHtml 之 head 或選項改動時須同步 `exampleBuild.mjs`.不要在測試中跑 gExtractHtml 本身:它清空並重寫 `test-html/`,其中 42 個入版控,內容是否改變未驗,測試不應動入版控檔(原另寫 `test-action/`,2026-12-22 已移除).
- **parseVueCode 的解析約束**(寫範例 .vue 時):`<template>` 取「第 3 行起、去掉最後 2 行」(根 `<div>` 與結尾 `</div>` 被丟棄,內容重新包進 `#app`),template 內不可再含 `<template>`;`data`、`mounted` 以「4 空格縮排之 `    data: function() {`」起、遇第一個「恰 4 空格後接 `}`」之行止,故區塊內縮排須 ≥ 8 空格;`import` 行不進產物,只能用頁面全域(`window.dataEasy`、`jv`);LF 檔會先被正規化為 CRLF.
- **自帶計時器之範例頁不以時間窗斷言中間態**:範例於 1–3 秒依序改過濾、清空數據,負載下計時器會延遲,「等 1 秒窗內的覆蓋層」會漏;改以 `openPage` 之 `initScript` 於載入前注入 MutationObserver,記錄各表(`.ag-root-wrapper` 依文件順序)「顯示列數＋本表覆蓋層可見文字」之歷程,事後依序比對各態出現(終態出現時前面各態必已記錄).表尚未建立之早期紀錄為空陣列,取欄位時要略過(首次執行即因 `ts[0]` 為 undefined 而紅,為測試端問題,與元件無關).
- **覆蓋層「顯示但文字尚空」是真實的中間態**:記錄器把它記為 `(blank)`,與「隱藏」(空字串)分開,否則「右表始終無覆蓋層」的斷言會把顯示中的空白覆蓋層當成隱藏;另斷言右表歷程非空,免得空洞通過.
- **範例頁之配色與寬度沿用既有**(role-coder-for-ui §4):警示/注記文字用範例既有之 `#f26`(AppUploadData、AppUploadDataWithConvertKeys 之注記色;勿另配新紅色);表格寬 620px(同其他範例,三欄預設各 200px 恰好放得下).曾把左右並排之兩表設成 480px,第三欄(price)被截掉,目視截圖才發現,現以 EXO1/EXO3 之 `colsVisible`(表頭各欄右緣皆在表格外框內)守護(變異 W1 被偵測).
- **eslint**:`no-regex-spaces` 不接受正則內連續空格,寫 `/ {4}/`.

### 2.7 淡入、state 與淡入期間改寬之補繪(Gitea issue #31,2026-11-01 agg31 修正輪)

- **現象屬實且與「就緒時間」無關**:最小重現(建議檔附 index.html、run.mjs;Vue 2.7.16、本套件 dist)HEAD 16 輪:預設旗標 2 種、e2e 確定性旗標 3 種;容器不帶過場、改寬後 `refreshCells({ force: true })`、`nofade=1`、`delay=1500` 各 1 種.修後預設與 e2e 旗標各 1 種,雜湊等於各自之 `tr=0`.像素種類以截圖 md5 計(次像素差異不會被容差比對看出,逐 byte 才是判準).
- **表格就緒約在掛載後 8ms**(宿主頁 `states[0].t` 對 `fadeStartAt` 實測 185ms → 192ms),所以「淡入期間」幾乎就是掛載後的前 0.5 秒;測試的時序前提(改寬落在淡入期間)不要用「掛載後 N ms」(隨表格就緒時間浮動),改相對淡入開始計時(`widenAtFade`),並在案例內先斷言前提.我一度以為 `hchg`(掛載後改高度)可造出「早於 opacity 結束之 height 過場」,實測 height 過場反而晚 16ms 結束(就緒只比改高度早 8ms,兩者起點差不到一幀),該前提不成立;改以 `bgAtFade`(淡入開始後 150ms 改外層 div 背景色,過場晚於 opacity 結束且不改尺寸)驗「他項過場進行中不算淡入結束」.
- **外層 div 為 `transition:all`**:width(`fitColumns` 改 `vo.width`)、height(prop 改變)、背景色等任一屬性之過場結束也會觸發 `transitionend`(冒泡到根),只認 `propertyName === 'opacity'` 或只認第一個事件都不夠;落定改以位準判斷(`getAnimations()` 無 pending/running 之 CSS 過場),事件為主訊號、0.8 秒後每 50ms 重查為後備,與 w-component-vue 2.5.35 `createTransitionState` 同法(已用 `npm pack` 取得原始碼閱讀,未引用).
- **補繪判準用尺寸比對,不用「有發過 resize」**:domDetect 於首次取得非 0 尺寸時必發一次 `resize`(`sold` 為 0),若見 resize 即補繪,則每個表格都會多重繪一次;以淡入開始時 `offsetWidth/offsetHeight` 為基準,差 > 1px 才記為改變,且記為改變後每次 resize 皆重新等穩定(尺寸可能變回原值).去抖動用獨立之 `debounce(200)`(wsemi `debounce` 只保留最後一個任務,與 `fitColumns` 之 `dbc` 共用會互相取代).
- **refresh 與 state 的先後在同一個 JS 工作內,屬性值由 Vue 於 microtask 更新**,所以測試端「補繪當下屬性仍為 showing」無法鑑別「先設 shown 再補繪」之錯誤順序(兩者等價可觀察);程式碼順序(補繪 → `unwatchFade` → `state = 'shown'`)靠讀碼,不靠測試.
- **「尺寸變化與淡入結束同幀」的事件順序要以實測為準,不要憑規範記憶**:以宿主程式「改寬後同步卡住主執行緒 700ms」造出該情境(`stallWidenAtFade`),實測 Chromium 同一幀內 ResizeObserver 回呼(988.8ms)比 `transitionend`(989.8ms)早約 1ms;但元件拿到的是 domDetect 以 `setTimeout(…,1)` 延後送出之 `resize`,仍晚於 `transitionend`,所以 `transitionend` 處理當下元件的 `resized` 旗標為 false(宿主頁以白箱讀 `hdFade.resized` 記錄,FD12 時序輸出)——「淡入結束時再量一次 `offsetWidth/Height`」因此必要(M13 被 FD12 偵測)。測試的前提不要寫成「宿主端 RO 記錄晚於 transitionend」(首次實跑即因此誤紅),要寫成元件端可觀察的狀態(旗標)或只斷言結果。
- **「冗餘防護」會讓單一變異存活,屬預期**:M8(停用 `checkFadeResize`)只被 FD5 偵測,FD4 與 FD12 仍綠,因淡入結束時再量尺寸補上了同一判斷;不為此放寬測試,但報告要註明存活的案例是哪幾個、為何。
- **補強測試的盲點來自「斷言在實作缺漏時仍恆真」**:銷毀後 `getApi()` 為 null 使補繪本來就不執行,只斷言「補繪 0 次」抓不到計時器未清除(M10);ag-grid 的 `api.destroy()` 以 `Object.defineProperties` 覆寫所有 api 方法,宿主包裝的 `refreshCells` 在銷毀後也被蓋掉,只認包裝次數同樣抓不到(M11),要看 ag-grid 的銷毀後呼叫警告或元件的 `state`/`hdFade`。
- **ag-grid 對本元件儲存格的重繪(`refreshCells({ force: true })`)是銷毀 renderer 再建新的 `span` 與文字節點**(函數型 cellRenderer 被包成 Adapter,`refresh()` 恆回 false);測「沒有被重繪」可為資料區每個元素與文字節點加標記,事後找無標記節點(FD6),並以手動 `refreshCells` 對照證明標記法偵測得到(FD7)。標記前須等各儲存格 renderer 已建立(`firstElementChild` 皆存在),ag-grid 以 animation frame 任務分批建立。
- **範例產製管線會改寫說明文字中的 `WAggridVue`**:extractHtml 把文字裡的 `WAggridVue` 換成 `w-aggrid-vue`(`CompCssWAggridVue` 變 `CompCssw-aggrid-vue`,範例中給使用端抄的選擇器就錯了).範例說明文字改以 HTML 實體 `W&#65;ggridVue` 書寫,EXS1 比對頁面渲染後之文字.JSDoc 不經此管線.
- **dist 內程式碼為壓縮後之單行**:變異檔以字串取代產生(每個取代字串須在 dist 內恰出現 1 次,`mkmut.mjs` 檢核),且 dist 內另有一份未壓縮之 SFC 原始碼字串(`\r\n` 跳脫),取代字串要取壓縮後那份(勿含 `\r\n`).
- **測試鎖排隊很長時(本輪 2 個槽被他套件佔住 1 小時以上;第一次排鎖 23:47 → 00:03 約 16 分鐘取得)的作法**:所有瀏覽器工作寫成一支 `session.mjs`(依序:修前重現、修後重現、新測試、換入 HEAD dist 之修前、換入各變異檔、範例相關、全套),以 `nohup node quiet-run.mjs --lock --lock-wait 10800 -- node session.mjs` 脫離工具逾時單次排鎖;腳本於取得鎖後才讀檔,故排隊期間仍可修改腳本與測試;換入 `dist/` 者於 `finally` 還原並以雜湊核對(開頭先核對 `dist` 等於備份,不等則中止).一個指令一取一放,逐項排隊每次都要重排到隊尾.排隊期間要改碼/測試時,於 `session.mjs` 開頭加「`hold` 旗標檔存在則等其消失(上限 25 分鐘)」,改完刪旗標,鎖提早到也不會用到改一半的檔案;編輯 `session.mjs` 本身可,已啟動之行程不受影響(Node 已載入),但其命令列與環境變數固定,新增行為用旗標檔(`want_p4`、`skip_p4`)而非環境變數.本輪因鎖被他套件長時間佔住(一槽自 00:08 起被占 2 小時以上),共取鎖 4 次、等鎖合計約 2 小時 10 分(16 + 38 + 48 + 29 分),每次取鎖前務必把該次要驗的全部放進同一支腳本.

### 2.8 隱形捲軸(捲軸寬 0)時橫向捲軸疊在資料區之上(Gitea issue #54,2026-11-02 ag284 修正輪)

- **issue 之修法草案不可直接採用**:草案 `position: relative; bottom: auto;` 在有置底列(`genRowsPinnBottom`)時使捲軸上移蓋住置底列——ag-grid 對隱形橫向捲軸另設**行內 style** `bottom = 置底列總高度`(`refreshCompBottom`,`noStyle.js:47786`),原本是把絕對定位之捲軸抬到置底列之上;改成相對定位後同一個值變成向上位移.行內 style 贏過樣式表,須 `bottom: auto !important`.issue 之測試草案沒有置底列案例,所以草案之「6 項皆綠」看不出來;**接受外部之修法草案時,先在最小重現上列出該元素所有被 JS 行內設定之屬性**(`style.xxx =`),再決定要不要 `!important`.
- **元件之高度以 `height` 屬性設,不以 style**:根 `div.CompCssWAggridVue` 之 style 高度不影響內層外層 div(其 `height` 屬性預設 300px,內層 `ag-grid-vue` 高度 100%);issue 測試草案之宿主頁 `:style="{ height: h + 'px' }"` 無效,其 IS4「3 列、h=150」實際高 300px,為恆綠之空測.宿主頁寫完先量實際尺寸(root 高度、資料區高度)再寫斷言.
- **「列少而無垂直捲動」要造出可鑑別之邊界**:資料區 = 表格高 − 2(邊框)− 65(表頭與過濾列);列高 28px(balham).3 列(遠離邊界)修前修後皆綠;**列總高度恰填滿資料區**(5 列、高 207px:資料區 140 = 5×28)時,修前無垂直捲動而最後一列下半(中央距下緣 14px)在 16px 之捲軸下→紅;修後資料區讓出 16px(124),出現垂直捲動量,捲到底後可點.「無垂直捲動」於修後不再成立(邊界帶內必然),測試改為「有捲動量就捲到底」.
- **直向隱形捲軸改占位會使橫向捲動範圍錯位**:實測(探測 `probe3`/`probe4`)資料區 782px、橫向捲軸(全寬)798px,最大可捲量 738 對 722;ag-grid 對實體捲軸以橫向捲軸右側間隔加直向捲軸寬度補償(`setFakeHScrollSpacerWidths`),隱形時寬度為 0 故不補償;CSS 補 `padding-right:16px`(需 `:has()`)可使兩者範圍數值相等,但捲到最右仍夾在 722.結論:直向不改(規則帳本 #26),不要再試「純 CSS 讓隱形直向捲軸占位」.判準是**橫向捲軸最大可捲量 = 資料區最大可捲量,且捲到最右時最後一欄右緣 = 資料區右緣**(IS6 守護).
- **探測腳本以 `addInitScript` 注入樣式時,`document.documentElement` 在 init 時可能為 null**(靜默失敗,注入無效,結果與未注入相同而誤判「修法無效」):先判斷再附加,不在則以 `MutationObserver(document, {childList, subtree})` 等到它出現.本輪第一次探測因此得到「H 變體與修前相同」之假結果,以版面數字(hs 位置未變)發現.
- **量測無頭瀏覽器之捲軸寬**:建 100×100、`overflow:scroll` 之元素量 `offsetWidth - clientWidth`(同 ag-grid `initScrollbarWidthAndVisibility`);Playwright 預設帶 `--hide-scrollbars` 故為 0;以 `launchBrowser({ ignoreDefaultArgs: ['--hide-scrollbars'] })` 可得實體捲軸(15px)之對照版面(用於比對 ag-grid 原生之占位排列)。
- **看不見之捲軸無法拖曳**:隱形捲軸沒有可拖曳之桿(`--hide-scrollbars`),「使用者拖捲軸 → 資料區同步」無真實操作路徑;以程式設定捲軸之 `scrollLeft` 代之並於案內標「未走 UI」,使用者之捲動路徑以真滾輪(`mouse.wheel`)驗.
- **全套測試等鎖**:本輪 3 個鎖位長時間被他套件占滿(其中兩個自 21:01 起),見 2.7 末條之作法——把需鎖之作業(變異、穩定性重跑、範例頁查核)各寫成一支腳本、每支一次排鎖、排隊期間做文件.

### 2.9 診斷輸出(console)不印資料值(R28,2026-11-24 tag1,排程第 605 項)

- **現況要實測,不憑讀碼**:修前以宿主頁(`test/pages/consoleNoValues.html`)逐站觸發,實測 12 個 console 站點皆含使用端之值或錯誤本體(錯誤本體含堆疊與頁面網址、檔案路徑);另實測 `silent`、`quiet`、`verbose: false`、`debug: false`、`log: false`、`logDetail: false`、`funLog: () => {}` 等候選選項皆無法關閉(8 組 × 2 案各仍 1 則輸出).
- **單一出口之作法**:`getDiag(元件 opt, DIAG_CFG)` 於**每次輸出時**才建立(`getDiag` 於建構時取 opt 快照,故逐次建構才使 opt 執行中變更即時生效;X1 守護);呼叫端以薄函數 `logUseDefault`、`logUseDefaultOpt`、`logErr`、`logFixed` 帶 `vo`,不在各站內聯 `getDiag`.規則只留一處:不另寫 mask、brief、shape.`diag.shape`(wsemi `getDiagShape`)給值之形狀,`diag.brief`(`getDiagBriefErr`)給錯誤類別與白名單內代碼.
- **safe 之鍵名須宣告於 `safeKeys`**,白名單外之鍵被丟棄且不報錯(漏宣告時輸出少一個鍵而不是失敗;C14–C16 以變異守護).safe 之字串值不做控制字元替換,但以物件屬性印出(Node 與 devtools 皆轉義),故結構性鍵名(欄位 key、字典鍵名)可放 safe;使用端之值只能經 `diag.shape`.
- **getDiag 之 level 只有 `error` 與其餘(`log`)**:已移除鍵之警告原為 `console.warn`,改後為 `console.log`(e2e-display-slots S5、S7 之 type 篩選由 `warning` 改 `log`);已列回饋建議 wsemi 增 `warn`.
- **相依套件之輸出不歸本規則,且無從關閉**(**`downloadExcelFileFromData` 之部分已於 2026-11-26 解除:wsemi 1.9.79 起提供診斷出口,本套件以本地 funLog 接走,見 2.10**):寫檔器失敗時 wsemi `downloadExcelFileFromData` 自行 `console.log(u8a.error)`(錯誤本體含堆疊),`funLog` 不影響;D_write_fail 第一次跑時以「全部 console 輸出不含堆疊」失敗才發現.判斷是否本套件之輸出看**第一引數是否為 `[w-aggrid-vue]` 前綴字串**(`test/tools/consoleCapture.mjs` 之 `own`);canary 掃描仍涵蓋全部輸出.新增 console 站點之測試前,先以 `tmp` 探測腳本印出該案全部 console 項目(含非本套件者).
- **Playwright 擷取 console**:`m.text()` 對物件引數只給預覽(`{errType: Error}`,鍵序依物件、字串無引號),對 Error 之 `jsonValue()` 為 `{}`;驗「不含值」同時掃 `text()` 與各引數 `JSON.stringify`,驗「恰為」用各引數之 `jsonValue()` 陣列.
- **catch 站點之觸發**(R03 記載之「無法以操作觸發」三處):替換該實例 `getApi()` 回傳物件之方法(`sizeColumnsToFit`、`getFilterModel`、`refreshCells`;`getApi()` 每次回同一物件)再呼叫 `fitColumns(false)`、`triggerFilterChange('t')`、`finishFade(hd, true)`(hd 為自建物件,須含 `el`、`fn`、`timer`、`timerCap` 供 `unwatchFade`);寫檔 reject 以 `window.URL.createObjectURL = () => { throw ... }` 造成(wsemi `downloadFileFromBlob` 取該函數).首輪變異 W17(寫檔 catch 站)存活即因只造了 `{ error }` 路徑,補 `write_reject` 後擊殺.
- **靜態鎖測試之掃描器須有正向對照,且正規式要處理 CRLF**:`src/components/WAggridVue.vue` 為 CRLF,以 `\)\n` 結尾之正規式於 CRLF 下恆不命中,迴圈 0 次而測試空轉(首輪 S06 變異存活因此);鎖測試對「命中數」本身下斷言(label 10 個)並將 F 正規化為 LF.對建置設定之守護斷言須是整行相等,不是子字串(S09 之 `xx: 1` 變異存活因 `fns: 'WAggridVue.vue'` 子字串仍命中).
- **dist 壓縮後函式名被改寫**(`diagOf`→`EL`、`logFixed`→`SL`、`logErr`→`xL`、`logUseDefault`→`DL`、`logUseDefaultOpt`→`RL`,每次建置固定,內容相同則位元組相同):變異以字串取代 dist,錨點用呼叫形(含字面之 label 與參數),每項須恰出現 1 次;改 src 重建後名稱可能改變,變異腳本之錨點須重核.
- **範例碼之 console 不屬套件輸出**:`src/App*.vue` 去註解行後 69 處,不在 dist(`toolg/gDistRollupComps.mjs` 只打包 `src/components/WAggridVue.vue`),`unit-diagSites` DS5 守護此事實.

### 2.10 相依之固定詞彙函數:取回原生原因而輸出仍為本套件一則(R28 規則 5,2026-11-26 oag492k,排程第 492 項批 10 之連動)

- **起因**:wsemi 1.9.79 起寫 Excel 之函數(`downloadExcelFileFromData`、`getExcelU8ArrFromWorkbook`、`getExcelU8ArrFromData`)於寫檔器拒絕時回傳之 `{ error }` 由寫檔器之 `Error`(訊息帶分頁名稱等輸入內容)改為固定詞彙字串(`can not convert data to Excel`、`can not convert wb to Excel`),原生錯誤改只經其診斷出口(`opt.funLog`、`opt.logDetail`).連動紅 19 格:`api-consoleNoValues` 之 D/F/L_write_fail 3 格(`errType` 由 `TypeError` 變 `string`、細節不含 `TypeError`)與 `unit-hucre-limits` 16 格(以 `/Sheet name/`、`/Column index 16384/` 比對 `r.error.message`).
- **先實跑再接線**(探測腳本一次印全 5 種呼叫形):①未給 opt,寫檔器拒絕 → wsemi **自行 `console.log` 一則**(`[wsemi downloadExcelFileFromData] can not convert workbook to Excel` 加 `{ errType }`;`_writeXlsxSafe` 於本函數傳 `bAlways=true`;`getExcelU8Arr*` 預設靜默,兩者不對稱);②給 `funLog` → 呼叫一次、第 3 引數為遮罩後之錯誤副本(內建類別同類別、訊息保留與堆疊;hucre 自訂類別為 `Error` 外殼加自有 `name`)、不寫 console;③`funLog` 與 `logDetail` 並給 → `funLog` 優先、不寫 console(行為等價,故「不給 logDetail」只能靠靜態鎖 DS8 擋);④成功路徑不呼叫;⑤`fileName` 含 NUL 等於診斷出口之前即回 `{ error }` 者**不呼叫 funLog**.
- **作法**:`downloadCore` 給 wsemi 本地 `funLog`(旗標加值,不以 `cause === null` 判斷有無取回)、不給 `logDetail`、不轉交使用端 `opt.funLog`;**有取回者直接以取回之錯誤作 `logErr` 之 err**——不包 `Error.cause`(同批 w-sync-webdata 因要外拋事件而接 `cause`;本庫錯誤只入 `logErr`,包一層會使 `diag.brief` 之 `errType` 變 `Error`,M7 變異證其被擊殺);未取回者用 wsemi 之固定詞彙字串(`errType` 為 `string`).
- **測試之寫法**:`wsemiOut`(第 1 引數以 `[wsemi ` 起首之 console 項)於 D/F/L/N 各格斷言為 0——修前只靠 `own()` 過濾,wsemi 之輸出被排除在斷言外而不被發現;`D2_` 之訊息原文取自同案例 `?fl=collect` 之細節(不寫死 V8 之訊息);`X2` 於同一頁連續觸發三次(拒絕 → NUL → 拒絕),擋「取回之狀態外提至模組層」之變異(單頁單案之格測不到);`write_fileNul` 專驗未取回之分支.
- **`unit-hucre-limits` 之原因斷言**:以 `getExcelU8ArrFromWorkbook(wb, { funLog })` 取回 `名稱: 訊息`,逐條件斷言 hucre `_validate.mjs` 之訊息片段(`is 32 characters`、`contains "<c>"`、`starts or ends with an apostrophe`、`reserved by Excel for change tracking`、`Column index 16384`),另 1 格斷言四類條件之原因互異;原因壓平為單一訊息(U1)、不取回(U2)、只留通用前綴(U3,即舊斷言 `/Sheet name/` 之等級)各被 15、18、18 格擊殺.hucre 升版若改訊息,這些格先紅,屬預期之提醒(R16 升版時).
- **測 dist 之連動**:`api-`／`e2e-` 皆以 `dist/` 為受測對象,改 src 後須 `node toolg/gDistRollupComps.mjs`;變異腳本之錨點若跨行須用 CRLF(`src/components/WAggridVue.vue` 為 CRLF;Git Bash 之 `grep -c $'\r'` 對它回 0 而誤判為 LF,以 node 讀位元組核對).變異腳本之 finally 還原 src 並重建 dist,以雜湊比對修後之 dist 快照.
- **獨立複審(sonnet,唯讀)之採納**:同頁連續案(X2)、DS8 改為整族名正規式與匯入形式全掃、DS7 補 `funLogWsemi`、帳本之類別措辭與格數;未採:`e2e-setup.mjs` 之 `writeXlsx` 於失敗時之明確錯誤訊息(已 fail-closed,屬夾具改進,低優先).

### 2.11 filterall 與列拖曳、寫回後 vo.rows 同步、置頂/置底列重算(R23 規則 5–7、R29,2026-12-15 ag157)

- **先列「改變途徑 × 置頂/置底」表並逐格實測改前**(探測宿主頁產生函數輸出全部數據之函數、計次、記事件時序;一格一個全新瀏覽器):17 途徑中 16 途徑至少一側過時,置頂比置底更嚴重(儲存格編輯只重算置底),只有 filterall 改變本即正確(`rowDataUpdated` 觸發 `rowsChange` 但不重算).讀碼推論之範圍(原 #23 只列列拖曳)遠小於實測.
- **ag-grid 之 `suppressRowDrag` 可執行期變更**(`addManagedPropertyListener`,`main.esm.mjs:16742`),`:suppressRowDrag="hasFilterall"` 綁在 `<ag-grid-vue>` 即時生效,不必 `setGridOption`;但 `doManagedDrag`(`18497`)只檢查 `shouldPreventRowMove`(排序、表頭過濾、群組)不檢查 `suppressRowDrag`,**已開始之拖曳不會中止**,故須另在寫回處守門(`triggerRowDragChange` 開頭).拖曳途中改 filterall 後放開,ag-grid 仍照常發 `rowDragEnd`/`rowDragLeave`(RF2、RF3 實測).
- **表頭過濾時 ag-grid 自行隱藏把手**(`shouldPreventRowMove`:`isAnyFilterPresent`),拖曳途中才套用表頭過濾者,其後之移動被 `doManagedDrag` 忽略,放開時 `forEachNode` 含被過濾掉之節點,`opt.rows` 列數不減(RF5、RF6 修前即綠,釘住);原帳本註記「未實測」已改為已實測.
- **`.ag-row-drag` 之 DOM 順序不等於畫面順序**:過濾、換數據後 ag-grid 之列元素重用,`locator.nth(i)` 會取到畫面上別列之把手(RF4 首版於「清除過濾後拖曳」得 a0、a2、a1);`dragLib.dragRow` 改為取全部可見把手依 y 排序後再取第 from、to 個.
- **Leave 路徑之終點**:移出表格下緣放開時,被拖曳列落在末位(5 列表拖列 0 到列 2 後移出,得 a1、a2、a3、a4、a0,非 a1、a2、a0、a3、a4),測試之預期須以拖到末列為準(RS2).
- **`vo.rows` 同步不增加載入次數**:`set(vo, 'opt.rows', rowsFull)` 後先 `vo.rows = rowsFull`,`changeOpt` 其後之 `vo.rows = vo.opt.rows` 為同參照不再通知;`rowsChange` 與 `rowDataUpdated` 各仍恰 1 次(修前即 1 次,RS1、RS2 斷言).修前之實害不只是回呼內讀到舊序:`pasteText` 以舊 `vo.rows` 回寫 `opt.rows`,使畫面亦回到舊序(RS3).
- **置頂/置底列重算之時序**:Vue 之 `$nextTick` 先於 ag-grid 之 `rowDataUpdated`(後者以 setTimeout 0 送達),故 `changeOpt` 之 `$nextTick` 補算若遇 `opt.rows` 已指到新陣列須讓位給 `agRowDataUpdated`(維持「rowsChange 先於重算」之既有時序,同 `agCellChange`);只有就地改 `opt.rows`(push、splice)與換產生函數這類 ag-grid 不通報者才由補算處理.以快照(列陣列參照、各列參照與列序、已套用之產生函數)判斷是否已變,filterall 改變(數據未變)即不重算;貼上就地改欄位值而參照不變,另以 `pinnDirty` 標記.快照為非響應式(`created` 內指派,不列入 `data`,免對快照陣列另做響應式處理),50k 列時 `rows.slice()` 與逐項比對之成本見規則帳本 R29.
- **就地改列內欄位值無從偵測**(Vue 2 對無相依處之屬性賦值不通知、ag-grid 無事件、主表同樣不更新),列為已知不修並以 PN6 釘住邊界;就地 `push`/`splice` 時 `changeParam` 因相依 `opt.rows` 之陣列觀察者而重跑 `changeOpt`,置頂/置底可補算,但主表因 ag-grid 以參照比對 `rowData` 而不更新,二者此時可能不一致.
- **產生函數拋錯**:Vue 正式版(`vue.min.js`)對事件處理中之錯誤以 `console.error` 記錄(非 pageerror),測試以 console 之 error 比對訊息;不更新快照,下次改變再試(PN20).
- **測試設計之教訓**:逐途徑之斷言須含「呼叫次數」與「事件時序」,只驗畫面文字抓不到重複重算;每案於動作後等靜止再加 700ms 靜止窗才讀計數;PN18(filterall 不重算)修前即綠,屬「保留」案,以變異(filterall 改變也重算)驗其鑑別力.
- **`.vue` 不在 mutcheck 之機械變異範圍**(只作用 `.mjs`/`.js`/`.cjs`;`--dry` 對本套件為 0 變異):改以人工變異取代——測試載入 `dist/`(minified UMD),變異以字串取代作用於 dist 之副本(每處須在檔內恰出現 1 次,先 `split(from).length - 1` 核對;錨點取 minified 之第一處而非內嵌原始碼字串),跑相關 e2e 檔,`finally` 還原並以雜湊核對.D 類(列拖曳)跑 e2e-rowDragFilter 與 e2e-rowDrag,P 類(置頂置底)跑 e2e-pinnedRows;每項各約 1~1.7 分,全部 32 項約 40 分.「重算多做一次」類變異(同一函數呼叫兩次)用呼叫次數斷言擊殺,畫面文字斷言抓不到.
- **外審(sol,唯讀,B 類)之收穫與盲點**(2026-12-15,13 條,耗時約 5.8 分,47 次工具呼叫皆為相對路徑之 `rg`):最有價值者為**「寫回前未核對節點批仍代表目前 `opt.rows`」**(#1、#6、#9,修前即有,見 R23 已知限制)與**「R23 規則 6 以放開前為界、實作以 Leave 觸發當下為界」**(#5,改文字並加 RF7 釘住);RF5/RF6 排序後才比欄值而放過物件複製(#8,補身分斷言)亦屬實.誤讀與無法判定者(#9、#12)皆依賴 ag-grid-vue 之事件派送順序,審查副本只含 ag-grid 之節錄故無法判定,已誠實標示.**教訓**:①寫回類功能之測試須含「終止回呼內宿主改資料」與「拖曳進行中宿主就地增刪列」兩類案(本輪只測了銷毀表格 RD9);②測「不丟列」之斷言須比物件身分,不只比欄值;③帳本規則之界線文字須指明是哪個事件(終止回呼觸發當下),避免以使用者之直覺時點(放開)代替.

- **人工變異跑完才見之三件事**(2026-12-15 ag157,32 項):①**存活者揭示測試缺口**:P20(重算後不清除「待重算」標記)首跑存活——原 20 格無任何案於貼上之後再改 filterall;凡「旗標、快照、去重標記」類之狀態,須有「該旗標用過一次後,下一個無關變動不得再觸發」之案(PN21),只驗「第一次有觸發」抓不到旗標未清.②**取代錨點寫錯不等於擊殺**:P18 之錨點出現 0 次,執行器正確回報「未執行」而非存活;凡變異表須逐項核對有無「錯誤/未執行」列,修正錨點重跑,不得以「0 存活」帶過.③**非特異擊殺要另標**:P22、P23(已套用之產生函數不記錄於快照)使每次資料事件皆重算而表格永不靜止,首案 `beforeEach` 之 `waitGridIdle` 逾時即全檔中止,雖整檔轉紅,卻不知哪條斷言守護該行為;報告列為「擊殺(非特異)」,並於待辦記需特異案.另:以 `| head` 接管線之背景指令,輸出檔直到結束才寫入,進度改讀變異執行器之 `result.json`(每項寫一次)而非輸出檔;Monitor 逾時(10 分鐘)後須重掛或改以結束條件之背景等待.
- **50000 列耗時量測之設計**:量「呼叫 `opt.rows = 新陣列` 至 `rowsChange` 回呼內 `setTimeout 0`」才含修後在 `agRowDataUpdated` 內同步執行之重算;換數據用預先產生之兩組陣列輪流指派(排除產生列之成本);產生函數累計呼叫數 = `agReady` 1 + 暖機 1 + 換數據次數,換算前先確認基準;修前修後與有無產生函數交錯執行 2 輪,中位數之離散約 ±10 ms,以此判讀「+0~18 ms」為雜訊範圍內.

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

## 3. 相依套件之非顯而易見行為

### wsemi

- **`isearr` 單元素特例**:長度為 1 且唯一元素為「空」(`{}`、`''`、`null`、`[]`)時回 false.所以 `ltdtmapping([{}], keys)` 回 `[]`(只有 1 列空物件時取代模式會清空整張表);`[[]]` 為 false 而 `[[],[]]` 為 true.不可拿 `isearr` 當「非空陣列」或二維判準.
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
- **讀檔器 `getDataFromExcelFileU8Arr`**:首列為表頭,空表頭之欄略過,重複表頭後者覆蓋前者,不 trim;整列皆 null 之列略過,含空字串儲存格之列保留;值預設讀成字串.**1.9.9 把日期讀成 `''`**(2026-08-17 改用 hucre 時之退化),**1.9.10 起讀為 `'YYYY-MM-DDTHH:mm:ss.SSS'`**(UTC 分量,與時區無關),日期表頭亦同.
- **寫檔器**以 Date 之 UTC 瞬間換算序號:在 +08:00 以本地午夜建立之 Date 會寫成前一天 16:00.

### hucre(wsemi 之 xlsx 讀寫器)

- 儲存格值型別只有 `string | number | boolean | Date | null`;套日期格式之數值讀為 Date,其 UTC 分量即 Excel 畫面上之日期時間.
- 分頁名規則在 `dist/_validate.mjs`(長度以 `name.length` 計 UTF-16 碼元至多 31、不含 `[ ] : * ? / \`、首尾非單引號、不可為 history).`downloadCore` 照抄此規則,**hucre 升版時要比對是否改變**(1.1.0→1.2.0 未變);逐項比對與現存之不一致見規則帳本 R16.
- lodash `size` 對字串計 Unicode 碼位(16 個 😀 為 16),與 `.length`(32)不同;要與 hucre 之長度判準一致須用 `.length`(2026-10-06 實測).
- **寫檔器逐格以 colToLetter 驗欄索引**(對象是最終二維陣列之每一列,不是 keys 數);**不檢查列數**,但讀檔器拒讀超過 1048576 列之檔(`MAX_ROW_INDEX` 只在讀檔器).百萬列之二維陣列可共用同一個列陣列,瀏覽器約 1 秒即產出,記憶體不是瓶頸(2026-10-07 複審實測推翻「無法實測」之推測).
- **一般物件會被當成 inline cell**(取 value、formula、style、richText…):`{ value: 'x' }` 寫成 'x'、帶 formula 者寫成公式(讀回空白)、style 非物件則寫檔拋 `Invalid value used as weak map key`;其餘物件、陣列、NaN 等寫成空白格;'#N/A' 等寫成 Excel 錯誤值、讀回仍為原字串.詳見規則帳本第 6 節 #10、#12.

### ag-grid community 31.3.4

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

## 4. 下載與上傳路徑之契約

已移至 `sgud/rule/rulebook.md`(R01–R04、R12–R17,含站點、盤點指令與測試格表),本檔不重複記載.當時之分析檔(`tmp/dl-修正-全盤.md`、`tmp/ul-修正-全盤.md`)可能已清除.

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
