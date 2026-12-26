# 累積經驗(較早之章節)

本檔由 `experience.md` 於 2026-12-26 抽出(只搬移,標題與內容不變),索引見該檔.內文之「本檔」「上節」等為抽出前之說法.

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
