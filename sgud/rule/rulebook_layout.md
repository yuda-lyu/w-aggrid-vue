# 規則帳本:捲動、淡入與隱形捲軸

本檔為 `rulebook.md` 之分冊(2026-12-26 起,只搬移),總說明與〈分冊索引〉見該檔.內文之「本檔」「上節」「下表」等為拆分前之說法,所引之條號與節依〈分冊索引〉找到所在之檔.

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
