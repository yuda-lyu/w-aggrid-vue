<template>
    <div
        ref="shell"
        class="CompCssWAggridVue"
        :changeParam="changeParam"
        :changeFilterall="changeFilterall"
        :state="state"
    >

        <div
            ref="fade"
            :style="`width:${width}%; height:${height}px; transition:all 0.5s; opacity:${opacity};`"
            @mouseleave="leaveTable"
        >

            <ag-grid-vue
                ref="agv"
                style="width:100%; height:100%;"
                class="ag-theme-balham"
                :columnDefs="columns"
                :rowData="filterRows"
                :rowStyle="getRowsStyle"
                :rowSelection="'multiple'"
                :suppressRowDrag="hasFilterall"
                :gridOptions="gridOptions"
                _enableRangeSelection="true"
                _copyHeadersToClipboard="true"
                _modules="AllModules"
                @selectionChanged="agRowSelect"
                @cellClicked="agCellClick"
                @cellDoubleClicked="agCellDbClick"
                @cellValueChanged="agCellChange"
                @cellMouseOver="agCellMouseEnter"
                @cellMouseOut="agCellMouseLeave"
                @cellKeyDown="agCellKeyDown"
                @rowDragEnter="agRowDragEnter"
                @rowDragEnd="agRowDragEnd"
                @rowDragMove="agRowDragMove"
                @rowDragLeave="agRowDragLeave"
                @rowDataUpdated="agRowDataUpdated"
                @modelUpdated="agModelUpdated"
                @filterChanged="agFilterChanged"
                @gridReady="agReady"
            ></ag-grid-vue>

        </div>

    </div>
</template>

<script>
import map from 'lodash-es/map.js'
import each from 'lodash-es/each.js'
import size from 'lodash-es/size.js'
import filter from 'lodash-es/filter.js'
import isEqual from 'lodash-es/isEqual.js'
import merge from 'lodash-es/merge.js'
import get from 'lodash-es/get.js'
import set from 'lodash-es/set.js'
import cloneDeep from 'lodash-es/cloneDeep.js'
import concat from 'lodash-es/concat.js'
import difference from 'lodash-es/difference.js'
import every from 'lodash-es/every.js'
import some from 'lodash-es/some.js'
import findIndex from 'lodash-es/findIndex.js'
import haskey from 'wsemi/src/haskey.mjs'
import arrHas from 'wsemi/src/arrHas.mjs'
import isobj from 'wsemi/src/isobj.mjs'
import iseobj from 'wsemi/src/iseobj.mjs'
import isarr from 'wsemi/src/isarr.mjs'
import isearr from 'wsemi/src/isearr.mjs'
import isstr from 'wsemi/src/isstr.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import isnum from 'wsemi/src/isnum.mjs'
import isfun from 'wsemi/src/isfun.mjs'
import ispm from 'wsemi/src/ispm.mjs'
import isbol from 'wsemi/src/isbol.mjs'
import ispint from 'wsemi/src/ispint.mjs'
import isp0int from 'wsemi/src/isp0int.mjs'
import isnull from 'wsemi/src/isnull.mjs'
import isundefined from 'wsemi/src/isundefined.mjs'
import cstr from 'wsemi/src/cstr.mjs'
import cint from 'wsemi/src/cint.mjs'
import ltdtkeys2mat from 'wsemi/src/ltdtkeys2mat.mjs'
import downloadExcelFileFromData from 'wsemi/src/downloadExcelFileFromData.mjs'
import domShowInputAndGetFilesU8Arrs from 'wsemi/src/domShowInputAndGetFilesU8Arrs.mjs'
import getDataFromExcelFileU8Arr from 'wsemi/src/getDataFromExcelFileU8Arr.mjs'
import delay from 'wsemi/src/delay.mjs'
import debounce from 'wsemi/src/debounce.mjs'
import domDetect from 'wsemi/src/domDetect.mjs'
import domTooltip from 'wsemi/src/domTooltip.mjs'
import getDiag from 'wsemi/src/getDiag.mjs'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import pm2resolve from 'wsemi/src/pm2resolve.mjs'
import autoComparator from 'w-component-vue/src/js/autoComparator.mjs'
import cvCellText from 'w-component-vue/src/js/cvCellText.mjs'
import filterRowsByAll from 'w-component-vue/src/js/filterRowsByAll.mjs'
import getRowValue from 'w-component-vue/src/js/getRowValue.mjs'
import pickRowsByKeys from 'w-component-vue/src/js/pickRowsByKeys.mjs'
import * as agv from 'ag-grid-vue' //會再引用vue-class-component與vue-property-decorator, 已能被rollup打包進dist, 故不再需要由外部引入cdn
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-balham.css'
// import { AllModules } from '@ag-grid-enterprise/all-modules' //ag-gird-enterprise雖可使用modules擴充支援剪貼簿貼上Excel range數據, 不過由Excel複製的數據會有換行字元, 此導致ag-grid解析多一列的空數據而覆蓋到原數據, 無法用
import getLangText from './getLangText.mjs'
import mergeRowDragRows from './mergeRowDragRows.mjs'
import parsePasteText from '../js/parsePasteText.mjs'
import getOwn from '../js/getOwn.mjs'
import setRowValue from '../js/setRowValue.mjs'
import cvWidth from '../js/cvWidth.mjs'
import genFindColumns from '../js/genFindColumns.mjs'


//useAgGridVue, ag-grid-vue已打包進dist, 直接取用不再回退外部cdn
let useAgGridVue = get(agv, 'AgGridVue')
// console.log('useAgGridVue',useAgGridVue)


//欄位key之查找(R32): 以key查對照表用getOwn、取列之值用getRowValue、寫列之值用setRowValue, 皆為字面鍵名且只認自有鍵, 不以obj[key]、lodash get、wsemi haskey(含原型鏈)查找, 否則key與物件內建成員同名(如'constructor')時會取到內建成員
//changeOpt依opt.keys整理之對照表(setobj)為無原型物件且各key皆有值, 可直接以[key]取值


//HEAD_FILTER_TYPES, opt.defHeadFilterType與opt.kpHeadFilterType之可用值
const HEAD_FILTER_TYPES = ['num', 'text', 'time']


//DESC_HEAD_FILTER_TYPE, 上列可用值於提示內之說明
const DESC_HEAD_FILTER_TYPE = `one of 'num', 'text', 'time'`


//FILTERALL_PROBE, 供判斷filterall是否有效: filterRowsByAll於無有效關鍵字時回傳輸入之同一陣列, 使[是否過濾]與實際過濾恆為同一判準
const FILTERALL_PROBE = []


//cvCellTextByParams, 該欄有kpCellFormat時優先用其經valueFormatter產生之valueFormatted, 否則用原值; 文字化一律經w-component-vue之cvCellText, 預設cellRenderer、CellSlotRenderer之fallback與filterall共用, 使同一儲存格值不論走哪條路徑文字皆相同
//須以bCellFormat旗標判定而非valueFormatted是否存在, 因ag-grid對推斷為object之欄會自帶預設valueFormatter產生'[object Object]'
function cvCellTextByParams(params) {
    let v = null
    if (get(params, 'bCellFormat') === true) {
        v = get(params, 'valueFormatted')
    }
    if (isnull(v) || isundefined(v)) {
        v = get(params, 'value')
    }
    return cvCellText(v)
}


//診斷輸出(R28): 本檔一切console輸出皆經單一出口diagOf(vo)(wsemi getDiag, 跨套件規格〈診斷輸出與遮罩〉D1), 不直接呼叫console
//預設只輸出固定詞彙、鍵名(結構)與值之形狀或錯誤之摘要(類別與代碼), 不輸出使用者給之值、錯誤訊息原文與堆疊(D2); 細節(遮罩後)只隨元件opt.logDetail(true: console改印細節)、opt.funLog(函數: 全部輸出只交給它, 空函數即關閉)交出
//opt於每次輸出時才讀取, 執行中變更即時生效; opt本身無效(非物件)時無從攜帶選項, 依預設輸出
//safeKeys為本檔safe所用之鍵名: valueShape(值之形狀, 由diag.shape產生)、colKey(欄位key); 鍵名為結構, 非資料值
const DIAG_CFG = { safeKeys: ['valueShape', 'colKey'] }


//diagOf, 診斷輸出之單一出口(元件實例vo之opt提供logDetail與funLog)
function diagOf(vo) {
    return getDiag(get(vo, 'opt'), DIAG_CFG)
}


//logFixed, 固定詞彙之診斷(label不含任何外來值)
function logFixed(vo, label) {
    diagOf(vo)(label)
}


//logErr, 錯誤之診斷: 預設只輸出label與錯誤摘要(類別與白名單內之代碼), 錯誤本體(含訊息原文與堆疊)只隨logDetail、funLog之細節交出; extra為並列之結構性鍵名(如colKey)
function logErr(vo, label, err, extra) {
    let diag = diagOf(vo)
    diag(label, Object.assign({}, extra, diag.brief(err)), () => err)
}


//isFirstFunIssue, 使用端函數(opt.kpCellFormat、opt.kpRowStyle、opt.genRowsPinnTop、opt.genRowsPinnBottom)之同一則提示於同一份設定(自上次changeOpt起)是否為第一次: 此等函數逐儲存格或逐列呼叫, 不去重則大量列時洗版
function isFirstFunIssue(vo, label) {
    if (vo.funIssues.has(label)) {
        return false
    }
    vo.funIssues.add(label)
    return true
}


//logFunThrew, 使用端函數拋錯而改以替代結果續行之診斷, 以error層級輸出; 內容同logErr, 同一則只提示一次
function logFunThrew(vo, label, err, extra) {
    if (isFirstFunIssue(vo, label)) {
        let diag = diagOf(vo)
        diag(label, Object.assign({}, extra, diag.brief(err)), () => err, 'error')
    }
}


//logFunReturn, 使用端函數之回傳值不合約定而改以替代結果續行之診斷, 以error層級輸出; 只輸出回傳值之形狀, 同一則只提示一次
function logFunReturn(vo, label, v) {
    if (isFirstFunIssue(vo, label)) {
        let diag = diagOf(vo)
        diag(label, { valueShape: diag.shape(v) }, () => v, 'error')
    }
}


//方法之opt與其各鍵為額外傳入: 未給予(null、undefined)時使用預設; 有給予但非指定之值或型態時亦使用預設並提示: 各鍵經genOptReader, opt本身與不適用者(sheetName、kpColumnFormat各鍵之值)以logUseDefault於console提示


//genOptReader, 產生方法(name, 空字串為元件之prop opt)之opt各鍵之讀取器(wsemi getOptReader): 未給予者取預設且不提示, 有給予但不符者取預設並提示, 字樣與去重(同一鍵同一原因每個行程一次)皆依getOptReader
//kpValue為呼叫端已自opt取出之各鍵之值: 每鍵只讀一次, 讀取時即拋錯者於取出當下原樣拋出, 不視為未給予
//提示只在該次呼叫之opt.debug恰為true時輸出, 交給該次呼叫之opt.funLog, 未給者交給元件之opt.funLog, 皆未給者以console.warn輸出; debug與funLog只關提示, 讀取拋錯者視為未給予
function genOptReader(vo, name, opt, kpValue) {
    let read = (f) => {
        try {
            return f()
        }
        catch (err) {
            return undefined
        }
    }
    let debug = read(() => get(opt, 'debug'))
    let funLog = read(() => get(opt, 'funLog'))
    if (!isfun(funLog)) {
        funLog = read(() => get(vo, 'opt.funLog'))
    }
    return getOptReader(name === '' ? 'w-aggrid-vue' : `w-aggrid-vue ${name}`, { ...kpValue, debug, funLog })
}


//isGiven, 選項是否有給予(非null、undefined)
function isGiven(v) {
    return !isnull(v) && !isundefined(v)
}


//logUseDefault, 選項有給予但非指定之值或型態時, 於console提示改用預設; 預設只輸出固定詞彙與值之形狀(valueShape: 型別、長度、鍵名), 不輸出值(使用端給之值), 值只隨logDetail、funLog之細節交出(R01、R28)
function logUseDefault(vo, name, key, v, def) {
    let diag = diagOf(vo)
    diag(`[w-aggrid-vue] ${name}: invalid ${key}, use default ${key} ${def}`, { valueShape: diag.shape(v) }, () => v)
}


//warnUseDefaultOpt, 元件prop opt之選項有給予但非指定之值或型態時提示改用預設: 出口、字樣與去重同genOptReader(opt.debug恰為true時才提示, 同一鍵同一原因每個行程一次), prop無方法名故前綴只有套件名; 不輸出給予之值
function warnUseDefaultOpt(vo, key, desc, defDesc) {
    genOptReader(vo, '', vo.opt, {}).warn(key, desc, defDesc)
}


//isGridAvailable, 表格是否可用: 元件銷毀後getApi為null; 呼叫端經getApi銷毀ag-grid後api仍在但isDestroyed為true, 其方法皆已換成只印警告之函數
function isGridAvailable(api) {
    return !!api && !(isfun(api.isDestroyed) && api.isDestroyed())
}


//getApiOrThrow, 需表格之公開方法取api之單一入口, 表格不可用時拋錯(async方法即reject); 內部延後執行之路徑改以isGridAvailable判斷後靜默略過
function getApiOrThrow(vo, name) {
    let api = vo.getApi()
    if (!isGridAvailable(api)) {
        throw new Error(`[w-aggrid-vue] ${name}: grid is not available`)
    }
    return api
}


//cvKeyText, 取欄位key之文字, 供交給ag-grid(field只收字串)與比對是否為同一欄: 有限數值轉為其文字(列物件之鍵本即文字, 故1與'1'為同一欄), 其餘原樣回傳
function cvKeyText(key) {
    return typeof key === 'number' && Number.isFinite(key) ? String(key) : key
}


//getDefKey, 由ag-grid之欄位定義取opt.keys所給之原值: field只可為文字(數值key者為其文字), 原值存於cellRendererParams.key(ag-grid供各欄自訂之參數, 不另加ag-grid不認得之鍵), 詳keys2columns; 交給使用端之key(各回呼、slot props、getDisplayDataKeys等)一律由此取得
function getDefKey(colDef) {
    return getOwn(colDef.cellRendererParams, 'key', colDef.field)
}


//getColumnKey, 取ag-grid之Column物件所對應之欄位key(opt.keys所給之原值); 不使用colId: 欄位key重複或與物件內建成員同名(如'constructor')時, ag-grid之colId為<key>_1而非key
function getColumnKey(column) {
    return getDefKey(column.getColDef())
}


//genFindColumnsByApi, 產生依欄位key取對應之全部Column物件之函數(查找規則詳genFindColumns); 逐欄查找者須於迴圈外呼叫一次
function genFindColumnsByApi(api) {
    return genFindColumns(api.getColumns(), getColumnKey)
}


//findColumn, 依欄位key取第一個對應之Column物件, 查無為null; 供只查一欄者使用
function findColumn(api, key) {
    return get(genFindColumnsByApi(api)(key), 0, null)
}


//isOptUsable, 元件之opt是否可更新表格: 為非空物件, opt.keys為非空陣列, opt.rows為陣列
function isOptUsable(opt) {
    return iseobj(opt) && isearr(opt.keys) && isarr(opt.rows)
}


//getShownBase, 取欄位顯示所依之設定(opt.keys之文字與opt.kpHeadHide)之內容副本: 以當下之opt為準, 含已給而changeOpt尚未套用者(changeOpt於下一次更新才執行); opt無效而不更新表格者為已套用之設定
function getShownBase(vo) {
    let { keys, kpHeadHide } = vo
    if (isOptUsable(vo.opt)) {
        keys = vo.opt.keys
        kpHeadHide = iseobj(vo.opt.kpHeadHide) ? vo.opt.kpHeadHide : {}
    }
    return {
        keys: map(keys, cvKeyText),
        kpHeadHide: cloneDeep(kpHeadHide),
    }
}


//isSameItems, 兩陣列之長度與各位置之元素參照是否皆相同(列序與各列物件參照之比較, 不比較列內欄位值); 供置頂置底列判斷全部數據之列陣列是否被就地改動
function isSameItems(a, b) {
    if (!isarr(a) || !isarr(b) || a.length !== b.length) {
        return false
    }
    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) {
            return false
        }
    }
    return true
}


//rowsChange第2引數之from(R38), 為引發該次觸發之動作:
//  'load', 使用端換入或改動數據(換opt、換opt.rows、就地改動、經getApi更新數據)與filterall改變, 即不是在表格內改變數據者
//  'edit'編輯儲存格, 'paste'貼上, 'upload'上傳, 'rowDrag'列拖曳寫回
//ag-grid之事件皆延後送達, 送達時之狀態可能已是其後之動作所致, 故不於送達時推定: 於引發事件之呼叫前後掛上同一事件之監聽函數, 事件於發出當下即排定由誰接收, 該函數必先於元件之agRowDataUpdated執行, 由其交出成因
//各函數寫成模組層函數而非methods, 避免經ref外露


//initRowsFrom, 建立判定所需之狀態(皆非響應式)
//  act為已換入vo.rows而ag-grid尚未更新之表格方法{ rows, from }; load為即將交給agRowDataUpdated之成因; rowsIn為ag-grid最近一次通報更新時之全部數據, 供編輯事件判斷該列是否仍在表格內
//  nEdit為已送達之編輯次數, nEditUsed為最近一次載入事件送達時之nEdit; seen為filterRows最近一次改變時之vo.rows與其內容標記(filterall生效時才有)
function initRowsFrom(vo) {
    vo.rowsFrom = { act: null, load: null, rowsIn: null, nEdit: 0, nEditUsed: 0, seen: { rows: null, mark: null } }
}


//bindRowsLoad, 掛上監聽函數, 使其後(至解除為止)發出之rowDataUpdated事件於送達時交出成因load, 回傳解除函數; 已發出之事件不受解除影響; 表格不可用時不處理
function bindRowsLoad(vo, load) {
    let api = vo.getApi()
    if (!isGridAvailable(api)) {
        return () => {}
    }
    let fn = () => {
        vo.rowsFrom.load = load
    }
    api.addEventListener('rowDataUpdated', fn)
    return () => {
        if (isGridAvailable(api)) {
            api.removeEventListener('rowDataUpdated', fn)
        }
    }
}


//setRowsAct, 表格方法(from)改變vo.rows(換入新陣列或就地改值)後呼叫, 供其後之Vue更新交出成因, 該次更新後即清除; 同一次更新前已有同一陣列之紀錄者沿用(例如rowDragChange回呼內再貼上)
function setRowsAct(vo, rows, from) {
    let st = vo.rowsFrom
    if (st.act && st.act.rows === rows) {
        return
    }
    let act = { rows, from }
    st.act = act
    vo.$nextTick(() => {
        if (st.act === act) {
            st.act = null
        }
    })
}


//watchRowsLoad, 於filterRows改變後、ag-grid收到新數據前呼叫: 定出該次載入之成因並掛上監聽函數, 於本次Vue更新後解除
//同一次更新內有數個動作者ag-grid只通報一次, 以實際交給表格之列陣列由誰給予為準
function watchRowsLoad(vo) {
    let st = vo.rowsFrom
    let rows = vo.rows
    let mark = vo.hasFilterall ? vo.rowsMark : null

    //inplace, 是否為同一列陣列而其內容改變(filterall生效時才會因此重新載入)
    let inplace = st.seen.rows === rows && st.seen.mark !== null && mark !== null && st.seen.mark !== mark
    st.seen = { rows, mark }

    //bind
    let from = st.act && st.act.rows === rows ? st.act.from : 'load'
    let unbind = bindRowsLoad(vo, { from, rows, inplace, nEdit: st.nEdit })
    vo.$nextTick(unbind)

}


//takeRowsLoad, 取用本次載入事件之from, 沒有成因者(使用端經getApi更新數據)為'load'
//filterall生效時編輯儲存格使內容改變而重新載入者為'edit': 該編輯之事件先於載入事件送達, 故以掛上監聽後有無新送達且未用過之編輯判斷
function takeRowsLoad(vo) {
    let st = vo.rowsFrom
    let load = st.load
    let nEditUsed = st.nEditUsed
    st.load = null
    st.nEditUsed = st.nEdit
    if (!load) {
        return 'load'
    }
    st.rowsIn = load.rows
    if (load.from === 'load' && load.inplace && st.nEdit > Math.max(load.nEdit, nEditUsed)) {
        return 'edit'
    }
    return load.from
}


//takeCellEdit, 取儲存格值改變事件之from: 被改之列仍在表格內(或為置頂置底列)者為'edit'
//編輯途中換入數據者, ag-grid結束編輯時仍把輸入寫入已換掉之列並通報, 表格之數據未因此改變, 故為'load'; 以最近一次已送達之載入為準而不以vo.rows, 因編輯完成後隨即換入者其編輯事件先送達
function takeCellEdit(vo, node, row) {
    let st = vo.rowsFrom
    if (!get(node, 'rowPinned') && !(st.rowsIn || vo.rows).includes(row)) {
        return 'load'
    }
    st.nEdit++
    return 'edit'
}


//applyRowsPinn, 以產生函數重算置頂(kind為'top')或置底('bottom')列並交給ag-grid; 拋錯或回傳非陣列者視為沒有該側之列, 以console error提示一次
function applyRowsPinn(vo, kind, rows) {
    let name = kind === 'top' ? 'genRowsPinnTop' : 'genRowsPinnBottom'

    //check
    if (!isfun(vo[name])) {
        return
    }

    //rowsPinn
    let rowsPinn = []
    try {
        let r = vo[name](rows)
        if (isarr(r)) {
            rowsPinn = r
        }
        else {
            pm2resolve(() => r)() //誤給async函數者, 其後失敗不成為未處理之rejection
            logFunReturn(vo, `[w-aggrid-vue] opt.${name} must return an array, no pinned ${kind} row is shown`, r)
        }
    }
    catch (err) {
        logFunThrew(vo, `[w-aggrid-vue] opt.${name} function threw, no pinned ${kind} row is shown`, err)
    }

    //api, 呼叫端之函數(含先前之cellChange等回呼)可能已銷毀表格, 不可用時略過
    let api = vo.getApi()
    if (!isGridAvailable(api)) {
        return
    }

    //update
    api.setGridOption(kind === 'top' ? 'pinnedTopRowData' : 'pinnedBottomRowData', rowsPinn)

    //pinnSnap, 記錄已套用之產生函數
    vo.pinnSnap[kind] = vo[name]

}


//getNodeRows, 依ag-grid目前之列序取各列原物件(node.data, 含不在opt.keys內之欄位, 與vo.rows之列為同一物件, 不複製), 供寫回opt.rows; 順序同getNowData
function getNodeRows(api) {
    let rs = []
    api.forEachNode((node) => {
        rs.push(node.data)
    })
    return rs
}


//isCellEditable, 元件自寫之寫入路徑(不經ag-grid編輯器直接寫入資料列者, 目前為pasteText)判斷儲存格可否編輯之單一入口
//委由ag-grid之column.isCellEditable(node)求值, 語意同opt.kpCellEditable指給colDef.editable後ag-grid自身編輯入口(雙擊、F2、鍵入)之判斷:
//布林值直接採用; 函數以該儲存格之EditableCallbackParams(node、data、column、colDef、api、context)逐儲存格求值, 回傳值依真假; 其餘型態視為不可編輯
//函數拋錯時視為不可編輯並回傳false, 不使整批寫入失敗, 拋出之錯誤交onError通報(由呼叫端決定如何提示), 通報本身再拋錯亦不外傳
function isCellEditable(column, node, onError) {
    try {
        return !!column.isCellEditable(node)
    }
    catch (err) {
        try {
            if (isfun(onError)) {
                onError(err)
            }
        }
        catch (errOnError) {
            //通報失敗不影響判斷結果
        }
        return false
    }
}


//genGetCellText, 產生取儲存格顯示文字之函數(value,key,row)=>文字, 供filterall以畫面之文字比對
//規則同畫面(cvCellTextByParams): 有kpCellFormat時用其回傳值(params為null, 同下載), 回傳null或undefined者用原值; 第1引數value不採用, 一律以getRowValue重取(key為字面鍵名)
//各欄之格式化函數先行取出, 不於逐列時反覆讀取響應式之對照表
function genGetCellText(vo, keys) {
    let kpCellFormat = vo.kpCellFormat
    let kpFormat = new Map(map(keys, (key) => [key, getOwn(kpCellFormat, key)]))
    let kpThrew = new Set()
    return (v, key, row) => {
        let value = getRowValue(row, key)
        let funCellFormat = kpFormat.get(key)
        if (!isfun(funCellFormat)) {
            return cvCellTextByParams({ value })
        }

        //valueFormatted, 函數拋錯時改用原值, 同一次過濾同一欄只於console說明一次
        let valueFormatted = null
        try {
            valueFormatted = funCellFormat(value, key, row, null)
        }
        catch (err) {
            if (!kpThrew.has(key)) {
                kpThrew.add(key)
                logErr(vo, '[w-aggrid-vue] filterall: kpCellFormat threw, the original value is used', err, { colKey: key })
            }
        }

        return cvCellTextByParams({ value, valueFormatted, bCellFormat: true })
    }
}


//downloadCore, downloadData與downloadDisplayData共用之下載流程, 兩者僅欄位keys與來源列rows不同
//寫成模組層函數而非methods, 避免經ref外露為對外API; 不呼叫grid API, 使downloadData可於表格就緒前使用
//同步可偵測之失敗一律拋錯且不產檔; 寫檔為非同步, 其失敗只能以前綴記錄於console, 無法回報呼叫端
function downloadCore(vo, name, keys, rows, opt) {

    //newError, 訊息加前綴供辨識來源, 呼叫端(如w-table-vue)可能只顯示固定訊息而不顯示錯誤內容
    let newError = (msg) => {
        return new Error(`[w-aggrid-vue] ${name}: ${msg}`)
    }

    //checkSync, 掛鉤僅支援同步回傳, 回傳Promise時先接手其rejection避免出現未處理之rejection, 再拋錯
    let checkSync = (r, nameHook) => {
        if (ispm(r)) {
            pm2resolve(() => r)()
            throw newError(`${nameHook} must return synchronously, Promise is not supported`)
        }
    }

    //opt
    if (!isobj(opt)) {
        if (isGiven(opt)) {
            logUseDefault(vo, name, 'opt', opt, '{}')
        }
        opt = {}
    }

    //spread
    let {
        funGetKeysHook,
        funGetLtdtHook,
        funGetMatHook,
        useHead,
        useFormat,
        kpColumnFormat,
        fileName,
        sheetName,
    } = opt

    //rd
    let rd = genOptReader(vo, name, opt, { funGetKeysHook, funGetLtdtHook, funGetMatHook, useHead, useFormat, kpColumnFormat, fileName })

    //hooks, 須為函數, 否則視為未給予
    funGetKeysHook = rd('funGetKeysHook', null, isfun, 'a function', 'null')
    funGetLtdtHook = rd('funGetLtdtHook', null, isfun, 'a function', 'null')
    funGetMatHook = rd('funGetMatHook', null, isfun, 'a function', 'null')

    //useHead
    useHead = rd('useHead', false, isbol, 'a boolean', 'false')

    //useFormat, 預設依kpCellFormat格式化使下載與畫面一致, 給false則下載原值
    useFormat = rd('useFormat', true, isbol, 'a boolean', 'true')

    //kpColumnFormat, 以欄位key對應該欄於Excel之儲存格格式代碼, 未指定之欄為通用格式
    kpColumnFormat = rd('kpColumnFormat', {}, isobj, 'an object', '{}')

    //fileName, 未以.xlsx結尾(不分大小寫)者即補上, 否則存出之檔無法直接開啟
    fileName = rd('fileName', 'data.xlsx', isestr, 'a non-empty string', `'data.xlsx'`)
    if (!/\.xlsx$/i.test(fileName)) {
        fileName += '.xlsx'
    }

    //sheetName, 須符合Excel分頁名稱規則(同wsemi寫檔器hucre之validateSheetName: 字串原始值, 長度以UTF-16碼元計1至31, 不含[ ] : * ? / \, 首尾非單引號, 非History), 否則寫檔時才失敗且無法回報, 故改用預設'data'
    //長度不可用lodash size(計Unicode碼位), 表情符號與擴充B區漢字各佔2個碼元; 字串原始值以typeof判斷(wsemi 1.9.69起isestr對new String()為false, 與此判準一致, 非字串與包裝字串皆視為未給而用預設)
    let bSheetName = typeof sheetName === 'string' && sheetName.length > 0 && sheetName.length <= 31 && !/[[\]:*?/\\]/.test(sheetName) && !sheetName.startsWith(`'`) && !sheetName.endsWith(`'`) && sheetName.toLowerCase() !== 'history'
    if (!bSheetName) {
        if (isGiven(sheetName)) {
            logUseDefault(vo, name, 'sheetName', sheetName, `'data'`)
        }
        sheetName = 'data'
    }

    //useKeys
    let useKeys = cloneDeep(keys)
    if (isfun(funGetKeysHook)) {
        useKeys = funGetKeysHook(useKeys)
        checkSync(useKeys, 'funGetKeysHook')
        if (!isarr(useKeys)) {
            throw newError('funGetKeysHook must return an array of keys')
        }
        //非有限之數值(Infinity)於轉為二維陣列時各列會略去該欄而表頭不略, 使其後各欄錯位, 故拒絕
        if (!every(useKeys, (key) => isestr(key) || (isnum(key) && Number.isFinite(key)))) {
            throw newError('funGetKeysHook must return an array of non-empty strings or finite numbers')
        }
        useKeys = [...useKeys] //快照, 避免掛鉤保留回傳陣列之參照於後續改寫
    }

    //check
    if (size(useKeys) === 0) {
        throw newError('no downloadable keys')
    }

    //columnFormats, 依下載之欄序(useKeys)排列各欄之格式代碼, 於執行其後之掛鉤前取定; 空字串同未指定, 其餘非字串者視為未指定並提示1次
    let columnFormats = map(useKeys, (key) => {
        return getOwn(kpColumnFormat, key, null)
    })
    let indFormat = findIndex(columnFormats, (v) => {
        return isGiven(v) && v !== '' && !isestr(v)
    })
    if (indFormat >= 0) {
        logUseDefault(vo, name, 'kpColumnFormat[<key>]', columnFormats[indFormat], 'null')
    }

    //data, 由來源列依useKeys提取; 格式化函數之row為完整來源列且讀原值, 與畫面valueFormatter之params.data一致; 取出之值cloneDeep, 掛鉤改寫不影響表格數據
    let data = map(rows, (row) => {
        let r = {}
        each(useKeys, (key) => {
            let v = getRowValue(row, key)
            if (useFormat) {
                let funCellFormat = getOwn(vo.kpCellFormat, key)
                if (isfun(funCellFormat)) {
                    let vf = funCellFormat(v, key, row, null)
                    if (!isnull(vf) && !isundefined(vf)) {
                        v = vf //回傳值原樣使用, 如何回傳由呼叫端決定
                    }
                }
            }
            if (isundefined(v)) {
                v = '' //同pickRowsByKeys對無值之預設
            }
            setRowValue(r, key, cloneDeep(v))
        })
        return r
    })

    //funGetLtdtHook, 收到格式化後之值, 可回傳空陣列(僅輸出表頭)
    if (isfun(funGetLtdtHook)) {
        data = funGetLtdtHook(data)
        checkSync(data, 'funGetLtdtHook')
        if (!isarr(data)) {
            throw newError('funGetLtdtHook must return an array')
        }
        let ind = findIndex(data, (r) => {
            return !iseobj(r)
        })
        if (ind >= 0) {
            throw newError(`funGetLtdtHook must return an array of non-empty objects, invalid row[${ind}]`)
        }
    }

    //dataOut, null轉空字串與畫面cvCellText一致, 否則ltdtkeys2mat會轉為字串'null'; 另建列物件不改動掛鉤回傳之物件
    let dataOut = map(data, (r) => {
        let t = { ...r }
        each(useKeys, (key) => {
            if (isnull(getRowValue(t, key))) {
                setRowValue(t, key, '')
            }
        })
        return t
    })

    //ltdtkeys2mat
    let mat = ltdtkeys2mat(dataOut, useKeys)

    //heads, 一律產生新陣列避免與useKeys同址; useHead時取kpHead, 無對應者退回key(同kpHead預設)
    let heads = map(useKeys, (key) => {
        return useHead ? getOwn(vo.kpHead, key, key) : key
    })

    //concat
    mat = concat([heads], mat)

    //funGetMatHook, 須回傳二維陣列且至少一列非空
    if (isfun(funGetMatHook)) {
        mat = funGetMatHook(mat)
        checkSync(mat, 'funGetMatHook')
        if (!isarr(mat) || !every(mat, isarr)) {
            throw newError('funGetMatHook must return a two-dimensional array')
        }
        if (!some(mat, (r) => {
            return size(r) > 0
        })) {
            throw newError('funGetMatHook must return at least one non-empty row')
        }
    }

    //check, Excel單一分頁之上限(含表頭列1048576列、每列16384欄), 以最終二維陣列判定(funGetLtdtHook、funGetMatHook可增減列與欄)
    //寫檔器於超過列數或欄數時皆以錯誤回覆, 惟寫檔為非同步, 只能記於console而無法回報呼叫端, 故事前同步拋錯
    if (size(mat) > 1048576) {
        throw newError('too many rows, Excel allows at most 1048576 rows including the header row')
    }
    let indWide = findIndex(mat, (r) => {
        return size(r) > 16384
    })
    if (indWide >= 0) {
        throw newError(`too many columns, Excel allows at most 16384 columns, invalid row[${indWide}]`)
    }

    //downloadExcelFileFromData, 非同步寫檔, 無法回報呼叫端; 寫檔器拒絕時wsemi以resolve回傳{ error }(例如funGetMatHook回傳寫檔器無法寫出之儲存格物件), 觸發下載時之例外則reject, 皆以前綴記錄於console
    //錯誤本體(訊息原文與堆疊, 可能含儲存格內容)預設不輸出, 只輸出錯誤摘要(R28)
    //wsemi 1.9.79起{ error }為固定詞彙字串(不帶寫檔器之原生錯誤), 原生錯誤只經其診斷出口opt.funLog(label, safe, detail)交出, 且未給funLog時wsemi預設自行console.log一則: 故給本地funLog取回原生錯誤(遮罩後之副本)
    //本地funLog不給logDetail(免wsemi自行寫console, 使輸出恆只有本套件一則)、不轉交使用端opt.funLog(使用端之funLog只收logErr那一則); 有取回者以之為logErr之err(型別即原生錯誤之型別, 細節含原因), 未取回者(wsemi於診斷出口之前即拒絕, 如fileName含NUL字元)才用固定詞彙字串
    //以旗標判斷有無取回, 不以cause===null(取回之值可為任意值)
    let hasCause = false
    let cause = null
    let funLogWsemi = (label, safe, detail) => {
        hasCause = true
        cause = detail
    }
    downloadExcelFileFromData(fileName, sheetName, mat, { columnFormats, funLog: funLogWsemi })
        .then((r) => {
            if (haskey(r, 'error')) {
                logErr(vo, `[w-aggrid-vue] ${name}: can not write excel file`, hasCause ? cause : r.error)
            }
        })
        .catch((err) => {
            logErr(vo, `[w-aggrid-vue] ${name}: can not write excel file`, err)
        })

    return mat
}


//getTooltipHtml, 由tooltip slot之vnodes取靜態HTML快照
function getTooltipHtml(comp, vnodes) {
    let VueCtor = comp.$root.constructor
    let vm = new VueCtor({
        render: h => h('div', vnodes),
    }).$mount()
    let t = vm.$el.innerHTML
    vm.$destroy()
    return cstr(t)
}


//bindTooltip, 使滑鼠移入元素時顯示提示; 內容只由該元素之監聽函數持有(不用全域函數、不用共用之內容表、不寫行內事件屬性), 故元素釋放時內容一併釋放
//以onmouseenter屬性(property)給監聽函數: 同一儲存格元素更換渲染組件時由新者直接取代, 不會重複顯示; 內容為空字串時不顯示提示
function bindTooltip(ele, t) {
    let fn = null
    if (isestr(t)) {
        fn = () => {
            domTooltip(ele, t)
        }
    }
    ele.onmouseenter = fn
    return fn
}


//unbindTooltip, 移除元素之監聽函數並收起顯示中之提示
function unbindTooltip(ele) {
    ele.onmouseenter = null
    if (ele._tippy) {
        ele._tippy.destroy()
    }
}


//CellSlotRenderer, 用於cell-render與cell-tooltip slot的Vue組件
let CellSlotRenderer = {
    render(h) {
        let cellRenderSlotFn = this.params.cellRenderSlotFn
        if (cellRenderSlotFn) {
            let vnodes = cellRenderSlotFn({
                value: this.params.value,
                valueFormatted: this.params.bCellFormat === true ? this.params.valueFormatted : undefined, //僅該欄有kpCellFormat時給予, 避免ag-grid對object欄自帶之'[object Object]'流入slot
                key: getDefKey(this.params.colDef),
                row: this.params.data,
            })
            return h('span', vnodes)
        }
        return h('span', cvCellTextByParams(this.params))
    },
    mounted() {
        let cellTooltipSlotFn = this.params.cellTooltipSlotFn
        if (cellTooltipSlotFn) {
            let vnodes = cellTooltipSlotFn({
                value: this.params.value,
                valueFormatted: this.params.bCellFormat === true ? this.params.valueFormatted : undefined, //僅該欄有kpCellFormat時給予, 避免ag-grid對object欄自帶之'[object Object]'流入slot
                key: getDefKey(this.params.colDef),
                row: this.params.data,
            })
            this.fnTooltip = bindTooltip(this.params.eGridCell, getTooltipHtml(this, vnodes))
        }
    },
    beforeDestroy() {

        //tooltip, 渲染組件銷毀之情形有三: 值更新(同一儲存格元素隨即換上新渲染組件, 監聽函數已被取代)、開始編輯(儲存格仍在, 提示照常)、儲存格被回收(捲出畫面、換列、欄位隱藏、表格銷毀), 只有第三種須移除
        //ag-grid於銷毀舊渲染組件後才放入新者或加上編輯中之class, 故待其處理完再判斷
        let ele = this.params.eGridCell
        let fn = this.fnTooltip
        if (fn) {
            Promise.resolve().then(() => {
                if (ele.onmouseenter === fn && !ele.classList.contains('ag-cell-inline-editing')) {
                    unbindTooltip(ele)
                }
            })
        }

    },
}


//HeaderSlotRenderer, 用於head-render與head-tooltip slot的Vue組件
let HeaderSlotRenderer = {
    data() {
        return {
            currentSort: null,
            filterActive: false,
            sortOrder: '',
        }
    },
    render(h) {
        let headRenderSlotFn = this.params.headRenderSlotFn
        let cJustifyContent = this.params.cJustifyContent || 'center'
        let displayName = this.params.displayName
        let key = getColumnKey(this.params.column)

        //header content
        let headerContent
        if (headRenderSlotFn) {
            headerContent = headRenderSlotFn({
                value: displayName,
                key,
            })
        }
        else {
            headerContent = [displayName]
        }

        //sort icons
        let sortChildren = []
        if (this.currentSort === 'asc') {
            sortChildren.push(
                h('span', { class: 'ag-header-icon ag-sort-ascending-icon' }, [
                    h('span', { class: 'ag-icon ag-icon-asc' }),
                ])
            )
        }
        else if (this.currentSort === 'desc') {
            sortChildren.push(
                h('span', { class: 'ag-header-icon ag-sort-descending-icon' }, [
                    h('span', { class: 'ag-icon ag-icon-desc' }),
                ])
            )
        }

        //sort order, 多欄排序時之序號, 對齊預設headTemplate之eSortOrder
        let sortOrderChildren = []
        if (this.sortOrder !== '') {
            sortOrderChildren.push(
                h('span', { class: 'ag-header-icon ag-sort-order' }, this.sortOrder)
            )
        }

        //filter icon, 對齊預設headTemplate之eFilter
        //ag-grid僅對預設HeaderComp處理filter圖示(HeaderComp.setupFilterIcon->configureFilter), 自訂headerComponent須自行監聽column之filterChanged
        let filterChildren = []
        if (this.params.enableFilterIcon !== false) {
            filterChildren.push(
                h('span', {
                    class: 'ag-header-icon ag-header-label-icon ag-filter-icon' + (this.filterActive ? '' : ' ag-hidden'),
                }, [
                    h('span', { class: 'ag-icon ag-icon-filter' }),
                ])
            )
        }

        //menu button
        //gridOptions.suppressMenuHide為true時ag-grid會為預設HeaderComp之eMenu加ag-header-menu-always-show使其常駐, 自訂headerComponent須自行加上
        let cMenuAlwaysShow = ''
        try {
            if (this.params.api.getGridOption('suppressMenuHide')) {
                cMenuAlwaysShow = ' ag-header-menu-always-show'
            }
        }
        catch (err) {
        }
        let menuChildren = []
        if (this.params.enableMenu) {
            menuChildren.push(
                h('span', {
                    class: 'ag-header-icon ag-header-cell-menu-button' + cMenuAlwaysShow,
                    on: {
                        click: (e) => {
                            e.stopPropagation()
                            this.params.showColumnMenu(e.target)
                        },
                    },
                }, [
                    h('span', { class: 'ag-icon ag-icon-menu' }),
                ])
            )
        }

        return h('div', {
            class: 'ag-cell-label-container',
            attrs: { role: 'presentation' },
            on: { click: this.onSortClicked },
        }, [
            ...menuChildren,
            h('div', {
                class: 'ag-header-cell-label',
                style: { 'justify-content': cJustifyContent },
                attrs: { role: 'presentation' },
            }, [
                h('span', {
                    class: 'ag-header-cell-text',
                    attrs: { role: 'columnheader' },
                }, headerContent),
                ...sortOrderChildren,
                ...sortChildren,
                ...filterChildren,
            ]),
        ])
    },
    methods: {
        onSortClicked(event) {
            if (this.params.enableSorting !== false) {
                this.params.progressSort(event.shiftKey)
            }
        },
        onSortChanged() {
            if (this.params.column) {
                this.currentSort = this.params.column.getSort() || null
            }

            //sortOrder, 僅於超過1欄有排序時顯示序號, 與ag-grid之SortIndicatorComp.updateSortOrder一致
            let sortOrder = ''
            let ind = this.params.column ? this.params.column.getSortIndex() : null
            if (isnum(ind) && ind >= 0) {
                let n = 0
                try {
                    let cs = this.params.api.getColumnState()
                    n = filter(cs, (v) => {
                        return isnum(get(v, 'sortIndex'))
                    }).length
                }
                catch (err) {
                }
                if (n > 1) {
                    sortOrder = cstr(ind + 1)
                }
            }
            this.sortOrder = sortOrder
        },
        onFilterChanged() {
            if (this.params.column) {
                this.filterActive = this.params.column.isFilterActive()
            }
        },
    },
    mounted() {
        //sort listener, 聽grid層級之sortChanged而非單欄之sortChanged
        //單欄sortChanged於Column.setSort時派送, 此時SortController.updateSortIndex尚未指定各欄sortIndex, 且他欄排序變動時本欄不會收到單欄事件, 序號無法重算
        //grid層級sortChanged於updateSortIndex之後派送, 與ag-grid之SortIndicatorComp.setupSort一致(其箭頭與序號皆聽grid層級事件)
        try {
            this.params.api.addEventListener('sortChanged', this.onSortChanged)
        }
        catch (err) {
        }
        this.onSortChanged()

        //filter listener
        if (this.params.column) {
            this.params.column.addEventListener('filterChanged', this.onFilterChanged)
            this.onFilterChanged()
        }

        //head tooltip
        let headTooltipSlotFn = this.params.headTooltipSlotFn
        if (headTooltipSlotFn) {
            let displayName = this.params.displayName
            let key = getColumnKey(this.params.column)
            let vnodes = headTooltipSlotFn({
                value: displayName,
                key,
            })
            bindTooltip(this.$el, getTooltipHtml(this, vnodes))
        }
    },
    beforeDestroy() {

        //tooltip, 提示掛於本組件自身之根元素, 組件銷毀時一併移除
        unbindTooltip(this.$el)

        if (this.params.column) {
            this.params.column.removeEventListener('filterChanged', this.onFilterChanged)
        }

        //grid整體destroy時api可能已失效, 故先檢查isDestroyed並try catch
        try {
            let api = this.params.api
            if (api && !(isfun(api.isDestroyed) && api.isDestroyed())) {
                api.removeEventListener('sortChanged', this.onSortChanged)
            }
        }
        catch (err) {
        }
    },
}


/**
 * @vue-prop {Object} opt 輸入資料設定物件
 * @vue-prop {Array} opt.keys 輸入資料各欄位keys，為列物件之字面鍵名：含「.」者(例如'a.b')即讀寫列之'a.b'鍵，不解析為巢狀路徑；各kp對照表與列數據皆只認自有鍵，key與物件內建成員同名(例如'constructor')時同一般欄位，列無該鍵時顯示為空白；各key為非空字串或有限數值，數值與其文字視為同一欄(例如1與'1')，故各kp對照表、showKeys、setHeadFilter等以兩者之一給予皆對得上，同時給予者依重複之key處置(各顯示一欄)，各回呼、slot props與getDisplayDataKeys交出之key為本陣列所給之原值(數值者為數值)。元件內部使用其副本，不改動給予之陣列。【破壞性變更】版本晚於2.1.108：含「.」之key原以巢狀路徑取值，改為字面鍵名
 * @vue-prop {Array} opt.rows 輸入資料列，各列為物件，內含各欄位keys之值，例[{},{},...,{}]。未給kpCellFormat與cell-render slot之欄，儲存格文字為：null與undefined為空字串，字串與數字(含Infinity)原樣，NaN為'NaN'，物件、陣列與布林值為JSON字串，無法轉為JSON字串者(循環參照、函數、Symbol等)為空字串；一律顯示為文字，不解析為HTML，須顯示元素或樣式者使用cell-render slot。【破壞性變更】版本晚於2.1.107：儲存格文字一律照原文顯示。【破壞性變更】版本晚於2.1.102：NaN由顯示'null'改為顯示'NaN'，與下載檔一致
 * @vue-prop {Object} [opt.kpHead={}] 輸入key對應head物件，預設各key值為本身key之文字，值為null、undefined者同未給(畫面與下載檔皆同)
 * @vue-prop {Number} [opt.defHeadMinWidth=null] 輸入cell預設最小寬度數字，單位為px，為0以上之有限數值或其數字字串，其餘(負值、Infinity、NaN等)視為未給予，預設為null
 * @vue-prop {Number} [opt.defHeadMaxWidth=null] 輸入cell預設最大寬度數字，有效值同opt.defHeadMinWidth，預設為null
 * @vue-prop {Object} [opt.kpHeadWidth={}] 輸入key對應cell之寬度物件，各值之有效值同opt.defHeadMinWidth，預設各key值為undefined
 * @vue-slot {Object} cell-render 輸入cell之渲染slot，slot props為{ value, key, row }
 * @vue-slot {Object} cell-tooltip 輸入cell之tooltip渲染slot，slot props為{ value, key, row }，slot內容於掛載時取靜態HTML快照，不支援事件綁定、子組件狀態與響應式更新
 * @vue-slot {Object} head-render 輸入head之渲染slot，slot props為{ value, key }，key為opt.keys所給之原值(key重複之各欄皆同)
 * @vue-slot {Object} head-tooltip 輸入head之tooltip渲染slot，slot props為{ value, key }，key同head-render，slot內容於掛載時取靜態HTML快照，不支援事件綁定、子組件狀態與響應式更新
 * @vue-prop {String} [opt.defHeadAlignH='center'] 輸入head預設之左右對齊字串，預設為'center'
 * @vue-prop {Object} [opt.kpHeadAlignH={}] 輸入key對應head之左右對齊字串物件，預設各key值為defHeadAlignH，值為null、undefined者同未給
 * @vue-prop {Boolean} [opt.defHeadSort=true] 輸入head預設之是否允許排序布林值，預設為true
 * @vue-prop {Object} [opt.kpHeadSort={}] 輸入key對應head之是否允許排序物件，預設各key值為defHeadSort，值為null、undefined者同未給
 * @vue-prop {Function|String} [opt.defHeadSortMethod=null] 輸入head預設之排序方式函數或字串，若需自行定義則給予函數，若需使用內建的自動轉型判斷方式則給予'auto'字串，預設為null；'auto'之規則(同w-component-vue之autoComparator)：由小至大依序為空值(null、undefined、空字串、NaN)、數值與數字字串(依數值大小，Infinity大於全部有限數)、其餘字串(先比長度，短者在前，相同者再依文字)、Date(依時刻)；含千分位符號之'1,200'非數字字串，含組合字元者依其字元數，兩者皆依字串規則排序，須依數值排序者請給予數值並以opt.kpCellFormat顯示千分位
 * @vue-prop {Object} [opt.kpHeadSortMethod={}] 輸入key對應head之排序方式函數或字串，若需自行定義則給予函數，若需使用內建的自動轉型判斷方式則給予'auto'字串，預設各key值為defHeadSortMethod
 * @vue-prop {Object} [opt.kpHeadFixLeft={}] 輸入key對應head之是否固定於左側物件，預設各key值為false
 * @vue-prop {Boolean} [opt.defHeadFilter=true] 輸入head預設之是否允許過濾布林值，預設為true
 * @vue-prop {Object} [opt.kpHeadFilter={}] 輸入key對應head之是否允許過濾物件，預設各key值為defHeadFilter
 * @vue-prop {String} [opt.defHeadFilterType='num'] 輸入head預設過濾器字串，可選'num'、'text'、'time'，其餘值使用預設(opt.debug為true時提示)，預設為'num'。【破壞性變更】版本晚於2.1.108：移除'set'(所用之ag-grid社群版不含該過濾器，表頭只有無法輸入之過濾框)
 * @vue-prop {Object} [opt.kpHeadFilterType={}] 輸入key對應head之過濾器物件，可使用'num'、'text'、'time'，未指定之欄採用opt.defHeadFilterType，其餘值亦採用opt.defHeadFilterType(opt.debug為true時提示)
 * @vue-prop {Boolean} [opt.defHeadDrag=true] 輸入head預設之是否允許拖曳布林值，預設為true
 * @vue-prop {Object} [opt.kpHeadDrag={}] 輸入key對應head之是否允許拖曳物件，預設各key值為defHeadDrag
 * @vue-prop {Object} [opt.kpHeadCheckBox={}] 輸入key對應head與key的各列是否使用核選方塊物件，預設各key值為false
 * @vue-prop {Object} [opt.kpHeadFocusHighlight={}] 輸入key對應key的各列於獲得焦點時是否高亮顯示物件，預設各key值為true
 * @vue-prop {Object} [opt.kpHeadHide={}] 輸入key對應head是否隱藏物件，預設各key值為false；以showKeys方法改變顯示之欄後，其後opt之變更中本物件與opt.keys之內容皆未變者保留showKeys之結果，任一內容改變時以新設定為準；同一更新週期內先改變兩者之內容再呼叫showKeys者以showKeys為準，先呼叫showKeys再改變者以新設定為準。整個opt換成新物件時，元件於下一次更新才收到，須於$nextTick後再呼叫showKeys
 * @vue-prop {Object} [opt.kpRowStyle={}] 輸入key對應row style之物件，可設定各key欄之函數，函數給予cell值需回傳之row style，預設各key值為undefined；任一函數拋錯時該列不套用任何樣式(其餘各列照常)，並於console以error層級說明，同一份opt只說明一次
 * @vue-prop {Object} [opt.kpRowDrag={}] 輸入key對應col之是否能拖曳排序物件，預設各key值為false；拖曳排序後依新列序更新opt.rows，各列保留全部欄位(含不在opt.keys內者，例如供kpCellEditable函數判斷之旗標)；回呼rowDragEnd、rowDragLeave、rowDragChange收到之row為被拖曳之整列，rows為依opt.keys提取之新列序數據副本(同getNowData，就地修改不影響表格與opt.rows)；filterall含有效關鍵字時關閉列拖曳(拖曳把手隱藏、不可拖曳，清空後恢復)，拖曳開始後、終止回呼觸發當下filterall才變為有效者，放開時仍觸發rowDragEnd或rowDragLeave，但不寫回opt.rows、不觸發rowDragChange(避免只寫回過濾後之子集而遺失其餘列)；表頭過濾或排序生效時由ag-grid自行隱藏拖曳把手；寫回後於觸發rowDragChange之前，元件內部rows已與opt.rows同為依新列序之同一陣列，回呼內同步呼叫pasteText、downloadData、getNowData所見皆為新列序；寫回以終止回呼(rowDragEnd、rowDragLeave)執行後之opt.rows為基準，只依ag-grid列序重排兩邊共有之列(同一列物件)：使用端於拖曳期間或終止回呼內新增之列留在原位置、已移除之列不復原、換新陣列者以其陣列為準；被拖曳之列已不在opt.rows(已刪除或整批換成新物件)時不寫回、不觸發rowDragChange；rowDragChange之rows為寫回後列序依當下opt.keys提取之副本，indTo為被拖曳之列於寫回後陣列之位置(使用端未動數據時同ag-grid顯示位置)
 * @vue-prop {Function} [opt.genRowsPinnTop=null] 輸入產生置頂rows函數，輸入為表內全部數據(opt.rows之全部列，不受表頭過濾、filterall與排序影響)，回傳置頂列陣列，預設為null；於表格就緒、儲存格編輯、貼上、列拖曳、上傳、opt或opt.rows換新、就地改動opt.rows(push、splice等，於更新完成後補算)、產生函數本身改變時，依當下之表內全部數據重算一次(ag-grid通報者於rowsChange之後)，產生函數由函數改為null時清除置頂列；僅filterall改變(數據未變)不重算；就地改動列內欄位值而無通知(未經儲存格編輯、貼上或換列)者無從得知，不重算，待下一次重算；產生函數拋錯或回傳非陣列時視為沒有置頂列(既有之置頂列亦清除)，表格其餘照常顯示，並於console以error層級說明，兩種情形於同一份opt各只說明一次，下一次重算時照常再呼叫
 * @vue-prop {Function} [opt.genRowsPinnBottom=null] 輸入產生置底rows函數，輸入為表內全部數據(opt.rows之全部列，不受表頭過濾、filterall與排序影響)，回傳置底列陣列，預設為null；重算時機、改為null時清除置底列、filterall改變不重算，以及產生函數拋錯或回傳非陣列時之處置(視為沒有置底列並說明一次)皆同opt.genRowsPinnTop；與置頂各自計次，每次改變各至多呼叫一次
 * @vue-prop {Object} [opt.kpColStyle={}] 輸入key對應col style之物件，可設定各key欄之col style，預設各key值為undefined
 * @vue-prop {Object} [opt.kpColSpan={}] 輸入key對應col span之物件，各key值為函數，簽名為(value, key, row, params)，回傳該儲存格合併之欄數，須為1以上之整數或其數字字串，其餘視為1(不合併)，預設各key值為undefined
 * @vue-prop {String} [opt.defCellAlignH='center'] 輸入cell預設之左右對齊字串，預設為'center'
 * @vue-prop {Object} [opt.kpCellAlignH={}] 輸入key對應cell之左右對齊字串物件，預設各key值為defCellAlignH，值為null、undefined者同未給
 * @vue-prop {Boolean} [opt.defCellEditable=false] 輸入cell預設之是否可編輯布林值，預設為false
 * @vue-prop {Object} [opt.kpCellEditable={}] 輸入key對應cell之是否可編輯物件，各key值可為布林值或函數，預設各key值為defCellEditable；值原樣指給ag-grid之colDef.editable，故語意同ag-grid：布林值代表整欄是否可編輯，函數簽名為(params)=>boolean，params同ag-grid之EditableCallbackParams(含node、data、column、colDef、api、context)，對每個儲存格逐列求值，回傳true代表該儲存格可編輯(可據以做到逐列唯讀)，其他型態(非布林值非函數)視為不可編輯；ag-grid之雙擊、F2、鍵入編輯與元件之貼上(Ctrl+V或macOS之Cmd+V、pasteText)皆依同一判斷，貼上時唯讀之儲存格略過不寫入(其餘儲存格照寫，欄位索引照常遞增)，各儲存格之判斷皆於元件寫入前完成(同一次貼上先寫入之儲存格不影響後面儲存格之判斷)，函數須無副作用；貼上時函數若拋錯，該儲存格視為不可編輯並略過(不使整批貼上失敗)，同一次貼上同一欄於console以`[w-aggrid-vue] pasteText: kpCellEditable[key] threw, ...`說明一次；以鍵盤Ctrl+V自編輯器開啟中之儲存格貼上時，編輯器會先提交瀏覽器原生貼入之文字，函數看到的是提交後之資料
 * @vue-prop {Object} [opt.kpCellFormat={}] 輸入key對應cell之值格式化函數物件，函數簽名為(value, key, row, params)，回傳顯示字串，回傳值不經套件轉換直接使用(顯示為文字，不解析為HTML，須顯示元素或樣式者使用cell-render slot)，回傳null或undefined代表不格式化維持原值；函數拋錯時該格顯示原值，並於console以error層級說明，同一份opt只說明一次(下載時拋錯則由下載方法原樣拋出)；所有原值(含null、undefined、空字串)皆原樣傳入，空值之呈現由呼叫端於函數內自行決定；作用於顯示與下載(下載時row同為該列完整數據、params為null)，排序與過濾仍依原值；與cell-render slot可並用，slot props之value為原值、valueFormatted為格式化值，預設各key值為undefined
 * @vue-prop {Object} [opt.kpConvertKeysWhenUploadData={}] 輸入上傳Excel檔案時將檔案表頭名稱轉為欄位key之對照物件，例如{ '製造商': 'make' }，於uploadData之beforeUpload之前套用，值為null、undefined者同未給(表頭名不轉換)，轉換後與檔案既有表頭同名時依欄序後者覆蓋；檔案內重複之表頭先依uploadData改名後才比對本物件，預設{}
 * @vue-prop {Function} [opt.rowsChange=()=>{}] 輸入rows change之觸發事件，傳入(rows, { from })，rows為表內全部數據之列陣列，from為引發該次觸發之動作：'load'為使用端換入或改動數據(換opt、換opt.rows、就地增減opt.rows、經getApi更新數據)或改變filterall，'edit'為編輯儲存格，'paste'為貼上(Ctrl+V、Cmd+V與pasteText)，'upload'為uploadData寫入，'rowDrag'為列拖曳寫回；'load'只表示該次觸發不是在表格內改變數據所致，不代表數據與載入時相同。各動作分別觸發而不合併：連續換入兩次者觸發兩次，換入與編輯相鄰者各以自己之from觸發；filterall含有效關鍵字時編輯或貼上1次觸發2次(第2次為重新過濾)，兩次之from相同；編輯途中換入數據者，ag-grid仍把輸入寫入已換掉之列並觸發，表格之數據未因此改變，故from為'load'，該列物件仍在新數據內者為'edit'。切換欄位顯示、表頭過濾與排序不觸發。預設為()=>{}
 * @vue-prop {Function} [opt.rowClick=()=>{}] 輸入row click之觸發事件，預設為()=>{}
 * @vue-prop {Function} [opt.rowDbClick=()=>{}] 輸入row double click之觸發事件，預設為()=>{}
 * @vue-prop {Function} [opt.rowChange=()=>{}] 輸入row change之觸發事件，預設為()=>{}
 * @vue-prop {Function} [opt.rowChecked=()=>{}] 輸入row checked之觸發事件，需使用kpHeadCheckBox開啟指定key的head與對應rows使用checkbox；勾選改變時以目前勾選之各列{ rowInd, rowIndShow, data }之陣列呼叫；已有勾選而換成新的opt.rows陣列或改變filterall時，勾選即清空並以空陣列呼叫，該次呼叫晚於變更之更新(於其後之計時器內執行，$nextTick時勾選已清空而尚未呼叫)；只改變keys、隱藏欄或固定欄而opt.rows為同一陣列者勾選保留，不呼叫；預設為()=>{}
 * @vue-prop {Function} [opt.rowMouseEnter=()=>{}] 輸入row mouseenter之觸發事件，預設為()=>{}
 * @vue-prop {Function} [opt.rowMouseLeave=()=>{}] 輸入row mouseleave之觸發事件，預設為()=>{}
 * @vue-prop {Function} [opt.cellClick=()=>{}] 輸入cell click之觸發事件，預設為()=>{}
 * @vue-prop {Function} [opt.cellDbClick=()=>{}] 輸入cell double click之觸發事件，預設為()=>{}
 * @vue-prop {Function} [opt.cellChange=()=>{}] 輸入cell change之觸發事件，預設為()=>{}
 * @vue-prop {Function} [opt.cellMouseEnter=()=>{}] 輸入cell mouseenter之觸發事件，預設為()=>{}
 * @vue-prop {Function} [opt.cellMouseLeave=()=>{}] 輸入cell mouseleave之觸發事件，預設為()=>{}
 * @vue-prop {Function} [opt.filterChange=()=>{}] 輸入filter change之觸發事件，於掛載與filterall變更時(from為'filterall')、表頭過濾變更時(含setHeadFilter、clearHeadFilter、clearHeadFilterAll，from為'heads')各觸發1次，傳入{ from, filterall, flts, isFilter }，flts為觸發後讀取當下之生效中過濾模型陣列(依opt.keys之順序，含隱藏欄)，元件或ag-grid已銷毀後不觸發，預設為()=>{}
 * @vue-prop {Boolean} [opt.autoFitColumn=false] 輸入當表格尺寸變更時自動調整欄寬布林值，預設false
 * @vue-prop {String} [opt.language='en'] 輸入指定語系字串，可選'en'、'zh-tw'、'zh-cn'，預設為'en'
 * @vue-prop {Object} [opt.localeText={}] 輸入覆寫表格文字之字典物件，鍵同ag-grid之locale鍵(例如'noRowsToShow'、'loadingOoo'、'filterOoo'，另有本套件新增之'noRowsToShowFiltered')，值為字串(可為空字串)；查找順序為先查本字典，查無再用opt.language之內建字典，故未給予時行為不變；字串原樣使用，不代入ag-grid之${variable}佔位；非物件時視為未給予，值非字串之鍵略過(兩者皆於opt.debug為true時提示)；opt變更後ag-grid新取得之文字採用新值，已顯示中之空表/過濾0筆覆蓋層文字會同步更新(其餘已渲染之元件是否重繪取決於ag-grid)。空表提示('noRowsToShow')內建文字為en'No Rows To Show'、zh-tw'無資料可顯示'、zh-cn'无数据可显示'；過濾0筆提示('noRowsToShowFiltered')內建文字為en'No Rows Match The Filter'、zh-tw'無符合過濾條件之資料'、zh-cn'无符合过滤条件的数据'
 * @vue-prop {Boolean} [opt.showOverlayWhenFilteredEmpty=true] 輸入是否於「數據列數大於0而過濾(表頭過濾或filterall)使顯示列數為0」時顯示提示覆蓋層，提示文字為localeText之'noRowsToShowFiltered'，顯示列數回到大於0時隱藏；數據本身為空(opt.rows為空陣列)時維持顯示'noRowsToShow'。【破壞性變更】本提示預設開啟：以往表頭過濾使顯示列數為0時表格只剩表頭與空白而無提示，filterall使數據為空時顯示的是'noRowsToShow'(與數據本身為空無法區分)，現在兩者皆改為顯示'noRowsToShowFiltered'，故截圖或測試若拍到過濾成0筆之表畫面會改變，欲恢復舊行為請設為false(範例見localeText、showOverlayWhenFilteredEmpty)。ag-grid 31.3.4之覆蓋層只在數據更新時判斷，表頭過濾使顯示列數為0時表格只剩表頭與空白，本選項補上提示。設為false則恢復舊行為(表頭過濾0筆不提示、filterall使數據為空時顯示'noRowsToShow')；顯示時不會蓋掉呼叫端經getApi().showLoadingOverlay()顯示之載入中覆蓋層；非布林值時使用預設true(opt.debug為true時提示)
 * @vue-prop {Boolean} [opt.debug=false] 輸入是否提示無效之選項布林值，恰為true時，opt.defHeadFilterType、opt.kpHeadFilterType、opt.localeText、opt.showOverlayWhenFilteredEmpty有給予但無效者以`[w-aggrid-vue] invalid opt.<鍵>: must be ..., using default ...`提示，不輸出給予之值，同一鍵同一原因於頁面載入期間只提示一次；交給opt.funLog，未給予時以console.warn輸出，預設false
 * @vue-prop {Boolean} [opt.logDetail=false] 輸入是否於console輸出遮罩後之細節，預設false。本套件於console輸出之診斷訊息(方法之opt本身無效之提示、寫檔失敗、使用端函數(kpCellFormat、kpRowStyle、genRowsPinnTop、genRowsPinnBottom、kpCellEditable)拋錯、非預期之內部錯誤等)預設只輸出固定詞彙、鍵名(欄位key等結構)、值之形狀(例如'(string)'、'(array, length=3)'、'(keys: a,b)')與錯誤之類別及代碼，不輸出使用端給予之值、錯誤訊息原文與堆疊；設為true時改輸出細節(使用端給予之值或錯誤本體，經wsemi遮罩)，供除錯。其值須恰為true才生效；opt本身無效(非物件)時無從攜帶選項，依預設輸出；於每次輸出時才讀取，執行中變更即時生效。各選項無效之提示不受本選項影響：本物件之選項須給予opt.debug為true，方法(downloadData、downloadDisplayData、uploadData、showKeys)之選項須於該次呼叫給予opt.debug為true才輸出，詳opt.debug與各方法
 * @vue-prop {Function} [opt.funLog=null] 輸入診斷輸出函數，格式為(label, safe, detail)=>{}，預設null。給予函數時，本套件全部之診斷輸出(含固定詞彙之提示)皆只交給它而不寫console(logDetail不作用)，故給予空函數()=>{}即可關閉本套件全部console輸出；label為固定詞彙之訊息，safe為安全摘要物件(例如{ valueShape: '(string)' }、{ errType: 'Error', errCode: 'ENOENT' })，detail為遮罩後之細節(有細節之訊息才有第3個引數，如使用端給予之無效值或錯誤本體)，函數自身拋錯或回傳rejected之Promise不影響本套件(吞下)。各選項無效之提示(opt.debug為true時才有；方法者依該次呼叫之opt.debug，且該次呼叫未另給opt.funLog時)亦交給它，此時第2個引數為{ fn, reason, key }而無第3個引數。例如：funLog: (label, safe, detail) => { 使用端之日誌 }
 * @vue-prop {Number} [height=300] 表格高度，單位為px，預設300
 * @vue-prop {String|Number|Array} [filterall=''] 輸入對全表數據進行過濾之關鍵字，逐列以opt.keys各欄(含隱藏欄，不含不在opt.keys內之欄位)之顯示文字(同畫面，有opt.kpCellFormat者為格式化後之文字)逐欄比對，任一欄含有關鍵字即保留該列，區分大小寫，不跨欄比對；數字以其文字比對；讀取欄位值即拋錯者(例如自訂getter)該欄視為空文字，其餘欄照常比對，並於console說明；給予陣列時任一關鍵字命中即保留；無效之關鍵字(空字串、null、undefined、NaN、布林值、物件)視同未給予，不過濾亦不關閉列拖曳，預設為''。【破壞性變更】版本晚於2.1.108：原以列之全部欄位(含不在opt.keys內者)原值串接為一個字串後比對
 * @vue-data {String} [state='showing'] 元件根節點(class為CompCssWAggridVue)之DOM屬性state，表示表格是否已完成淡入，供使用端(例如e2e截圖、量測)以[state="shown"]等待，取值只有'showing'與'shown'，單向轉換(showing→shown，之後不再回到showing)。'showing'：初值，表格未就緒(ag-grid尚未建立完成)，或表格已就緒而外層容器(class為CompCssWAggridVue之第一層div)0.5秒之opacity淡入尚在進行，亦含淡入結束後等待尺寸穩定及補繪之期間；'shown'：淡入已結束(以該div自身已無進行中之CSS過場為準，主要依其transitionend或transitioncancel事件；事件未到達時於表格就緒0.8秒後每50ms重查，至多再等3秒後強制結束)，且淡入期間若元件根節點之尺寸曾改變(例如表格建立後0.5秒內，所在容器以CSS過場移動並改寬)，則已待尺寸穩定(最後一次尺寸變化後0.35秒無再變化，大於autoFitColumn之欄寬重排去抖動0.3秒，故欄寬重排先於補繪；尺寸持續變動時自淡入結束起至多再等3秒即強制補繪)並自動以api.refreshCells({ force: true })重繪一次儲存格(淡入期間因尺寸變化而補繪之儲存格，其字形像素在不同次建立間會有次像素差異且不自行收斂，重繪後即固定)；淡入期間尺寸未改變者不做補繪。淡入期間尺寸有改變時，自訂cell-render slot之儲存格會被重建一次。state只反映淡入與補繪，不代表數據已載入完成；表格建立後根節點尺寸再改變(淡入結束後)不會再補繪，state亦維持'shown'
 */
export default {
    components: {
        AgGridVue: useAgGridVue,
        CellSlotRenderer,
        HeaderSlotRenderer,
    },
    props: {
        opt: {
            type: Object,
        },
        height: {
            type: Number,
            default: 300
        },
        filterall: {
            type: [String, Number, Array],
            default: ''
        },
    },
    data: function() {
        let vo = this
        return {
            dbc: debounce(),
            dbcFade: debounce(350), //淡入結束後等待尺寸穩定之去抖動, 與dbc各自獨立(去抖動只保留最後一個任務, 共用會互相取代); 須大於dbc之300ms, 使autoFitColumn於尺寸改變後之sizeColumnsToFit先執行, 補繪與落定在欄寬重排之後
            de: null,

            isReady: false,

            state: 'showing', //showing, shown; 表格未就緒或淡入中為showing, 淡入結束且淡入期間若改變尺寸則待其穩定並補繪後為shown, 詳watchFade
            hdFade: null, //淡入監聽之狀態, 詳watchFade

            bWarnedRemovedKeys: false, //opt含2.0.56已移除之kp鍵時只警告一次

            evPaste: null,
            dataPasted: '',

            width: 100,
            opacity: 0,

            autoFitColumn: false,

            language: '',
            localeText: {},
            showOverlayWhenFilteredEmpty: true,
            bOwnOverlay: false, //本元件是否曾為過濾0筆顯示noRows覆蓋層, 供該狀態結束時隱藏(只隱藏自己顯示者)

            rows: [],
            keysOpt: [], //同opt.keys之陣列參照, 供偵測使用端就地改動opt.keys, 詳changeOpt
            keys: [], //opt.keys之副本
            columns: [],

            kpHead: {},
            defHeadMinWidth: null,
            defHeadMaxWidth: null,
            kpHeadWidth: {},

            defHeadAlignH: null,
            kpHeadAlignH: {},
            defHeadSort: null,
            kpHeadSort: {},
            defHeadSortMethod: null,
            kpHeadSortMethod: {},
            kpHeadFixLeft: {},
            defHeadFilter: null,
            kpHeadFilter: {},
            defHeadFilterType: null,
            kpHeadFilterType: {},
            defHeadDrag: null,

            kpHeadDrag: {},
            kpHeadCheckBox: {},
            kpHeadFocusHighlight: {},
            kpHeadHide: {},
            kpRowStyle: {},
            kpRowDrag: {},
            kpColStyle: {},
            kpColSpan: {},

            defCellAlignH: null,
            kpCellAlignH: {},
            defCellEditable: null,
            kpCellEditable: {},
            kpCellFormat: {},
            kpConvertKeysWhenUploadData: null,

            tableClickEnable: false,
            rowsChange: function() {},
            rowChange: function() {},
            rowChecked: function() {},
            rowMouseEnter: function() {},
            rowMouseLeave: function() {},
            rowClick: function() {},
            rowDbClick: function() {},
            rowDragEnter: function() {},
            rowDragEnd: function() {},
            rowDragMove: function() {},
            rowDragLeave: function() {},
            rowDragChange: function() {},
            cellClick: function() {},
            cellDbClick: function() {},
            cellChange: function() {},
            cellMouseEnter: function() {},
            cellMouseLeave: function() {},
            filterChange: function() {},

            //因ag-grid只提供mouseout沒有mouseleave, 導致會因為內元素而觸發mouseout, 得通過暫存機制產生mouseleave事件
            vRowMouseEnter: null,
            vRowMouseLeave: null,
            eRowMouseLeaves: [],
            vCellMouseEnter: null,
            vCellMouseLeave: null,
            eCellMouseLeaves: [],
            iRowDragEnter: null,

            genRowsPinnTop: null,
            genRowsPinnBottom: null,

            // AllModules,
            gridOptions: {

                animateRows: true,

                suppressMenuHide: true, //預設為false, 代表標題右側的漢堡按鈕預先隱藏, 滑鼠移入時才顯示

                // rowHoverHighlight: true,
                suppressRowHoverHighlight: false, //ag-grid 25.3.0已由rowHoverHighlight改為suppressRowHoverHighlight

                // suppressColumnHoverHighlight: false,
                columnHoverHighlight: false, //ag-grid 26.2.0已由suppressColumnHoverHighlight改為columnHoverHighlight

                // floatingFilter: true, //ag-grid 23.1.0已改為由column給予floatingFilter

                rowDragManaged: true,

                suppressFieldDotNotation: true, //欄位key為字面鍵名, 含'.'者不解析為路徑, 使顯示、編輯、排序、過濾與下載、上傳、貼上皆讀寫列之同一鍵

                suppressRowClickSelection: true, //若開啟checkboxSelection

                singleClickEdit: true, //單點即可變更

                // stopEditingWhenGridLosesFocus: true,
                stopEditingWhenCellsLoseFocus: true, //失去焦點則停止編輯, ag-grid 25.2.2改為stopEditingWhenCellsLoseFocus

                // suppressCellFocus: true, //點擊因cell獲得焦點會出現邊框, 若關閉(suppressCellFocus=true)會導致全部cell都關閉, 另用賦予class處理

                // localeText: null,
                getLocaleText: vo.agGetLocaleText,

                getRowStyle: vo.agGetRowStyle,

                // debounceVerticalScrollbar: true,

                pinnedTopRowData: [],
                pinnedBottomRowData: [],

            },

            ag: null,

        }
    },
    created: function() {

        let vo = this

        //pinnSnap, 置頂置底列重算之快照(非響應式, 不列入data避免對快照陣列另做響應式處理): seen為changeOpt最近一次看到之vo.rows, rows與list為最近一次重算所依之vo.rows及其各列之淺複製, top與bottom為最近一次已套用之產生函數(null為未套用或已清除)
        vo.pinnSnap = { seen: null, rows: null, list: [], top: null, bottom: null }

        //pinnDirty, 就地改動各列欄位值(pasteText)而列陣列與各列物件之參照皆未變時, 標記待重算(非響應式)
        vo.pinnDirty = false

        //shown, 最近一次showKeys之結果(非響應式), 供其後opt變更而重給欄位定義時沿用, null代表未曾呼叫或已由新設定取代; shownBase為當時所依之設定(opt.keys與opt.kpHeadHide之內容), 詳syncShown
        vo.shown = null
        vo.shownBase = null

        //funIssues, 本份設定下已提示過之使用端函數問題(非響應式), 詳isFirstFunIssue
        vo.funIssues = new Set()

        //filterLast, filterRows最近一次之過濾結果(非響應式), 詳filterRows
        vo.filterLast = null

        //rowsFrom, 判定rowsChange之from; 監看filterRows而非vo.rows, 因ag-grid只於其改變時重新載入; 本監看先於ag-grid收到新數據執行(Vue依建立順序更新, 子元件在後)
        initRowsFrom(vo)
        vo.$watch('filterRows', (rows, rowsOld) => {
            if (rows !== rowsOld) { //同一陣列之內容改變時Vue亦呼叫, 此時ag-grid不重新載入
                watchRowsLoad(vo)
            }
        })

    },
    mounted: function() {

        let vo = this

        //監聽dom, 由隱藏恢復顯示時domDetect亦發出resize, 故顯示時亦會重算欄寬
        vo.de = domDetect(() => {
            return get(vo, '$refs.shell', null)
        })
        vo.de.on('resize', (s) => {
            // console.log('resize', s)
            if (vo.autoFitColumn) {
                vo.fitColumns()
            }

            //淡入期間之尺寸變化, 詳watchFade
            vo.checkFadeResize(s)

        })

        //paste, 只處理發生於本表格內(含儲存格編輯器)之貼上, 頁面他處與其他表格(含儲存格slot內之巢狀表格)之貼上皆不採用
        vo.evPaste = (e) => {
            //console.log('paste', e)

            //check, 由事件路徑找最近之表格根元素, 於window階段e.target會被shadow DOM改寫故使用composedPath
            let ele = e.composedPath().find((v) => {
                return !!get(v, 'classList') && v.classList.contains('CompCssWAggridVue')
            })
            if (ele !== vo.$el) {
                return
            }

            //save dataPasted
            vo.dataPasted = e.clipboardData ? e.clipboardData.getData('Text') : ''

        }
        window.addEventListener('paste', vo.evPaste)

    },
    beforeDestroy: function() {
        //console.log('beforeMount')

        let vo = this

        //釋放監聽
        vo.de.clear()

        //cancel, 取消尚未執行之去抖動任務(fitColumns); dbcFade由unwatchFade取消
        vo.dbc.cancel()

        //unwatchFade
        vo.unwatchFade()

        //unbindHeaderScrollSync
        vo.unbindHeaderScrollSync()

        //removeEventListener
        window.removeEventListener('paste', vo.evPaste)

    },
    computed: {

        changeParam: function() {
            //console.log('computed changeParam')

            let vo = this

            //trigger
            let opt = vo.opt
            vo.__temp__ = { opt }

            //changeOpt
            vo.changeOpt()

            return ''
        },

        changeFilterall: function() {
            // console.log('computed changeFilterall')

            let vo = this

            //trigger
            let filterall = vo.filterall
            vo.__temp__ = { filterall }

            //triggerFilterChange
            vo.triggerFilterChange('filterall')

            return ''
        },

        getRowsStyle: function(params) {
            //console.log('computed getRowsStyle', params)

            let vo = this

            if (vo.tableClickEnable) {
                return {
                    cursor: 'pointer'
                }
            }
            return {}
        },

        hasFilterall: function() {
            //console.log('computed hasFilterall')

            let vo = this

            //filterall含有效關鍵字即為生效中, 為filterRows過濾數據、列拖曳停用(suppressRowDrag與寫回守門)與filterChange之isFilter之單一判斷
            //直接以過濾函數判斷, 使何者為有效關鍵字(非空字串、數字)恆與實際過濾一致
            //filterall生效時給予ag-grid之rowData為過濾後之子集, 此時拖曳排序之寫回(依ag-grid之節點取各列)會遺失被過濾掉之列, 故生效時關閉列拖曳
            return filterRowsByAll(FILTERALL_PROBE, vo.filterall) !== FILTERALL_PROBE
        },

        rowsMark: function() {
            //console.log('computed rowsMark')

            let vo = this

            //讀取各列全部欄位之值而回傳新物件: 換列、增刪列或任一欄位值改變(響應式數據)時此物件即不同, 供filterRows判斷列數據有無改變
            each(vo.rows, (row) => {
                if (isobj(row)) {
                    Object.keys(row).forEach((k) => { //不用lodash each, 其於回傳false(欄位值為false)時中止
                        try {
                            return row[k]
                        }
                        catch (err) {
                            //讀取即拋錯之欄: 此處只為登記相依, 是否提示由filterRows決定
                        }
                    })
                }
            })
            return {}
        },

        filterRows: function() {
            //console.log('computed filterRows')

            let vo = this

            //trigger
            let rows = vo.rows
            let filterall = vo.filterall

            //check
            if (!vo.hasFilterall) {
                return rows
            }

            //mark
            let mark = vo.rowsMark

            //filter, 逐欄比對opt.keys各欄(含隱藏欄)之顯示文字; 讀取欄位值即拋錯者該欄視為空文字, 其餘欄照常比對, 同一次過濾只於console說明一次(第一個拋錯之欄)
            let keys = vo.keys
            let frs = filterRowsByAll(rows, filterall, {
                keys,
                getText: genGetCellText(vo, keys),
                onError: (err, { key }) => {
                    logErr(vo, '[w-aggrid-vue] filterall: reading the value threw, the cell is treated as empty', err, { colKey: key })
                },
            })

            //last, 列數據與filterall皆未變(只是keys、kpCellFormat換參照)而結果相同者沿用前次陣列
            //給予ag-grid不同之陣列即重新載入數據(取消列勾選並觸發rowsChange); 使用端於rowsChange內重繪而每次給予新opt時會反覆觸發
            let last = vo.filterLast
            if (last && last.mark === mark && isEqual(last.filterall, filterall) && isSameItems(last.rows, frs)) {
                return last.rows
            }
            vo.filterLast = { mark, filterall: cloneDeep(filterall), rows: frs }

            return frs
        },

    },
    methods: {

        getGridOptions: function() {
            //console.log('methods getGridOptions')

            let vo = this

            return vo.gridOptions
        },

        getApi: function() {
            // console.log('getApi')

            let vo = this

            //api, ag-grid 31.1.0的gridOptions.api已改為須由組件ref取得
            let api = get(vo, '$refs.agv.api', null)

            return api
        },

        agGetLocaleText: function(params) {
            // console.log('agGetLocaleText', params)

            let vo = this

            //key與def
            let key = params.key
            let def = params.defaultValue

            //noRowsToShow, 數據列數大於0而顯示列數為0(表頭過濾或filterall)時改用noRowsToShowFiltered, 資料本身為空時維持noRowsToShow
            if (key === 'noRowsToShow' && vo.isNoRowsFiltered()) {
                key = 'noRowsToShowFiltered'
                def = getLangText('en', key, def)
            }

            //覆寫字典優先, 以自有屬性判斷避免取到原型鏈之屬性
            if (Object.prototype.hasOwnProperty.call(vo.localeText, key)) {
                return vo.localeText[key]
            }

            //getLangText
            let t = getLangText(vo.language, key, def)

            return t
        },

        getEmptyKind: function() {
            // console.log('methods getEmptyKind')

            let vo = this

            //api
            let api = vo.getApi()
            if (!isGridAvailable(api)) {
                return ''
            }

            //顯示列數大於0
            if (api.getDisplayedRowCount() > 0) {
                return ''
            }

            //data, 數據本身為空, ag-grid於數據更新時自行顯示noRows覆蓋層
            if (size(vo.rows) === 0) {
                return 'data'
            }

            //filterall, filterall使給予ag-grid之rowData為空, ag-grid於數據更新時自行顯示noRows覆蓋層
            //以ag-grid實際採用之rowData判斷, 避免vo.rows已變更而ag-grid尚未更新時誤判
            if (size(api.getGridOption('rowData')) === 0) {
                return 'filterall'
            }

            //header, 表頭過濾使顯示列數為0, ag-grid不會顯示覆蓋層
            return 'header'
        },

        isNoRowsFiltered: function() {
            // console.log('methods isNoRowsFiltered')

            let vo = this

            //選項關閉則維持舊行為
            if (!vo.showOverlayWhenFilteredEmpty) {
                return false
            }

            let kind = vo.getEmptyKind()
            return kind === 'filterall' || kind === 'header'
        },

        getOverlayState: function() {
            // console.log('methods getOverlayState')

            let vo = this

            //ag-grid 31.3.4無公開之覆蓋層狀態查詢, 以DOM判斷: 覆蓋層顯示時.ag-overlay不含ag-hidden, 種類由.ag-overlay-wrapper之class標示(隱藏後class仍保留, 故須同時檢查是否顯示)
            //限定為本表自己之覆蓋層: 儲存格或表頭slot內若放有巢狀之表格, 其.ag-overlay在文件順序上較本表者更前面, 不可取第一個
            let eleRoot = get(vo, '$el', null) ? vo.$el.querySelector('.ag-root-wrapper') : null
            let eleOverlay = null
            if (eleRoot) {
                eleOverlay = Array.from(eleRoot.querySelectorAll('.ag-overlay')).find((e) => e.closest('.ag-root-wrapper') === eleRoot) || null
            }
            if (!eleOverlay || eleOverlay.classList.contains('ag-hidden')) {
                return { type: '', text: '' }
            }
            let eleWrapper = eleOverlay.querySelector('.ag-overlay-wrapper')
            let cl = eleWrapper ? eleWrapper.classList : null
            if (cl && cl.contains('ag-overlay-loading-wrapper')) {
                return { type: 'loading', text: eleWrapper.textContent }
            }
            if (cl && cl.contains('ag-overlay-no-rows-wrapper')) {
                return { type: 'norows', text: eleWrapper.textContent }
            }
            return { type: 'other', text: '' }
        },

        syncOverlay: function(bRefresh = false) {
            // console.log('methods syncOverlay', bRefresh)

            let vo = this

            //api
            let api = vo.getApi()
            if (!isGridAvailable(api)) {
                return
            }

            //check, 顯示列數大於0且本元件未曾顯示過濾0筆提示且不須更新文字時無事可做
            if (api.getDisplayedRowCount() > 0 && !vo.bOwnOverlay && !bRefresh) {
                return
            }

            //kind與st
            let kind = vo.getEmptyKind()
            let st = vo.getOverlayState()

            //過濾使顯示列數為0: 顯示noRows覆蓋層(文字經agGetLocaleText取得noRowsToShowFiltered)
            if (kind === 'header' && vo.showOverlayWhenFilteredEmpty) {

                //不蓋掉呼叫端顯示之載入中覆蓋層
                if (st.type === 'loading') {
                    return
                }

                vo.bOwnOverlay = true
                if (st.type !== 'norows' || (bRefresh && st.text !== vo.agGetLocaleText({ key: 'noRowsToShow', defaultValue: 'No Rows To Show' }))) {
                    api.showNoRowsOverlay()
                }
                return
            }

            //狀態結束(顯示列數回到大於0)或選項關閉: 只隱藏本元件顯示者, 不動載入中或ag-grid自行顯示者
            if (vo.bOwnOverlay) {
                vo.bOwnOverlay = false
                if (st.type === 'norows' && (kind === '' || kind === 'header')) {
                    api.hideOverlay()
                    return
                }
            }

            //opt變更後ag-grid自行顯示中之noRows覆蓋層(數據本身為空或filterall使數據為空)依新文字更新
            //不以文字為空字串視為「文字尚未寫入」而略過: localeText之空字串為有效覆寫, 重建覆蓋層之代價僅為於下一個macrotask重取文字
            if (bRefresh && st.type === 'norows' && (kind === 'data' || kind === 'filterall')) {
                if (st.text !== vo.agGetLocaleText({ key: 'noRowsToShow', defaultValue: 'No Rows To Show' })) {
                    api.showNoRowsOverlay()
                }
            }

        },

        agGetRowStyle: function(params) {
            //console.log('agGetRowStyle', params) //由各row呼叫

            let vo = this

            //style, 任一函數拋錯者該列不套樣式, 其餘各列不受影響
            let style = {}
            let bThrew = false
            each(Object.keys(vo.kpRowStyle), function(k) {
                let f = vo.kpRowStyle[k]
                let d = getRowValue(params.data, k)
                if (isfun(f)) {
                    try {
                        style = merge(style, f(d))
                    }
                    catch (err) {
                        bThrew = true
                        logFunThrew(vo, '[w-aggrid-vue] opt.kpRowStyle function threw, no style is applied to the row', err, { colKey: k })
                    }
                }
            })

            return bThrew ? {} : style
        },

        triggerRowDragChange: function(indFrom, indTo, row, rowsFull) {

            let vo = this

            //寫回(End與Leave共用): 以終止回呼(rowDragEnd、rowDragLeave)執行後之opt.rows(cur)為基準, 只依ag-grid之列序(rowsFull, 回呼前取得)重排兩邊共有之列(同一列物件), 不以rowsFull直接取代opt.rows:
            //拖曳期間或終止回呼內使用端對opt.rows之新增、刪除與換新陣列才不被蓋掉(新增之列留在原位置, 已移除之列不復原, 不多列不少列);
            //被拖曳之列已不在cur(使用端刪除該列, 或整批換成新物件)者不寫回、不觸發rowDragChange(rowDragEnd與rowDragLeave照常於呼叫本函數前觸發)

            //check, filterall生效中不寫回: 列拖曳於filterall生效時已由suppressRowDrag關閉, 此處為拖曳開始後、終止回呼觸發當下filterall才變為非空之情形;
            //此時ag-grid之rowData為過濾後之子集, rowsFull(forEachNode)只含該子集, 寫回會使opt.rows遺失被過濾掉之列並覆蓋原列序, 故不寫回、不觸發rowDragChange(rowDragEnd與rowDragLeave照常於呼叫本函數前觸發)
            if (vo.hasFilterall) {
                return
            }

            //check
            if (indFrom !== indTo) {

                //cur, 寫回基準須於終止回呼之後讀取(含回呼內使用端對opt.rows之變更)
                let cur = get(vo, 'opt.rows')

                //check, 被拖曳之列已不在寫回基準: 不寫回、不觸發rowDragChange, 亦不輸出console訊息
                if (!isarr(cur) || cur.indexOf(row) < 0) {
                    return
                }

                vo.iRowDragEnter = indTo

                //rs, 寫回結果: 各列為原列物件(保留全部欄位, 含不在opt.keys內者, 例如供editable函數判斷之旗標; 不用getNowData之投影, 否則不在keys內之欄位寫回後會消失)
                let rs = mergeRowDragRows(cur, rowsFull)

                //需使用set強制更新外部opt物件的rows並再同步更新至內部rows, 否則外面數據會沒更動
                set(vo, `opt.rows`, rs)

                //內部rows(vo.rows)與opt.rows同步為同一新陣列: set只更新opt.rows, vo.rows須待下一次Vue更新(changeOpt)才跟上,
                //回呼(rowDragChange)內同步呼叫之pasteText、downloadData等會讀到舊列序, pasteText更會以舊vo.rows回寫opt.rows而使拖曳結果回復
                //此處先同步, changeOpt其後再指派同一陣列(同參照不再通知), ag-grid之數據載入與rowsChange各仍只觸發一次
                vo.rows = rs
                setRowsAct(vo, rs, 'rowDrag')

                //keys, 當下之opt.keys(終止回呼內可能已改, vo.keys待下一次Vue更新才跟上); opt.keys無效(含就地清空)時changeOpt不更新表格, 沿用表格採用中之vo.keys(為副本, 不隨opt.keys之就地改動而變)
                let keys = isearr(get(vo, 'opt.keys')) ? vo.opt.keys : vo.keys

                //rows, 寫回後之列序依當下keys之投影(同getNowData: 各列cloneDeep後依keys提取, 就地修改不影響表格與opt.rows), 僅供回呼
                let rows = pickRowsByKeys(map(rs, (r) => cloneDeep(r)), keys)

                //indNew, 被拖曳之列於寫回後陣列之位置: 寫回後indTo處即被拖曳之列者(拖曳期間使用端未動數據之一般情形)沿用ag-grid之顯示位置indTo(同修前);
                //否則(使用端新增或移除列使位置位移, 或拖曳中表格已重新載入使indTo過時)取該列於寫回後陣列之位置
                let indNew = rs[indTo] === row ? indTo : rs.indexOf(row)

                //rowDragChange
                vo.rowDragChange(indFrom, indNew, row, rows)

                // //rowsChange, rows是內部已更新數據, 直接用於回傳函數
                // vo.rowsChange(rows) //agRowDataUpdated也會觸發並再觸發rowsChange, 故此處不觸發

            }

        },

        agRowDragEnter: function(param) {
            // console.log('methods agRowDragEnter', param)

            let vo = this

            //ind
            let ind = get(param, 'node.rowIndex', '')
            // console.log('agRowDragEnter ind', ind)

            //iRowDragEnter
            vo.iRowDragEnter = ind

            //row
            let row = get(param, 'node.data', null)

            // //rows
            // let rows = vo.getNowData()
            // // console.log('agRowDragEnd rows', cloneDeep(rows))

            //rowDragEnter
            vo.rowDragEnter(ind, -1, row)

        },

        agRowDragEnd: function(param) {
            // console.log('methods agRowDragEnd', param)

            let vo = this

            //ind
            let ind = get(param, 'node.rowIndex', '')
            // console.log('agRowDragEnd ind', ind)

            //row
            let row = get(param, 'node.data', null)

            //rows
            let rows = vo.getNowData()
            // console.log('agRowDragEnd rows', cloneDeep(rows))

            //rowsFull, 須於呼叫端回呼(rowDragEnd)之前取得, 回呼可能已銷毀表格
            let rowsFull = getNodeRows(vo.getApi())

            //rowDragEnd
            vo.rowDragEnd(vo.iRowDragEnter, ind, row, rows)

            //triggerRowDragChange, rows(回呼前之投影)只供上列回呼, 寫回後之rows於內部依寫回後列序與當下opt.keys重取
            vo.triggerRowDragChange(vo.iRowDragEnter, ind, row, rowsFull)

        },

        agRowDragMove: function(param) {
            // console.log('methods agRowDragMove', param)

            let vo = this

            //ind
            let ind = get(param, 'node.rowIndex', '')
            // console.log('agRowDragMove ind', ind)

            //row
            let row = get(param, 'node.data', null)

            // //rows
            // let rows = vo.getNowData()
            // // console.log('agRowDragMove rows', cloneDeep(rows))

            //rowDragMove
            vo.rowDragMove(vo.iRowDragEnter, ind, row)

        },

        agRowDragLeave: function(param) {
            // console.log('methods agRowDragLeave', param)

            //先move再leave至表格外, 拖曳排序依然有效, 但僅觸發DragLeave不觸發DragEnd, 得聯合處理

            let vo = this

            //ind
            let ind = get(param, 'node.rowIndex', '')
            // console.log('agRowDragLeave ind', ind)

            //row
            let row = get(param, 'node.data', null)

            //rows
            let rows = vo.getNowData()
            // console.log('agRowDragLeave rows', cloneDeep(rows))

            //rowsFull, 須於呼叫端回呼(rowDragLeave)之前取得, 回呼可能已銷毀表格
            let rowsFull = getNodeRows(vo.getApi())

            //rowDragLeave
            vo.rowDragLeave(vo.iRowDragEnter, ind, row, rows)

            //triggerRowDragChange, rows(回呼前之投影)只供上列回呼, 寫回後之rows於內部依寫回後列序與當下opt.keys重取
            vo.triggerRowDragChange(vo.iRowDragEnter, ind, row, rowsFull)

        },

        agRowDataUpdated: function(params) {
            // console.log('agRowDataUpdated', params)

            let vo = this

            //from, 未就緒者亦須取用, 以免留給下一次
            let from = takeRowsLoad(vo)

            //check, 表格載入數據也會觸發agRowDataUpdated, 通過isReady判斷是否為載入後變更
            if (!vo.isReady) {
                return
            }

            // //rows
            // let rows = vo.getNowData()
            // console.log('agRowDataUpdated rows', cloneDeep(rows))

            //rowsChange, 因為記憶體同址vo.rows會出現變更, 故直接用於回傳函數
            vo.rowsChange(vo.rows, { from })

            //syncRowsPinn, 於rowsChange之後(同agCellChange)依當下vo.rows重算置頂置底列; 數據未變者(例如filterall改變使rowData為子集)不重算
            vo.syncRowsPinn()

        },

        agRowSelect: function(params) {
            // console.log('agRowSelect', params)

            let vo = this

            //rn
            let rn = params.api.getSelectedNodes() //params.api已是vo.getApi()

            //rs
            let rs = map(rn, (r) => {
                return {
                    rowInd: cint(r.id),
                    rowIndShow: r.rowIndex,
                    data: r.data,
                }
            })

            //rowChecked
            vo.rowChecked(cloneDeep(rs))

        },

        agCellClick: function(param) {
            //console.log('methods agCellClick', param)

            let vo = this

            //key
            let key = getDefKey(param.colDef)

            //cellClick
            vo.cellClick(key, param.data)

            //rowClick
            vo.rowClick(key, param.data)

        },

        agCellDbClick: function(param) {
            //console.log('methods agCellDbClick', param)

            let vo = this

            //key
            let key = getDefKey(param.colDef)

            //cellDbClick
            vo.cellDbClick(key, param.data)

            //rowDbClick
            vo.rowDbClick(key, param.data)

        },

        agCellChange: function(param) {
            // console.log('methods agCellChange', param)

            let vo = this

            //check值變化
            if (param.oldValue !== param.newValue) {
                //值變化因為記憶體同址vo.rows會出現變更, 故使用vo.rows

                //key, from, from須於執行使用端之回呼前取定
                let key = getDefKey(param.colDef)
                let from = takeCellEdit(vo, param.node, param.data)

                //refresh
                vo.refresh()

                //cellChange
                vo.cellChange(key, param.data, vo.rows)

                //rowChange
                vo.rowChange(key, param.data, vo.rows)

                //rowsChange, 因為記憶體同址vo.rows會出現變更, 故直接用於回傳函數
                vo.rowsChange(vo.rows, { from }) //agRowDataUpdated不會觸發rowsChange, 故此處須觸發

                //syncRowsPinn, 儲存格值就地改在列物件上(列陣列與各列物件之參照不變), 故強制依當下vo.rows重算置頂與置底
                vo.syncRowsPinn(true)

            }

        },

        agModelUpdated: function(params) {
            // console.log('methods agModelUpdated', params)

            let vo = this

            //syncOverlay, 表頭過濾、filterall、數據更新等使顯示列數改變時皆會觸發(ag-grid經框架包裝之事件於內部處理完成後才送達), 同步過濾0筆之覆蓋層
            vo.syncOverlay()

        },

        agFilterChanged: function(params) {
            // console.log('methods agFilterChanged', params)

            let vo = this

            //triggerFilterChange
            vo.triggerFilterChange('heads')

        },

        agReady: function(params) {
            //console.log('methods agReady', params)

            let vo = this

            //ag
            vo.ag = params

            //bindHeaderScrollSync
            vo.bindHeaderScrollSync()

            if (vo.autoFitColumn) {

                //fitColumns
                vo.fitColumns(false)

            }

            //syncRowsPinn, 表格就緒後首次產生置頂與置底列; 使用端之產生函數拋錯者視為沒有該側之列(詳applyRowsPinn), 不影響其後之就緒動作
            vo.syncRowsPinn(true)

            //seen
            vo.pinnSnap.seen = vo.rows

            //rowsIn, 首次載入之數據
            vo.rowsFrom.rowsIn = vo.rows

            //show
            vo.opacity = 1

            //watchFade, 淡入結束(淡入期間若改變尺寸則待尺寸穩定並補繪)後state落定為shown
            if (vo.state === 'showing') {
                vo.watchFade()
            }

            //isReady
            vo.isReady = true

        },

        watchFade: function() {
            //console.log('methods watchFade')

            let vo = this

            //淡入(外層div之opacity過場, 0.5秒)與state: 表格就緒(opacity改1)時開始監聽, state於淡入結束後落定為shown
            //淡入期間因容器移動並改寬而補繪之儲存格, 其字形像素於不同次建立間有次像素差異且不自行收斂(refreshCells後即固定), 故淡入期間若根節點尺寸曾改變, 淡入結束後再待尺寸穩定(去抖動, 容器過場可能晚於淡入結束才停)並refreshCells({ force: true })一次, 補繪完成才落定; 淡入期間尺寸未改變者不補繪
            //淡入結束以位準判斷, 不依賴單一事件: 外層div自身(子樹內之過場不計)已無進行中之CSS過場(含尚未開始者, 該div為transition:all, 淡入期間若高度等亦在過場則一併等其結束)才結束;
            //主要訊號為該div自身之transitionend或transitioncancel事件, 後備訊號為表格就緒0.8秒後(過場0.5秒再留0.3秒, 同w-component-vue之createTransitionState)起每50ms重查, 至多再等3秒後強制結束(例如祖先為display:none而無過場、過場事件遺失、高負載下過場延後開始)

            //unwatchFade, 重複呼叫時先移除前次監聽
            vo.unwatchFade()

            //el, shell
            let el = get(vo, '$refs.fade', null)
            let shell = get(vo, '$refs.shell', null)
            if (!el) {
                vo.state = 'shown'
                return
            }

            //hd, w與h為淡入開始時根節點之尺寸, 供比對淡入期間是否改變尺寸
            let hd = {
                el,
                fn: null,
                timer: null,
                timerCap: null,
                w: get(shell, 'offsetWidth', 0),
                h: get(shell, 'offsetHeight', 0),
                done: false,
                resized: false,
            }

            //fn, 過場事件會自子樹冒泡, 須限定為外層div自身; 該div亦有width與height過場(fitColumns、height屬性改變), 其中任一結束但仍有他項(如opacity)進行中時不算結束
            hd.fn = (ev) => {
                if (ev.target !== el || vo.isFadeRunning(el)) {
                    return
                }
                vo.endFade(hd)
            }
            el.addEventListener('transitionend', hd.fn)
            el.addEventListener('transitioncancel', hd.fn)

            //後備計時器, 就緒0.8秒後起每50ms重查是否仍有進行中之過場, 至多再等3秒(60次)後強制結束
            let n = Math.ceil(3000 / 50)
            let poll = (i) => {
                if (vo.hdFade !== hd) {
                    return
                }
                if (!vo.isFadeRunning(el) || i >= n) {
                    vo.endFade(hd)
                    return
                }
                hd.timer = setTimeout(() => {
                    poll(i + 1)
                }, 50)
            }
            hd.timer = setTimeout(() => {
                poll(0)
            }, 800)

            //save
            vo.hdFade = hd

        },

        isFadeRunning: function(el) {
            //console.log('methods isFadeRunning')

            //外層div自身是否仍有進行中(含尚未開始)之CSS過場, getAnimations會先更新樣式, 故高負載下尚未開始之過場也會取得; 不支援getAnimations時視為無
            try {
                return some(el.getAnimations(), (a) => isstr(a.transitionProperty) && (a.pending || a.playState === 'running'))
            }
            catch (err) {
                return false
            }

        },

        unwatchFade: function() {
            //console.log('methods unwatchFade')

            let vo = this

            //hd
            let hd = vo.hdFade
            if (!hd) {
                return
            }

            //removeEventListener
            hd.el.removeEventListener('transitionend', hd.fn)
            hd.el.removeEventListener('transitioncancel', hd.fn)

            //clearTimeout, cancel
            clearTimeout(hd.timer)
            clearTimeout(hd.timerCap)
            vo.dbcFade.cancel()

            //clear
            vo.hdFade = null

        },

        checkFadeResize: function(s) {
            //console.log('methods checkFadeResize', s)

            let vo = this

            //hd, 非淡入期間(未就緒或已落定)不處理
            let hd = vo.hdFade
            if (!hd) {
                return
            }

            //尺寸與淡入開始時相同(含表格建立後domDetect首次發出之resize)者不算改變; 已判定改變者之後每次resize皆重新等待穩定, 不再比對(尺寸可能變回原值)
            if (!hd.resized) {
                let w = get(s, 'snew.width', 0)
                let h = get(s, 'snew.height', 0)
                if (Math.abs(w - hd.w) <= 1 && Math.abs(h - hd.h) <= 1) {
                    return
                }
                hd.resized = true
            }

            //淡入已結束則重新去抖動, 待尺寸穩定; 淡入未結束則於結束時處理
            if (hd.done) {
                vo.dbcFade(() => {
                    vo.finishFade(hd, true)
                })
            }

        },

        endFade: function(hd) {
            //console.log('methods endFade')

            let vo = this

            //已被取代或已結束
            if (vo.hdFade !== hd || hd.done) {
                return
            }
            hd.done = true

            //淡入結束時再量一次尺寸: 尺寸變化與淡入結束落在同一幀(或主執行緒被長任務卡住)時, transitionend先於ResizeObserver與domDetect之resize事件, resized旗標尚未更新
            if (!hd.resized) {
                let shell = get(vo, '$refs.shell', null)
                if (Math.abs(get(shell, 'offsetWidth', 0) - hd.w) > 1 || Math.abs(get(shell, 'offsetHeight', 0) - hd.h) > 1) {
                    hd.resized = true
                }
            }

            //淡入期間未改變尺寸, 直接落定
            if (!hd.resized) {
                vo.finishFade(hd, false)
                return
            }

            //淡入期間曾改變尺寸, 待尺寸穩定後補繪; 尺寸持續變動(例如超過1px之回授)時至多再等3秒即強制補繪並落定, 免state永遠停在showing
            hd.timerCap = setTimeout(() => {
                vo.finishFade(hd, true)
            }, 3000)
            vo.dbcFade(() => {
                vo.finishFade(hd, true)
            })

        },

        finishFade: function(hd, bRefresh) {
            //console.log('methods finishFade', bRefresh)

            let vo = this

            //已被取代(含元件銷毀)
            if (vo.hdFade !== hd) {
                return
            }

            //refreshCells, 表格不可用時略過
            if (bRefresh) {
                let api = vo.getApi()
                if (isGridAvailable(api)) {
                    try {
                        api.refreshCells({ force: true })
                    }
                    catch (err) {
                        logErr(vo, '[w-aggrid-vue] finishFade:', err)
                    }
                }
            }

            //unwatchFade
            vo.unwatchFade()

            //state
            vo.state = 'shown'

        },

        bindHeaderScrollSync: function() {
            //console.log('methods bindHeaderScrollSync')

            let vo = this

            //標頭容器(.ag-header-viewport)為overflow:hidden但仍可被程式捲動, 如瀏覽器對只露出一部分之欄名做scrollIntoView或focus、Playwright之locator.click皆會將目標捲入可見, 而ag-grid僅單向由資料區(.ag-center-cols-viewport)同步標頭, 標頭自行捲動時資料區不動, 欄名便對到相鄰欄之資料, 故監聽標頭捲動並使兩者回到一致(規則帳本R21)

            //unbindHeaderScrollSync
            vo.unbindHeaderScrollSync()

            //eHead, eBody, eFake, eFake為ag-grid之橫向捲軸元件(使用者拖曳捲軸時由它帶動資料區)
            let eShell = get(vo, '$refs.shell', null)
            let eHead = eShell ? eShell.querySelector('.ag-header-viewport') : null
            let eBody = eShell ? eShell.querySelector('.ag-center-cols-viewport') : null
            let eFake = eShell ? eShell.querySelector('.ag-body-horizontal-scroll-viewport') : null
            if (!eHead || !eBody) {
                return
            }

            //isSync, 容許1px: ag-grid由資料區同步標頭時會將位置取整數(GridBodyScrollFeature.onHScrollCommon之Math.round), 縮小容許值會與其取整互相追逐
            let isSync = function() {
                return Math.abs(eHead.scrollLeft - eBody.scrollLeft) < 1
            }

            //check, 於下一個畫面幀確認: ag-grid由資料區同步標頭或資料區仍在捲動(連續滾輪)時, 同幀內即會一致或資料區已動, 皆不介入; 資料區未動而仍不一致才使資料區跟上標頭(以標頭位置為準, 因目標已被有意捲入可見); 資料區捲動範圍小於標頭而到不了該位置時(標頭多出數px), 再隔一幀仍不一致則標頭還原為資料區位置
            //跟上時資料區與橫向捲軸元件一併寫入: ag-grid同一時間只接受一個捲動來源(使用者拖曳捲軸後500ms內只認捲軸, 其餘認資料區), 被拒絕之寫入不會更新捲軸位置、頂底釘選列與欄虛擬化, 兩處皆寫則不論當下由誰掌控, ag-grid都會走完整同步
            let idFrame = null
            let check = function(leftBody, bAdopted) {
                idFrame = requestAnimationFrame(() => {
                    idFrame = null
                    if (isSync() || eBody.scrollLeft !== leftBody) {
                        return
                    }
                    if (bAdopted) {
                        eHead.scrollLeft = eBody.scrollLeft
                    }
                    else {
                        let left = eHead.scrollLeft
                        eBody.scrollLeft = left
                        if (eFake) {
                            eFake.scrollLeft = left
                        }
                        check(eBody.scrollLeft, true)
                    }
                })
            }

            //evScroll
            let evScroll = () => {
                if (idFrame !== null) {
                    cancelAnimationFrame(idFrame)
                    idFrame = null
                }
                if (isSync()) {
                    return
                }
                check(eBody.scrollLeft, false)
            }

            //addEventListener
            eHead.addEventListener('scroll', evScroll, { passive: true })

            //headerScrollOff
            vo.headerScrollOff = () => {
                eHead.removeEventListener('scroll', evScroll)
                if (idFrame !== null) {
                    cancelAnimationFrame(idFrame)
                    idFrame = null
                }
            }

        },

        unbindHeaderScrollSync: function() {
            //console.log('methods unbindHeaderScrollSync')

            let vo = this

            if (isfun(vo.headerScrollOff)) {
                vo.headerScrollOff()
            }
            vo.headerScrollOff = null

        },

        leaveTable: function() {
            //console.log('methods leaveTable')

            let vo = this

            //emitCellMouseLeaves
            vo.emitCellMouseLeaves()

            //emitRowMouseLeaves
            vo.emitRowMouseLeaves()

            //clear
            vo.vRowMouseEnter = null
            vo.vRowMouseLeave = null
            vo.vCellMouseEnter = null
            vo.vCellMouseLeave = null

        },

        emitCellMouseLeaves: function() {
            //console.log('methods emitCellMouseLeaves')

            let vo = this

            //cellMouseLeave
            each(vo.eCellMouseLeaves, (v) => {
                vo.cellMouseLeave(cloneDeep(v.field), cloneDeep(v.data))
                //console.log('cellMouseLeave', cloneDeep(v.field), cloneDeep(v.data))
            })

            //clear
            vo.eCellMouseLeaves = []

        },

        emitRowMouseLeaves: function() {
            //console.log('methods emitRowMouseLeaves')

            let vo = this

            //rowMouseLeave
            each(vo.eRowMouseLeaves, (v) => {
                vo.rowMouseLeave(cloneDeep(v.field), cloneDeep(v.data))
                //console.log('rowMouseLeave', cloneDeep(v.field), cloneDeep(v.data))
            })

            //clear
            vo.eRowMouseLeaves = []

        },

        agCellMouseEnter: function(param) {
            //console.log('methods agCellMouseEnter', param)

            let vo = this

            //tvCellMouseEnter, tvRowMouseEnter
            let tvCellMouseEnter = {
                field: getDefKey(param.colDef),
                data: param.data,
            }
            let tvRowMouseEnter = {
                data: param.data, //紀錄資料只會比對data, data不一樣才觸發
            }

            //cellMouseEnter
            if (!isEqual(vo.vCellMouseEnter, tvCellMouseEnter)) {

                //emitCellMouseLeaves, 要觸發enter前先觸發leave, 避免cell leave偵測失效或過慢導致連發
                vo.emitCellMouseLeaves()

                //field, data
                let field = cloneDeep(getDefKey(param.colDef))
                let data = cloneDeep(param.data)

                //update vCellMouseEnter
                vo.vCellMouseEnter = tvCellMouseEnter

                //cellMouseEnter
                vo.cellMouseEnter(field, data)

                //push, 儲存需離開事件資訊
                vo.eCellMouseLeaves.push({
                    field,
                    data,
                })

            }

            //rowMouseEnter
            if (!isEqual(vo.vRowMouseEnter, tvRowMouseEnter)) {

                //emitRowMouseLeaves, 要觸發enter前先觸發leave, 避免row leave偵測失效或過慢導致連發
                vo.emitRowMouseLeaves()

                //field, data
                let field = cloneDeep(getDefKey(param.colDef))
                let data = cloneDeep(param.data)

                //update vRowMouseEnter
                vo.vRowMouseEnter = tvRowMouseEnter

                //rowMouseEnter
                vo.rowMouseEnter(field, data) //滑鼠最初移入的欄位依然作為資料emit出去

                //push, 儲存需離開事件資訊
                vo.eRowMouseLeaves.push({
                    field,
                    data,
                })

                //update vRowMouseLeave, 因一進列可能在同列儲存格間移動, 故需先儲存更新列數據, 若移動到相鄰儲存格時, 則可判斷因數據相同故不用觸發rowLeave
                vo.vRowMouseLeave = {
                    data: cloneDeep(param.data),
                }

            }

        },

        agCellMouseLeave: function(param) {
            //console.log('methods agCellMouseLeave', param)

            let vo = this

            //check
            if (param.event.target.contains(param.event.relatedTarget)) { //離開元素包含進入元素時則跳出, 因可能為父元素進入內元素而觸發
                //console.log('進入元素包含離開元素時則跳出')
                return
            }

            //role
            let role = null
            try {
                role = param.event.target.getAttribute('role') //離開元素的role
            }
            catch (err) {
                //console.log(err)
            }

            //check
            if (role !== 'gridcell') { //離開元素的role不是gridcell則跳出, 因有可能是cell內元素觸發
                //console.log('離開元素的role不是gridcell則跳出', param.event.target)
                return
            }

            //tvCellMouseLeave
            let tvCellMouseLeave = {
                field: cloneDeep(getDefKey(param.colDef)),
                data: cloneDeep(param.data),
            }

            //tvRowMouseLeave
            let tvRowMouseLeave = {
                data: cloneDeep(param.data),
            }

            //emitCellMouseLeaves
            if (!isEqual(vo.vCellMouseLeave, tvCellMouseLeave)) {
                vo.vCellMouseLeave = tvCellMouseLeave
                vo.emitCellMouseLeaves()
            }

            //emitRowMouseLeaves
            if (!isEqual(vo.vRowMouseLeave, tvRowMouseLeave)) {
                vo.vRowMouseLeave = tvRowMouseLeave
                vo.emitRowMouseLeaves()
            }

        },

        agCellKeyDown: function(param) {
            //console.log('methods agCellKeyDown', param)

            let vo = this

            //check, 由剪貼簿貼上
            //check, metaKey為macOS之Cmd鍵, 與ctrlKey同等
            if (!((param.event.ctrlKey || param.event.metaKey) && param.event.code === 'KeyV')) {
                return
            }
            //console.log('param', param)

            //showRowIndNow
            let showRowIndNow = param.rowIndex
            // console.log('showRowIndNow', showRowIndNow)

            //column, 直接以Column物件指定起點欄, 使欄位key重複時仍為按鍵當下之那一欄
            let column = param.column
            // console.log('column', column)

            //stopEditing, 停止cell的編輯狀態
            vo.getApi().stopEditing()

            //dataPasted, 每次paste事件所得之文字只用一次: 未收到paste事件之Ctrl+V(如宿主攔下該事件)不貼上前一次之內容
            let dataPasted = vo.dataPasted
            vo.dataPasted = ''

            //pasteText
            vo.pasteText(dataPasted, showRowIndNow, column)

        },

        /**
         * 將試算表(Excel等)複製儲存格所得之純文字貼至表格，以鍵盤Ctrl+V(macOS為Cmd+V)貼上時亦由本函數處理，鍵盤貼上只採用發生於本表格內(含編輯中之儲存格)者；須表格存在，元件或ag-grid銷毀後呼叫會拋錯
         *
         * 文字之解析：列分隔為\r\n、\n、\r皆可，欄分隔為\t，各列欄數可不同；結尾恰一個列分隔不算一列，其餘空白列、空白儲存格與儲存格之頭尾空白皆保留；以"起首且有成對之結尾"，引號內含列分隔或\t之儲存格，去除外層引號並將""還原為"，其餘儲存格之"照原文；text非字串或為空字串時不變更任何儲存格
         *
         * 寫入：自起點格依畫面之列序與欄序(略過隱藏欄；起點在固定欄時只貼至固定欄，否則只貼至非固定欄)逐格寫入，空白儲存格寫入空字串，即清除該格原值；某列沒有給予之欄不變更；整列空白之列，複製多欄者各欄皆清除(該列仍有\t)，沒有\t者只有一個空白儲存格，只清除起點欄；沒有可寫入之儲存格時不更新表格；超出表格之列與欄略過；不可編輯之儲存格(opt.kpCellEditable)略過；opt.keys內重複之key只寫入其第一欄；值一律以字串寫入，不依原值型別轉換
         *
         * 2.1.103(含)以前會先去除全文與各列之頭尾空白(含\t)並捨棄空白列，致首欄空白之列左移一欄、列尾之空白儲存格不變更、空白列之後各列上移，且以首列之欄數為全部列之欄數；其後版本依上述規則
         *
         * @param {String} text 輸入欲貼上之純文字字串
         * @param {Number|String} [showRowIndNow=null] 輸入起點格於畫面(經表頭過濾、filterall與排序後)之列索引，為由0起算之非負整數，可為整數字串，null代表首列，其餘(負數、小數、非數字之字串等)不變更任何儲存格，預設null
         * @param {String|Number} [showColKeyNow=null] 輸入起點格之欄位key，數值key可以其文字給予，null代表首欄(首欄為隱藏欄或固定欄時不變更任何儲存格)，無對應之欄時不變更任何儲存格，預設null
         * @throws {Error} 表格不存在(元件或ag-grid已銷毀)時拋錯
         */
        pasteText: function(text, showRowIndNow = null, showColKeyNow = null) {
            // console.log('methods pasteText', text, showRowIndNow, showColKeyNow)

            let vo = this

            //api, 表格不可用時拋錯
            let api = getApiOrThrow(vo, 'pasteText')

            //mShowRowInds, mShowNodes
            let mShowRowInds = []
            let mShowNodes = []
            let mData = []
            api.forEachNodeAfterFilterAndSort(function(node, k) {
                //console.log('node', node)
                mShowRowInds.push(node.id)
                mShowNodes.push(node)
                mData.push(node.data)
            })
            // console.log('mShowRowInds', mShowRowInds)
            // console.log('mData', mData)

            //check
            if (size(mShowRowInds) === 0) {
                //console.log('無有效之當前顯示數據')
                return
            }

            //mShowCols, 依畫面欄序(含隱藏欄)之各欄Column物件, 以下皆以Column物件(非colId)逐欄判斷
            // let mShowColKeys = vo.gridOptions.columnApi.getAllGridColumns()
            let mShowCols = api.getAllGridColumns() //gridOptions.columnApi已歸入api, 並須通過ref取得

            //check
            if (size(mShowCols) === 0) {
                //console.log('無有效之當前顯示數據')
                return
            }

            //columnStart, 起點欄: 未給予時為首欄, 給予Column物件(鍵盤貼上)時直接使用, 給予欄位key時取對應之欄, 查無對應欄時為null(不貼上)
            let bGivenCol = !isnull(showColKeyNow)
            let findColumns = genFindColumnsByApi(api)
            let columnStart = mShowCols[0]
            if (bGivenCol) {
                columnStart = mShowCols.indexOf(showColKeyNow) >= 0 ? showColKeyNow : findColumns(showColKeyNow)[0]
            }

            //check
            if (!columnStart) {
                return
            }

            //check
            if (bGivenCol && !columnStart.isVisible()) {
                //console.log('貼於隱藏欄, 強制取消')
                return
            }

            //pasteOnPinned, 起點在固定欄時只貼至固定欄, 否則只貼至非固定欄; 未給予起點欄者視為貼至非固定欄
            let pasteOnPinned = bGivenCol && columnStart.isPinned()
            //console.log('pasteOnPinned', pasteOnPinned)

            //onEditableError, editable函數拋錯時視為不可編輯, 同一次貼上同一欄只於console說明一次, 避免大量列時洗版
            //預設只輸出固定詞彙、欄位key(結構)與錯誤類別, 不輸出使用者函數所拋出之訊息原文(可能含該列之值)與堆疊(R28); 原文只隨logDetail、funLog之細節交出; 拋出之值為無原型物件等亦由diag.brief處理, 不再轉字串
            let kpEditableError = new Set()
            let onEditableError = (colKey) => {
                return (err) => {
                    if (!kpEditableError.has(colKey)) {
                        kpEditableError.add(colKey)
                        logErr(vo, '[w-aggrid-vue] pasteText: kpCellEditable threw, the cell is treated as not editable', err, { colKey })
                    }
                }
            }

            //dataPaste
            let dataPaste = parsePasteText(text)
            //console.log('dataPaste', dataPaste)

            //showRowIndNow, 未給予時為首列; 須為非負整數(含整數字串, 轉為數值後才計算列號), 其餘無對應之列, 同查無對應欄者不貼上
            if (isnull(showRowIndNow)) {
                showRowIndNow = 0
            }
            if (!isp0int(showRowIndNow, { useLimitSafe: true })) {
                return
            }
            showRowIndNow = cint(showRowIndNow)

            //pasteRowMax, pasteColMax, 各列欄數可不同, 故取各列之最大欄數
            let pasteRowMax = size(dataPaste)
            let pasteColMax = 0
            each(dataPaste, (v) => {
                pasteColMax = Math.max(pasteColMax, size(v))
            })

            //paste
            let i = -1
            // let rowsTemp = cloneDeep(vo.rows)
            let rows = vo.rows //記憶體得用原始記憶體, 否則applyTransaction會無法找到原始數據物件進行更新
            let updateRows = []
            let writes = []
            for (let ii = 0; ii < size(mShowCols); ii++) {
                let column = mShowCols[ii]
                //console.log('column', column)

                //check
                if (!column.isVisible()) {
                    continue //數據貼到隱藏欄位故跳過
                }

                //check
                if (column.isPinned() !== pasteOnPinned) {
                    continue //貼於固定欄位時, 數據只允許貼到固定欄位上; 不是貼於固定欄位時, 數據貼到固定欄位則跳過
                }

                //add i
                if (column === columnStart) {
                    i = 0
                }
                else if (i >= 0) { //當出現>=0就代表已經找到起點欄
                    i += 1
                }

                //modify data
                if (i >= 0 && i < pasteColMax) {
                    let pasteColInd = i
                    let trueColKey = getColumnKey(column)
                    // console.log('pasteColInd', pasteColInd, 'trueColKey', trueColKey)

                    //check, opt.keys重複時只貼至該key之第一欄, 其餘各欄讀取同一鍵, 貼上會覆蓋第一欄之值, 故跳過, i的增加還是得照常處理
                    if (findColumns(trueColKey)[0] !== column) {
                        continue
                    }

                    //onError
                    let onError = onEditableError(trueColKey)

                    for (let j = 0; j < pasteRowMax; j++) {
                        let pasteRowInd = j
                        if (showRowIndNow + j < size(mShowRowInds)) {
                            let node = mShowNodes[showRowIndNow + j]
                            // console.log('pasteRowInd', pasteRowInd, 'node.id', node.id)

                            //check, 該列沒有給予此欄之值, 不變更
                            if (pasteColInd >= size(dataPaste[pasteRowInd])) {
                                continue
                            }

                            //check, 逐儲存格判斷可否編輯(editable為函數時依該列求值), 禁止編輯之儲存格故跳過, i的增加還是得照常處理, 也就是只有不能編輯儲存格的數據不變更
                            if (!isCellEditable(column, node, onError)) {
                                continue
                            }

                            // //pasteValue
                            // let pasteValue = dataPaste[pasteRowInd][pasteColInd]
                            // console.log('pasteValue', pasteValue)

                            // //trueValue
                            // let trueValue = rowsTemp[node.id][trueColKey]
                            // console.log('trueValue', trueValue)

                            //push, 先紀錄待寫入之儲存格, 全部儲存格判斷完才寫入, 使同一次貼上先寫入之儲存格不影響後面儲存格之可編輯判斷
                            writes.push([node, trueColKey, dataPaste[pasteRowInd][pasteColInd]])

                        }

                    }
                }

            }

            //check, 沒有可寫入之儲存格(沒有文字、皆不可編輯、超出表格等)即不更新表格, 亦不改動宿主之opt.rows
            if (size(writes) === 0) {
                return
            }

            //save, 並只紀錄需變更的rows; 寫入判斷可否編輯所依之那一列(node.data), 不以node.id索引vo.rows: filterall生效時rowData為過濾後之子集, node.id為子集索引, 與vo.rows索引不同; node.data與vo.rows之列為同一物件(applyTransaction亦依此比對)
            each(writes, ([node, trueColKey, pasteValue]) => {
                setRowValue(node.data, trueColKey, pasteValue)
                updateRows.push(node.data)
            })

            //pinnDirty, 貼上就地改各列欄位值(列陣列與各列物件之參照不變), 標記待重算置頂置底列, 由其後ag-grid之rowDataUpdated於rowsChange之後重算
            vo.pinnDirty = true

            //applyTransaction, 只變更必要資料加速, 注意記憶體得用原始記憶體, 也就是updateRows得使用原始vo.rows來給予欲變更之rows, 否則applyTransaction會無法找到原始數據物件進行更新
            let unbind = bindRowsLoad(vo, { from: 'paste', rows })
            try {
                api.applyTransaction({ update: updateRows })
            }
            finally {
                unbind()
            }
            // console.log('applyTransaction', cloneDeep(updateRows))

            //需使用set強制更新外部opt物件的rows並再同步更新至內部rows, 否則外面數據會沒更動
            set(vo, `opt.rows`, rows)
            setRowsAct(vo, rows, 'paste') //filterall生效時各列之值改變會使ag-grid重新載入過濾後之數據

            // //rowsChange, rows是內部已更新數據, 直接用於回傳函數
            // vo.rowsChange(rows) //agRowDataUpdated也會觸發並再觸發rowsChange, 故此處不觸發

        },

        refresh: async function() {
            //console.log('methods refresh')

            let vo = this

            //delay
            await delay(1)

            //api, 延後執行期間可能因使用者切換組件而已銷毀, 表格不可用時略過
            let api = vo.getApi()
            if (!isGridAvailable(api)) {
                return
            }

            //redrawRows, 因資料變更不會觸發getRowStyle, 給自行redrawRows
            api.redrawRows()

            //flushAllAnimationFrames, 重建之各列其儲存格內容由ag-grid排至下一幀才填入, 於此立即填入, 避免編輯後整表空白一幀
            api.flushAllAnimationFrames()

        },

        keys2columns: function(keys) {
            //console.log('methods keys2columns')

            let vo = this

            //cs
            let cs = map(keys, function(key) {
                let o = {}

                //field, ag-grid只收字串, 數值key給其文字(列物件之鍵本即文字), 原值存於cellRendererParams.key, 由getDefKey取回
                o.field = cvKeyText(key)

                //valueGetter, valueSetter, 只給與物件內建成員同名(如'constructor'、'__proto__')之欄: ag-grid以data[field]讀寫, 列無此鍵時會讀到內建成員, 故改以getRowValue、setRowValue讀寫; 其餘欄不給, 因給予valueGetter之欄ag-grid不推斷資料型別(影響編輯器)
                if (key in Object.prototype) {
                    o.valueGetter = function(params) {
                        return getRowValue(params.data, key)
                    }
                    o.valueSetter = function(params) {
                        if (getRowValue(params.data, key) === params.newValue) {
                            return false
                        }
                        setRowValue(params.data, key, params.newValue)
                        return true
                    }
                }

                //text
                o.headerName = vo.kpHead[key]

                //sort
                o.sortable = vo.kpHeadSort[key]

                //comparator
                let funHeadSortMethod = vo.kpHeadSortMethod[key]
                if (isfun(funHeadSortMethod)) {
                    o.comparator = funHeadSortMethod
                }
                else if (funHeadSortMethod === 'auto') {
                    o.comparator = autoComparator
                }

                //filter, 欄位標題右邊的選單按鈕, 可使用數字過濾器'agNumberColumnFilter'或文字過濾器'agTextColumnFilter'
                if (vo.kpHeadFilter[key]) {
                    let t = vo.kpHeadFilterType[key]
                    if (t === 'text') {
                        o.filter = 'agTextColumnFilter'
                    }
                    else if (t === 'time') {
                        o.filter = 'agDateColumnFilter'
                    }
                    else { //num, 無效值已於changeOpt改為預設
                        o.filter = 'agNumberColumnFilter'
                    }
                }
                else {
                    o.filter = false
                }

                //floatingFilter, 欄位標題下方的文字過濾輸入區, 因ag-grid 23.1.0已改為由column給予floatingFilter, 若全部column都false, 則標題下方查詢區就會自動清除騰出空間
                o.floatingFilter = vo.kpHeadFilter[key]

                //suppressMenu
                //o.suppressMenu = true //關閉欄位標題右邊的選單按鈕

                //filterParams
                o.filterParams = {
                    // caseSensitive: true, //過濾區分大小寫, 會導致數字欄位無法被過濾
                    // applyButton: true, //彈出選單下方可加入使用按鈕
                    // clearButton: true, //彈出選單下方可加入取消按鈕
                    // filterParams: {
                    //     comparator: function(ft, cv) {
                    //         console.log('comparator', ft, cv)
                    //     }
                    // }
                }
                //filter plus, 欄位標題下方加入文字過濾輸入框
                // o.floatingFilterComponentParams = { suppressFilterButton: true }
                o.suppressFloatingFilterButton = true //關閉文字過濾輸入框右邊按鈕, 需suppressFloatingFilterButton=true, 因ag-grid 31.1.0已廢棄floatingFilterComponentParams.suppressFilterButton, 須改用suppressFloatingFilterButton

                //lockPosition, 若不拖曳而設定欄位lockPosition為true時, 該欄位會強制置左, 故不使用
                //o.lockPosition = !vo.kpHeadDrag[key]

                //suppressMovable, 指定欄位不能拖曳, 但會被其他欄位拖曳而改變位置
                o.suppressMovable = !vo.kpHeadDrag[key]

                //resizable
                o.resizable = true

                //editable
                o.editable = vo.kpCellEditable[key]
                // console.log(key, 'vo.kpCellEditable[key]', vo.kpCellEditable[key])

                //row selection
                if (vo.kpHeadCheckBox[key]) {
                    o.headerCheckboxSelection = true
                    o.headerCheckboxSelectionFilteredOnly = true //若有使用過濾filter, 點header的全選全取消核選方塊時, 僅針對過濾的rows來操作
                    o.checkboxSelection = true
                }

                //cell highlight when focused
                if (!vo.kpHeadFocusHighlight[key]) {
                    o.cellClass = 'no-border'
                }

                //flex
                // o.flex = 1

                //text-align
                let cTextAlign = vo.kpHeadAlignH[key]

                //justify-content
                let kpTA2JC = {
                    'left': 'flex-start',
                    'center': 'center',
                    'right': 'flex-end',
                }
                let cJustifyContent = kpTA2JC[cTextAlign]

                //head-render, head-tooltip slot
                let headRenderSlot = vo.$scopedSlots['head-render']
                let headTooltipSlot = vo.$scopedSlots['head-tooltip']
                if (headRenderSlot || headTooltipSlot) {
                    o.headerComponent = 'HeaderSlotRenderer'
                    o.headerComponentParams = {
                        headRenderSlotFn: headRenderSlot || null,
                        headTooltipSlotFn: headTooltipSlot || null,
                        cJustifyContent,
                    }
                }
                else {
                    //headTemplate, 基於ref=eText來尋覓與給予head字串
                    let headTemplate = `
                        <div class="ag-cell-label-container" role="presentation">
                            <span ref="eMenu" class="ag-header-icon ag-header-cell-menu-button"></span>
                            <div ref="eLabel" class="ag-header-cell-label" style="justify-content:${cJustifyContent};" role="presentation">
                                <span ref="eText" class="ag-header-cell-text" role="columnheader"></span>
                                <span ref="eSortOrder" class="ag-header-icon ag-sort-order ag-hidden" ></span>
                                <span ref="eSortAsc" class="ag-header-icon ag-sort-ascending-icon ag-hidden" ></span>
                                <span ref="eSortDesc" class="ag-header-icon ag-sort-descending-icon ag-hidden" ></span>
                                <span ref="eSortMixed" class="ag-header-icon ag-sort-mixed-icon ag-hidden"></span>
                                <span ref="eSortNone" class="ag-header-icon ag-sort-none-icon ag-hidden" ></span>
                                <span ref="eFilter" class="ag-header-icon ag-header-label-icon ag-filter-icon"></span>
                            </div>
                        </div>
                    `
                    o.headerComponentParams = {
                        template: headTemplate,
                    }
                }

                //funColSpan
                let funColSpan = getOwn(vo.kpColSpan, key)

                //colSpan
                if (isfun(funColSpan)) {
                    o.colSpan = function(params) {
                        // console.log('colSpan', params)

                        //row
                        let row = get(params, 'data', {})

                        //value
                        let value = getRowValue(row, key)

                        //funColSpan
                        let i = funColSpan(value, key, row, params)

                        //check, 有效者為1以上之整數(含整數字串), 其餘(小數、0、負數、NaN、Infinity等)視為1
                        if (!ispint(i, { useLimitSafe: true })) {
                            return 1
                        }

                        return cint(i)
                    }
                }

                //funCellFormat
                let funCellFormat = getOwn(vo.kpCellFormat, key)

                //valueFormatter, 值的格式化(如小數位)於ag-grid之valueFormatter層處理, 使顯示與下載走同一字串(community版無剪貼簿模組, 不涉及複製); 排序與過濾仍依原值(ag-grid過濾器讀原值, 數值過濾須維持數值比較)
                if (isfun(funCellFormat)) {
                    o.valueFormatter = function(params) {
                        // console.log('valueFormatter', params)

                        //row
                        let row = get(params, 'data', {})

                        //funCellFormat, 回傳值原樣交給ag-grid, 如何回傳由呼叫端決定; 回傳null或undefined時ag-grid之valueFormatted為null, renderer改用原值; 拋錯者同回傳null
                        try {
                            return funCellFormat(params.value, key, row, params)
                        }
                        catch (err) {
                            logFunThrew(vo, '[w-aggrid-vue] opt.kpCellFormat function threw, the raw value is shown', err, { colKey: key })
                            return null
                        }
                    }
                }

                //cell-render, cell-tooltip slot
                let cellRenderSlot = vo.$scopedSlots['cell-render']
                let cellTooltipSlot = vo.$scopedSlots['cell-tooltip']
                if (cellRenderSlot || cellTooltipSlot) {
                    o.cellRenderer = 'CellSlotRenderer'
                    o.cellRendererParams = {
                        key,
                        cellRenderSlotFn: cellRenderSlot || null,
                        cellTooltipSlotFn: cellTooltipSlot || null,
                        bCellFormat: isfun(funCellFormat), //供cvCellTextByParams判定是否採用valueFormatted
                    }
                }
                else {
                    o.cellRenderer = function(params) {
                        //回傳元素而非字串: ag-grid將cellRenderer回傳之字串解析為HTML, 儲存格文字須原樣顯示; 包以span同CellSlotRenderer之fallback與原DOM結構
                        let ele = document.createElement('span')
                        ele.textContent = cvCellTextByParams(params)
                        return ele
                    }
                    o.cellRendererParams = {
                        key,
                        bCellFormat: isfun(funCellFormat), //供cvCellTextByParams判定是否採用valueFormatted
                    }
                }

                //cellStyle
                let cellStyle = {
                    'text-align': vo.kpCellAlignH[key] //add align
                }
                let funColStyle = getOwn(vo.kpColStyle, key)
                if (isfun(funColStyle)) {
                    cellStyle = merge(cellStyle, funColStyle()) //add col style
                }
                o.cellStyle = cellStyle

                //fix
                let headFixLeft = getOwn(vo.kpHeadFixLeft, key)
                if (isbol(headFixLeft)) {

                    //pinned
                    o.pinned = headFixLeft ? 'left' : ''

                    // //suppressSizeToFit, true代表禁止欄位被sizeColumnsToFit, 因有pinned也需能resize與自動調整寬度, 故取消此功能
                    // if (vo.kpHeadFixLeft[key]) {
                    //     o.suppressSizeToFit = true
                    // }

                }

                //width, 內容物超過width不會自動撐開
                let headWidth = cvWidth(getOwn(vo.kpHeadWidth, key))
                if (!isnull(headWidth)) {
                    o.width = headWidth
                }

                //minWidth, ag-grid設定minWidth還是會自動被處理調整成寬度, 例如minWidth給150, 實際會依照內容長度轉成width如200, 而內容物超過轉換後的width不會自動撐開
                if (!isnull(vo.defHeadMinWidth)) {
                    o.minWidth = vo.defHeadMinWidth
                }

                //maxWidth
                if (!isnull(vo.defHeadMaxWidth)) {
                    o.maxWidth = vo.defHeadMaxWidth
                }

                //rowDrag
                let rowDrag = getOwn(vo.kpRowDrag, key)
                if (!isbol(rowDrag)) {
                    rowDrag = false //default
                }
                o.rowDrag = rowDrag

                //hide
                let hide = getOwn(vo.kpHeadHide, key)
                if (!isbol(hide)) {
                    hide = false //default
                }
                o.hide = hide

                return o
            })

            //shown, 曾以showKeys切換欄位者沿用其顯示與隱藏及欄序, 否則重給欄位定義時會還原為opt之設定; 未記錄之欄依opt之設定並置於最後
            let shown = vo.shown
            if (shown) {
                each(cs, (o) => {
                    o.hide = shown.hide.has(o.field) ? shown.hide.get(o.field) : o.hide
                })
                let getOrder = (o) => {
                    let i = shown.order.indexOf(o.field)
                    return i >= 0 ? i : size(shown.order)
                }
                cs.sort((a, b) => getOrder(a) - getOrder(b)) //sort為穩定排序, 同序者維持opt.keys之順序
            }

            return cs
        },

        syncShown: function() {
            //console.log('methods syncShown')

            let vo = this

            //showKeys之結果於opt變更後沿用, 僅於opt.keys或opt.kpHeadHide之內容改變(以內容比對, 非參照)時改以新設定為準
            //showKeys已依尚未套用之設定記錄者(詳showKeys), 至此套用該設定時內容相同, 故保留其結果
            let base = getShownBase(vo)
            if (!isEqual(base, vo.shownBase)) {
                vo.shownBase = base
                vo.shown = null
            }

        },

        changeOpt: function() {
            //console.log('methods changeOpt')

            let vo = this

            //check, 未給予(null、undefined)時不提示; 有給予但非非空物件時提示表格不更新(R01、R03)
            if (!iseobj(vo.opt)) {
                if (isGiven(vo.opt)) {
                    logFixed(vo, '[w-aggrid-vue] opt is invalid, it must be an object with keys and rows, the table is not updated')
                }
                return
            }

            //check removed keys, 2.0.56起改用slot, 呼叫端沿用舊文件傳入時提示; 僅警告不改行為, 每實例只警告一次
            if (!vo.bWarnedRemovedKeys) {
                let kpRemoved = {
                    kpCellRender: 'cell-render',
                    kpCellTooltip: 'cell-tooltip',
                    kpHeadRender: 'head-render',
                    kpHeadTooltip: 'head-tooltip',
                }
                each(kpRemoved, (slotName, k) => {
                    if (haskey(vo.opt, k)) {
                        vo.bWarnedRemovedKeys = true
                        logFixed(vo, `[w-aggrid-vue] opt.${k} was removed in 2.0.56, use scoped slot '${slotName}' instead`)
                    }
                })
            }

            //check keys
            let tKeys = get(vo, 'opt.keys')
            if (!isearr(tKeys)) {
                logFixed(vo, '[w-aggrid-vue] opt.keys is invalid, it must be a non-empty array of keys, the table is not updated')
                return
            }

            //check rows
            let tRows = get(vo, 'opt.rows')
            if (!isarr(tRows)) {
                logFixed(vo, '[w-aggrid-vue] opt.rows is invalid, it must be an array, the table is not updated')
                return
            }

            //funIssues, 套用新設定後使用端函數之提示重新計次
            vo.funIssues.clear()

            //setobj
            //回傳無原型物件: 各key皆寫為自有鍵(含'__proto__'), 且查無之key恆為undefined
            //emptyAsDef為true者, 值為null、undefined之鍵同未給而用預設; 其餘對照表原樣採用(如kpHeadFilter以null關閉該欄之過濾)
            function setobj(keys, def, kpobj, emptyAsDef = false) {
                let o = Object.create(null)
                each(keys, function(key) {
                    let h = def(key)
                    if (isobj(kpobj)) {
                        let v = getOwn(kpobj, key, h)
                        if (!emptyAsDef || isGiven(v)) {
                            h = v
                        }
                    }
                    o[key] = h
                })
                return o
            }

            //autoFitColumn, ag-grid僅有
            let autoFitColumn = false
            if (isbol(vo.opt.autoFitColumn)) {
                autoFitColumn = vo.opt.autoFitColumn
            }
            vo.autoFitColumn = autoFitColumn

            //keys, 取opt.keys之副本, 使元件採用中之欄位只於opt變更時改變, 不隨使用端就地改動其陣列而與表格不一致; 內容相同時沿用原副本, 避免其參照改變而重新過濾
            //keysOpt保留原陣列之參照並於此讀取, 使就地改動(push、splice等)仍觸發本函數而更新表格, 含opt本身非響應式者
            vo.keysOpt = vo.opt.keys
            let keys = Array.from(vo.keysOpt) //空位轉為undefined
            if (!isEqual(keys, vo.keys)) {
                vo.keys = keys
            }

            //kpHead
            vo.kpHead = setobj(vo.keys,
                function(key) {
                    return cvKeyText(key) //預設使用key做head
                },
                vo.opt.kpHead,
                true
            )

            //defHeadAlignH
            vo.defHeadAlignH = 'center'
            if (arrHas(vo.opt.defHeadAlignH, ['left', 'center', 'right'])) {
                vo.defHeadAlignH = vo.opt.defHeadAlignH
            }

            //kpHeadAlignH
            vo.kpHeadAlignH = setobj(vo.keys,
                function(key) {
                    return vo.defHeadAlignH
                },
                vo.opt.kpHeadAlignH,
                true
            )

            //defHeadSort
            vo.defHeadSort = true
            if (isbol(vo.opt.defHeadSort)) {
                vo.defHeadSort = vo.opt.defHeadSort
            }

            //kpHeadSort
            vo.kpHeadSort = setobj(vo.keys,
                function(key) {
                    return vo.defHeadSort
                },
                vo.opt.kpHeadSort,
                true
            )

            //defHeadSortMethod
            vo.defHeadSortMethod = null
            if (isfun(vo.opt.defHeadSortMethod) || isestr(vo.opt.defHeadSortMethod)) {
                vo.defHeadSortMethod = vo.opt.defHeadSortMethod
            }

            //kpHeadSortMethod
            vo.kpHeadSortMethod = setobj(vo.keys,
                function(key) {
                    return vo.defHeadSortMethod
                },
                vo.opt.kpHeadSortMethod
            )

            //kpHeadFixLeft
            vo.kpHeadFixLeft = {}
            if (iseobj(vo.opt.kpHeadFixLeft)) {
                vo.kpHeadFixLeft = vo.opt.kpHeadFixLeft
            }

            //defHeadFilter
            vo.defHeadFilter = true
            if (isbol(vo.opt.defHeadFilter)) {
                vo.defHeadFilter = vo.opt.defHeadFilter
            }

            //kpHeadFilter
            vo.kpHeadFilter = setobj(vo.keys,
                function(key) {
                    return vo.defHeadFilter
                },
                vo.opt.kpHeadFilter
            )

            //defHeadFilterType
            vo.defHeadFilterType = 'num'
            if (HEAD_FILTER_TYPES.indexOf(vo.opt.defHeadFilterType) >= 0) {
                vo.defHeadFilterType = vo.opt.defHeadFilterType
            }
            else if (isGiven(vo.opt.defHeadFilterType)) {
                warnUseDefaultOpt(vo, 'defHeadFilterType', DESC_HEAD_FILTER_TYPE, `'num'`)
            }

            //kpHeadFilterType, 各欄之值未給予或無效時皆採用defHeadFilterType
            let kpHeadFilterType = setobj(vo.keys,
                function(key) {
                    return vo.defHeadFilterType
                },
                vo.opt.kpHeadFilterType
            )
            each(vo.keys, (key) => {
                let t = kpHeadFilterType[key]
                if (HEAD_FILTER_TYPES.indexOf(t) >= 0) {
                    return
                }
                if (isGiven(t)) {
                    warnUseDefaultOpt(vo, 'kpHeadFilterType[<key>]', DESC_HEAD_FILTER_TYPE, 'opt.defHeadFilterType')
                }
                kpHeadFilterType[key] = vo.defHeadFilterType
            })
            vo.kpHeadFilterType = kpHeadFilterType

            //defHeadDrag
            vo.defHeadDrag = true
            if (isbol(vo.opt.defHeadDrag)) {
                vo.defHeadDrag = vo.opt.defHeadDrag
            }

            //kpHeadDrag
            vo.kpHeadDrag = setobj(vo.keys,
                function(key) {
                    return vo.defHeadDrag
                },
                vo.opt.kpHeadDrag
            )

            //kpHeadCheckBox
            vo.kpHeadCheckBox = setobj(vo.keys,
                function(key) {
                    return false //每個col皆預設false
                },
                vo.opt.kpHeadCheckBox
            )

            //kpHeadFocusHighlight
            vo.kpHeadFocusHighlight = setobj(vo.keys,
                function(key) {
                    return true //每個col皆預設true
                },
                vo.opt.kpHeadFocusHighlight
            )

            //kpHeadHide
            vo.kpHeadHide = {}
            if (iseobj(vo.opt.kpHeadHide)) {
                vo.kpHeadHide = vo.opt.kpHeadHide
            }

            //kpRowStyle
            vo.kpRowStyle = {}
            if (iseobj(vo.opt.kpRowStyle)) {
                vo.kpRowStyle = vo.opt.kpRowStyle
            }

            //kpRowDrag
            vo.kpRowDrag = {}
            if (iseobj(vo.opt.kpRowDrag)) {
                vo.kpRowDrag = vo.opt.kpRowDrag
            }

            //genRowsPinnTop
            vo.genRowsPinnTop = null
            if (isfun(vo.opt.genRowsPinnTop)) {
                vo.genRowsPinnTop = vo.opt.genRowsPinnTop
            }

            //genRowsPinnBottom
            vo.genRowsPinnBottom = null
            if (isfun(vo.opt.genRowsPinnBottom)) {
                vo.genRowsPinnBottom = vo.opt.genRowsPinnBottom
            }

            //kpColStyle
            vo.kpColStyle = {}
            if (iseobj(vo.opt.kpColStyle)) {
                vo.kpColStyle = vo.opt.kpColStyle
            }

            //kpColSpan
            vo.kpColSpan = {}
            if (iseobj(vo.opt.kpColSpan)) {
                vo.kpColSpan = vo.opt.kpColSpan
            }

            //kpCellFormat
            vo.kpCellFormat = {}
            if (iseobj(vo.opt.kpCellFormat)) {
                vo.kpCellFormat = vo.opt.kpCellFormat
            }

            //defHeadMinWidth
            vo.defHeadMinWidth = cvWidth(vo.opt.defHeadMinWidth)

            //defHeadMaxWidth
            vo.defHeadMaxWidth = cvWidth(vo.opt.defHeadMaxWidth)

            //kpHeadWidth
            vo.kpHeadWidth = {}
            if (iseobj(vo.opt.kpHeadWidth)) {
                vo.kpHeadWidth = vo.opt.kpHeadWidth
            }

            //defCellAlignH
            vo.defCellAlignH = 'center'
            if (arrHas(vo.opt.defCellAlignH, ['left', 'center', 'right'])) {
                vo.defCellAlignH = vo.opt.defCellAlignH
            }

            //kpCellAlignH
            vo.kpCellAlignH = setobj(vo.keys,
                function(key) {
                    return vo.defCellAlignH
                },
                vo.opt.kpCellAlignH,
                true
            )

            //defCellEditable
            vo.defCellEditable = false
            if (isbol(vo.opt.defCellEditable)) {
                vo.defCellEditable = vo.opt.defCellEditable
            }

            //kpCellEditable
            vo.kpCellEditable = setobj(vo.keys,
                function(key) {
                    return vo.defCellEditable
                },
                vo.opt.kpCellEditable
            )

            //tableClickEnable
            vo.tableClickEnable = false

            //rowsChange
            vo.rowsChange = function() {}
            if (isfun(vo.opt.rowsChange)) {
                vo.rowsChange = vo.opt.rowsChange
            }

            //rowClick
            vo.rowClick = function() {}
            if (isfun(vo.opt.rowClick)) {
                vo.rowClick = vo.opt.rowClick
                vo.tableClickEnable = true
            }

            //rowDbClick
            vo.rowDbClick = function() {}
            if (isfun(vo.opt.rowDbClick)) {
                vo.rowDbClick = vo.opt.rowDbClick
                vo.tableClickEnable = true
            }

            //rowChange
            vo.rowChange = function() {}
            if (isfun(vo.opt.rowChange)) {
                vo.rowChange = vo.opt.rowChange
            }

            //rowChecked
            vo.rowChecked = function() {}
            if (isfun(vo.opt.rowChecked)) {
                vo.rowChecked = vo.opt.rowChecked
            }

            //rowMouseEnter
            vo.rowMouseEnter = function() {}
            if (isfun(vo.opt.rowMouseEnter)) {
                vo.rowMouseEnter = vo.opt.rowMouseEnter
            }

            //rowMouseLeave
            vo.rowMouseLeave = function() {}
            if (isfun(vo.opt.rowMouseLeave)) {
                vo.rowMouseLeave = vo.opt.rowMouseLeave
            }

            //rowDragEnter
            vo.rowDragEnter = function() {}
            if (isfun(vo.opt.rowDragEnter)) {
                vo.rowDragEnter = vo.opt.rowDragEnter
            }

            //rowDragEnd
            vo.rowDragEnd = function() {}
            if (isfun(vo.opt.rowDragEnd)) {
                vo.rowDragEnd = vo.opt.rowDragEnd
            }

            //rowDragMove
            vo.rowDragMove = function() {}
            if (isfun(vo.opt.rowDragMove)) {
                vo.rowDragMove = vo.opt.rowDragMove
            }

            //rowDragLeave
            vo.rowDragLeave = function() {}
            if (isfun(vo.opt.rowDragLeave)) {
                vo.rowDragLeave = vo.opt.rowDragLeave
            }

            //rowDragChange
            vo.rowDragChange = function() {}
            if (isfun(vo.opt.rowDragChange)) {
                vo.rowDragChange = vo.opt.rowDragChange
            }

            //cellClick
            vo.cellClick = function() {}
            if (isfun(vo.opt.cellClick)) {
                vo.cellClick = vo.opt.cellClick
                vo.tableClickEnable = true
            }

            //cellDbClick
            vo.cellDbClick = function() {}
            if (isfun(vo.opt.cellDbClick)) {
                vo.cellDbClick = vo.opt.cellDbClick
                vo.tableClickEnable = true
            }

            //cellChange
            vo.cellChange = function() {}
            if (isfun(vo.opt.cellChange)) {
                vo.cellChange = vo.opt.cellChange
            }

            //cellMouseEnter
            vo.cellMouseEnter = function() {}
            if (isfun(vo.opt.cellMouseEnter)) {
                vo.cellMouseEnter = vo.opt.cellMouseEnter
            }

            //cellMouseLeave
            vo.cellMouseLeave = function() {}
            if (isfun(vo.opt.cellMouseLeave)) {
                vo.cellMouseLeave = vo.opt.cellMouseLeave
            }

            //filterChange
            vo.filterChange = function() {}
            if (isfun(vo.opt.filterChange)) {
                vo.filterChange = vo.opt.filterChange
            }

            //kpConvertKeysWhenUploadData
            vo.kpConvertKeysWhenUploadData = {}
            if (iseobj(vo.opt.kpConvertKeysWhenUploadData)) {
                vo.kpConvertKeysWhenUploadData = vo.opt.kpConvertKeysWhenUploadData
            }

            //language
            vo.language = 'en' //'en', 'zh-tw', 'zh-cn'
            if (isestr(vo.opt.language)) {
                vo.language = vo.opt.language
            }

            //localeText, 未給予(null、undefined)用內建字典且不提示; 非物件時提示並用內建字典; 值非字串之鍵略過並提示(R01)
            let localeText = Object.create(null)
            if (isGiven(vo.opt.localeText)) {
                if (isobj(vo.opt.localeText)) {
                    each(Object.keys(vo.opt.localeText), (k) => {
                        let v = vo.opt.localeText[k]
                        if (isstr(v)) {
                            localeText[k] = v
                        }
                        else {
                            warnUseDefaultOpt(vo, 'localeText[<key>]', 'a string', 'text')
                        }
                    })
                }
                else {
                    warnUseDefaultOpt(vo, 'localeText', 'an object of strings', '{}')
                }
            }
            vo.localeText = localeText

            //showOverlayWhenFilteredEmpty, 預設true; 非布林值時提示並用預設
            let showOverlayWhenFilteredEmpty = true
            if (isbol(vo.opt.showOverlayWhenFilteredEmpty)) {
                showOverlayWhenFilteredEmpty = vo.opt.showOverlayWhenFilteredEmpty
            }
            else if (isGiven(vo.opt.showOverlayWhenFilteredEmpty)) {
                warnUseDefaultOpt(vo, 'showOverlayWhenFilteredEmpty', 'a boolean', 'true')
            }
            vo.showOverlayWhenFilteredEmpty = showOverlayWhenFilteredEmpty

            //syncShown, 須於產生columns之前
            vo.syncShown()

            //columns, 需放在給予rows之前, 避免給予rows沒有column設定
            vo.columns = vo.keys2columns(vo.keys)

            //rows
            vo.rows = vo.opt.rows

            //syncOverlay, opt變更(localeText、language、showOverlayWhenFilteredEmpty、rows)後於表格更新完成再同步覆蓋層: 已顯示之提示文字隨之更新, 關閉選項時隱藏本元件顯示之過濾0筆提示
            vo.$nextTick(() => {
                vo.syncOverlay(true)
            })

            //syncRowsPinnByOpt, opt變更中ag-grid不會通報者(就地改opt.rows、換產生函數)於更新完成後補算置頂置底列; opt.rows指到新陣列者由agRowDataUpdated於rowsChange之後重算
            vo.$nextTick(() => {
                vo.syncRowsPinnByOpt()
            })

        },

        setRowsPinnTop: function(rows) {
            // console.log('methods setRowsPinnTop', rows)

            let vo = this

            //applyRowsPinn
            applyRowsPinn(vo, 'top', rows)

        },

        setRowsPinnBottom: function(rows) {
            // console.log('methods setRowsPinnBottom', rows)

            let vo = this

            //applyRowsPinn
            applyRowsPinn(vo, 'bottom', rows)

        },

        clearRowsPinn: function(kind) {
            // console.log('methods clearRowsPinn', kind)

            let vo = this

            //api, 不可用時略過
            let api = vo.getApi()
            if (!isGridAvailable(api)) {
                return
            }

            //update, 產生函數已改為null(不再有置頂或置底列): 只清除先前由本元件套用者
            if (kind === 'top') {
                api.setGridOption('pinnedTopRowData', [])
                vo.pinnSnap.top = null
            }
            else {
                api.setGridOption('pinnedBottomRowData', [])
                vo.pinnSnap.bottom = null
            }

        },

        syncRowsPinn: function(force = false) {
            // console.log('methods syncRowsPinn', force)

            let vo = this

            //置頂置底列重算之單一入口: 依當下vo.rows(表內全部數據, 非filterall過濾後之子集)與產生函數, 置頂與置底各至多重算一次
            //重算時機(皆於rowsChange之後): agReady(首次)、agCellChange(強制)、agRowDataUpdated(ag-grid載入或更新數據後: 換opt、換opt.rows、貼上、上傳、列拖曳)、syncRowsPinnByOpt(opt變更後ag-grid無事件者: 就地改opt.rows、換產生函數)
            //未變者不重算: 全部數據(列陣列參照、各列參照與列序)與產生函數皆同於上次重算且未被標記待重算者(例如filterall改變)略過

            //gen
            let genTop = isfun(vo.genRowsPinnTop) ? vo.genRowsPinnTop : null
            let genBottom = isfun(vo.genRowsPinnBottom) ? vo.genRowsPinnBottom : null

            //sn
            let sn = vo.pinnSnap

            //check, 現無產生函數且先前未套用過任何產生函數: 不處理, 不改動表格之pinnedTopRowData、pinnedBottomRowData
            if (!genTop && !genBottom && !sn.top && !sn.bottom) {
                return
            }

            //api, 呼叫端之函數(含先前之cellChange等回呼)可能已銷毀表格, 不可用時略過
            let api = vo.getApi()
            if (!isGridAvailable(api)) {
                return
            }

            //rows
            let rows = vo.rows

            //bRows, 全部數據是否已變(強制、待重算標記、列陣列參照不同、同一列陣列但各列參照或列序不同)
            let bRows = force || vo.pinnDirty || sn.rows !== rows || !isSameItems(sn.list, rows)

            //top
            if (genTop) {
                if (bRows || genTop !== sn.top) {
                    vo.setRowsPinnTop(rows)
                }
            }
            else if (sn.top) {
                vo.clearRowsPinn('top')
            }

            //bottom
            if (genBottom) {
                if (bRows || genBottom !== sn.bottom) {
                    vo.setRowsPinnBottom(rows)
                }
            }
            else if (sn.bottom) {
                vo.clearRowsPinn('bottom')
            }

            //snapshot, 產生函數拋錯者亦已視為沒有該側之列而套用, 同樣記錄, 數據與產生函數未變前不再呼叫
            if (genTop || genBottom) {
                if (bRows) {
                    sn.rows = rows
                    sn.list = rows.slice()
                }
            }
            else {
                sn.rows = null
                sn.list = []
            }
            vo.pinnDirty = false

        },

        syncRowsPinnByOpt: function() {
            // console.log('methods syncRowsPinnByOpt')

            let vo = this

            //sn
            let sn = vo.pinnSnap

            //seen, 本次與上次changeOpt所見之vo.rows
            let seen = sn.seen
            sn.seen = vo.rows

            //check, 表格尚未就緒者由agReady首次產生
            if (!vo.isReady) {
                return
            }

            //check, opt.rows已指到新陣列者: ag-grid載入數據後必觸發rowDataUpdated, 由agRowDataUpdated於rowsChange之後重算, 此處不先重算, 維持rowsChange先於重算之固定時序
            if (seen !== vo.rows) {
                return
            }

            //syncRowsPinn, 同一陣列者(就地改opt.rows、換產生函數)ag-grid無事件, 於此補算; 內容與產生函數皆未變者不重算
            vo.syncRowsPinn()

        },

        /**
         * 改變顯示之欄位，keys_new內之欄顯示、其餘opt.keys之欄隱藏，被固定之欄不論順序皆顯示於固定區
         *
         * 結果依呼叫當時之opt(含同一更新週期內已改變而尚未套用者)記錄，其後opt.keys與opt.kpHeadHide之內容皆未再改變者保留；任一內容於呼叫後改變時以新設定為準。整個opt換成新物件時，元件於下一次更新才收到，須於$nextTick後再呼叫
         *
         * @param {Array} keys_new 輸入欲顯示之欄位key陣列，各元素須為非空字串或有限數值(與其文字視為同一欄)，未知之key略過，空陣列代表全部隱藏
         * @param {Object} [opt={}] 輸入設定物件，未給予或非物件時為{}(後者於console提示)，預設{}
         * @param {Boolean} [opt.applyOrder=true] 輸入是否依keys_new之順序調整欄位順序布林值，false時僅切換顯示與隱藏，未給予或無效時為true，預設true
         * @param {Boolean} [opt.debug=false] 輸入是否提示無效之選項布林值，恰為true時，opt.applyOrder有給予但無效者以`[w-aggrid-vue showKeys] invalid opt.applyOrder: must be a boolean, using default true`提示，同一原因於頁面載入期間只提示一次，預設false
         * @param {Function} [opt.funLog=null] 輸入接收opt.debug之提示之函數，格式為(msg, { fn, reason, key })=>{}，未給予時交給表格之opt.funLog，皆未給予時以console.warn輸出，預設null
         * @throws {Error} keys_new不合約定或表格不可用(尚未就緒或已銷毀)時拋錯，不改變欄位狀態
         */
        showKeys: function(keys_new, opt = {}) {
            // console.log('methods showKeys', keys_new, opt)

            let vo = this

            //check, keys_new為必要之資料: 須為陣列且元素為非空字串或有限數值(欄位key), 否則拋錯且不改變欄位狀態; 未知之key由ag-grid略過, 空陣列代表全部隱藏
            if (!isarr(keys_new) || !every(keys_new, (key) => isestr(cvKeyText(key)))) {
                throw new Error('[w-aggrid-vue] showKeys: keys must be an array of non-empty strings or finite numbers')
            }

            //keys_new, 一律以文字比對欄位
            keys_new = map(keys_new, cvKeyText)

            //api, 表格不可用時拋錯
            let api = getApiOrThrow(vo, 'showKeys')

            //opt
            if (!isobj(opt)) {
                if (isGiven(opt)) {
                    logUseDefault(vo, 'showKeys', 'opt', opt, '{}')
                }
                opt = {}
            }

            //applyOrder, 預設true代表依keys_new之順序調整欄位順序; false代表僅切換顯示與隱藏, 維持目前欄位順序(含使用者拖曳後之順序)
            let rd = genOptReader(vo, 'showKeys', opt, { applyOrder: get(opt, 'applyOrder') })
            let applyOrder = rd('applyOrder', true, isbol, 'a boolean', 'true')

            //keys_old
            let keys_old = map(vo.keys, cvKeyText)
            // console.log('keys_old', keys_old)

            //keys_nouse
            let keys_nouse = difference(keys_old, keys_new)
            // console.log('keys_nouse', keys_nouse)

            //csn, 僅給colId與hide, 不回灌getColumnState之width、sort、pinned等其他欄位狀態; colId須由欄位key對應之Column物件取得, 未知之key無對應者略過
            let csn = []
            let findColumns = genFindColumnsByApi(api)
            let push = (key, hide) => {
                each(findColumns(key), (col) => {
                    csn.push({ colId: col.getColId(), hide })
                })
            }
            each(keys_new, function(key) {
                push(key, false)
            })
            each(keys_nouse, function(key) {
                push(key, true) //未顯示column改為隱藏
            })
            // console.log('csn', csn)

            //applyColumnState
            //applyOrder為true時依csn調整欄位順序; 被ag-grid固定(pinned)之欄位不論順序為何, 皆固定顯示於左側區
            api.applyColumnState({ //gridOptions.columnApi已歸入api, 並須通過ref取得
                state: csn,
                applyOrder,
            })

            //shown, 記錄套用後各欄之顯示與隱藏及欄序(皆以欄位key之文字記錄), 供其後opt變更時沿用, 詳syncShown與keys2columns
            let base = getShownBase(vo)
            if (isEqual(base, vo.shownBase)) {
                let cols = api.getAllGridColumns()
                let getText = (col) => cvKeyText(getColumnKey(col))
                vo.shown = {
                    hide: new Map(map(cols, (col) => [getText(col), !col.isVisible()])),
                    order: map(cols, getText),
                }
                return
            }

            //opt.keys或opt.kpHeadHide於同一更新週期內已先改變而尚未套用: 表格仍為舊欄位, 改依新設定推得套用後之結果(同先套用新設定再呼叫本方法), 並以新設定為所依之設定, 使其後之changeOpt保留本次結果
            //不依keys_new調整順序者, 新設定之內容改變時欄序本即還原為opt.keys之順序
            let keys_hide = difference(base.keys, keys_new)
            vo.shownBase = base
            vo.shown = {
                hide: new Map(map(base.keys, (key) => [key, keys_hide.includes(key)])),
                order: applyOrder ? concat(keys_new, keys_hide) : base.keys,
            }

        },

        getFilters: async function() {
            // console.log('methods getFilters')

            let vo = this

            //nextTick, 由computed(changeFilterall)於首次render中觸發時子組件ag-grid尚未建立, 須延至本次更新結束後才取api
            await vo.$nextTick()

            //api, 表格不可用時拋錯(即reject)
            let api = getApiOrThrow(vo, 'getFilters')

            //fm, 以同步之getFilterModel取各欄生效中之過濾模型(含隱藏欄); 不使用getColumnFilterInstance, 其對未啟用過濾之欄與不存在之key永不resolve
            let fm = api.getFilterModel()

            //flts, 依vo.keys之順序輸出(getFilterModel之鍵序為過濾器之建立順序); 模型以colId為鍵, 故由欄位key對應之Column物件取colId
            let flts = []
            let findColumns = genFindColumnsByApi(api)
            each(vo.keys, (key) => {
                let column = findColumns(key)[0]
                let md = column ? getOwn(fm, column.getColId()) : null
                if (iseobj(md)) {
                    flts.push(md)
                }
            })

            return flts
        },

        clearHeadFilterAll: async function() {
            //console.log('methods clearHeadFilterAll')

            let vo = this

            //api, 表格不可用時拋錯(即reject)
            let api = getApiOrThrow(vo, 'clearHeadFilterAll')

            //bFiltered, 有生效中之過濾時, setFilterModel於模型改變後會自行觸發onFilterChanged
            let bFiltered = iseobj(api.getFilterModel())

            //reset all filters
            api.setFilterModel(null)

            //fire onFilterChanged, 無生效中之過濾時才自行觸發(呼叫後一律發出1次filterChange), 避免與setFilterModel重複觸發而發出2次
            if (!bFiltered) {
                api.onFilterChanged()
            }

        },

        clearHeadFilter: async function(key) {
            //console.log('methods clearHeadFilter', key)

            let vo = this

            //api, 表格不可用時拋錯(即reject)
            let api = getApiOrThrow(vo, 'clearHeadFilter')

            //setModel, 表格建立時無數據列者須待首批數據列載入後才完成(ag-grid型別推斷期間排隊)
            // ft.setModel(null)
            await api.setColumnFilterModel(findColumn(api, key) || key, null) //setModel改為setColumnFilterModel

            //api, 等待期間表格可能已銷毀, 重新取得
            api = getApiOrThrow(vo, 'clearHeadFilter')

            //fire onFilterChanged
            api.onFilterChanged()

        },

        setHeadFilter: async function(key, value, type = 'contains') {
            //console.log('methods setHeadFilter', key, value, type)

            let vo = this

            //api, 表格不可用時拋錯(即reject)
            let api = getApiOrThrow(vo, 'setHeadFilter')

            // let tpsText = [
            //     'empty',
            //     'equals',
            //     'notEqual',
            //     'lessThan',
            //     'lessThanOrEqual',
            //     'greaterThan',
            //     'greaterThanOrEqual',
            //     'inRange',
            //     'contains',
            //     'notContains',
            //     'startsWith',
            //     'endsWith',
            //     'blank',
            //     'notBlank',
            // ]

            // let tpsNumber = [
            //     'empty',
            //     'equals',
            //     'notEqual',
            //     'lessThan',
            //     'lessThanOrEqual',
            //     'greaterThan',
            //     'greaterThanOrEqual',
            //     'inRange',
            //     'contains',
            //     'notContains',
            //     'startsWith',
            //     'endsWith',
            //     'blank',
            //     'notBlank',
            // ]

            //m
            let m = {
                type,
                // filter: cstr(value), //ag-grid 23版有修改filter判斷式, 其內使用trim故限定value需為字串
                filter: value, //ag-grid 31.1.0已修復
            }

            //setModel, 表格建立時無數據列者須待首批數據列載入後才完成(ag-grid型別推斷期間排隊)
            // ft.setModel(m)
            await api.setColumnFilterModel(findColumn(api, key) || key, m) //setModel改為setColumnFilterModel

            //api, 等待期間表格可能已銷毀, 重新取得
            api = getApiOrThrow(vo, 'setHeadFilter')

            //fire onFilterChanged
            api.onFilterChanged()

        },

        getDisplayDataKeys: function() {
            //console.log('methods getDisplayDataKeys')

            let vo = this

            //api, 表格不可用時拋錯
            let api = getApiOrThrow(vo, 'getDisplayDataKeys')

            //cols, 顯示中之欄位且依畫面欄序(左固定、中間、右固定), 同ag-grid匯出之預設欄位; getColumnState之順序不反映固定欄(kpHeadFixLeft)之位置故不使用
            let cols = api.getAllDisplayedColumns() //gridOptions.columnApi已歸入api, 並須通過ref取得

            //show keys
            let keys = map(cols, getColumnKey)

            return keys
        },

        getDisplayData: function() {
            //console.log('methods getDisplayData')

            let vo = this

            //api, 表格不可用時拋錯
            let api = getApiOrThrow(vo, 'getDisplayData')

            //rs
            let rs = []
            api.forEachNodeAfterFilterAndSort((node) => {
                rs.push(cloneDeep(node.data))
            })

            //show keys
            let keys = vo.getDisplayDataKeys()

            //pickRowsByKeys, 全部欄位隱藏時keys為空而回傳[]
            let data = pickRowsByKeys(rs, keys)

            return data
        },

        getNowData: function() {
            //console.log('methods getNowData')

            let vo = this

            //api, 表格不可用時拋錯
            let api = getApiOrThrow(vo, 'getNowData')

            //rs
            let rs = []
            api.forEachNode((node) => {
                rs.push(cloneDeep(node.data))
            })

            //pickRowsByKeys
            let data = pickRowsByKeys(rs, vo.keys)

            return data
        },

        fitColumns: function(bDebounce = true) {
            // console.log('methods fitColumns', bDebounce)

            let vo = this

            //fit
            async function fit(w) {
                // console.log('call fit', w)
                try {

                    //width
                    vo.width = w

                    // //delay
                    // await delay(30)

                    //api, 去抖動或resize之後才執行, 表格可能已銷毀(例如於高頻初始化與解構時切換分頁), 不可用時略過
                    let api = vo.getApi()
                    if (!isGridAvailable(api)) {
                        return
                    }

                    //sizeColumnsToFit
                    api.sizeColumnsToFit()

                }
                catch (err) {
                    logErr(vo, '[w-aggrid-vue] fitColumns:', err)
                }
            }

            //core
            async function core() {
                // console.log('call core')

                //ag-grid 24.1.0已能正常fit至100%, 不會因微小差距而出現水平捲軸, 故關閉先縮小再還原機制, 但縮放第3次時有些欄位header會爆版, 故還是得使用先縮小再還原機制

                // //先微縮小fit
                // await fit(99.5)

                // //delay
                // await delay(30) //不能過短, 否則先縮小再還原機制會失效, header會爆版

                //還原fit, ag-grid 27.3.0已能正常fit至100%
                await fit(100)

            }

            //core
            if (bDebounce) {
                vo.dbc(() => {
                    core()
                })
            }
            else {
                core()
            }

        },

        /**
         * 下載表格顯示中之數據為Excel檔案，欄位為顯示中之欄位且依畫面欄序(含拖曳後之順序，固定於左右之欄依其畫面位置)，數據為經表頭過濾、filterall與排序後之列，不含置頂置底列；須表格存在，元件或ag-grid銷毀後呼叫會拋錯
         *
         * 選項、處理順序、回傳值與拋錯皆同downloadData，訊息前綴改為'[w-aggrid-vue] downloadDisplayData: '，另於表格不存在(元件或ag-grid已銷毀)時拋'grid is not available'；opt.funGetKeysHook加入隱藏欄時亦輸出其值
         *
         * @param {Object} [opt={}] 輸入設定物件，各選項同downloadData，預設{}
         * @returns {Array} 回傳下載內容之二維陣列，同downloadData
         * @throws {Error} 同downloadData，另於表格不存在時拋錯
         */
        downloadDisplayData: function(opt = {}) {
            //console.log('methods downloadDisplayData', opt)

            let vo = this

            //api, 表格不可用(元件或ag-grid已銷毀)時拋錯
            let api = getApiOrThrow(vo, 'downloadDisplayData')

            //keys, 顯示中之欄位且依畫面欄序
            let keys = vo.getDisplayDataKeys()

            //rows, 經表頭過濾、filterall與排序後之列, 於執行任何掛鉤前取定
            let rows = []
            api.forEachNodeAfterFilterAndSort((node) => {
                rows.push(node.data)
            })

            return downloadCore(vo, 'downloadDisplayData', keys, rows, opt)
        },

        /**
         * 下載表格全部數據為Excel檔案，欄位依opt.keys之順序且含隱藏欄，數據為opt.rows全部列(不受表頭過濾、filterall與排序影響)，不含置頂置底列；不需表格就緒即可呼叫，惟opt變更後須待$nextTick再呼叫，否則取得變更前之數據
         *
         * 處理順序：欄位keys → opt.funGetKeysHook → 依keys由各列取值並依opt.kpCellFormat格式化 → opt.funGetLtdtHook → 轉為二維陣列並加上表頭列 → opt.funGetMatHook → 觸發下載；各掛鉤皆須同步回傳，不支援Promise
         *
         * @param {Object} [opt={}] 輸入設定物件，未給予或非物件時為{}(後者於console提示)，各鍵未給予或非指定之值或型態時皆使用預設(掛鉤非函數時視為未給予)，預設{}
         * @param {Function} [opt.funGetKeysHook=null] 輸入欄位處理函數，輸入為欄位keys陣列之副本，可增刪或調整順序後回傳(可加入隱藏欄，數據列無該key時其值為空字串)，須回傳由非空字串或有限數值組成之陣列，回傳空陣列代表無可下載欄位而拋錯，預設null
         * @param {Function} [opt.funGetLtdtHook=null] 輸入數據處理函數，輸入為依keys提取之各列物件陣列(值已依useFormat格式化且為副本，無數據列時為空陣列)，須回傳物件陣列且各列皆為非空物件，回傳空陣列時僅輸出表頭列，本函數新增或修改之值不再格式化，預設null
         * @param {Function} [opt.funGetMatHook=null] 輸入二維陣列處理函數，輸入之首列為表頭，須回傳二維陣列且至少一列非空，回傳之儲存格值原樣交給寫檔器(字串、數值、布林、Date、null可寫出，物件、陣列、NaN等多為空白格，帶value、formula、style等鍵之物件被寫檔器當成儲存格設定而格式不符時寫檔失敗並僅記錄於console)，預設null
         * @param {Boolean} [opt.useHead=false] 輸入表頭是否使用opt.kpHead之名稱布林值，false時使用key，opt.kpHead無對應之key仍使用key；下載檔欲上傳回表格時須另設opt.kpConvertKeysWhenUploadData為反向對照，且名稱須非空且不重複，預設false
         * @param {Boolean} [opt.useFormat=true] 輸入是否依opt.kpCellFormat格式化各欄值布林值，true時與畫面一致(格式化函數之row為該列完整數據、params為null)，false時下載原值；下載檔欲上傳回表格時宜給false，預設true
         * @param {Object} [opt.kpColumnFormat={}] 輸入各欄於Excel之儲存格格式物件，鍵為欄位key、值為格式代碼字串(例如'@'為文字、'0.00'為2位小數)，套用於整欄，含表頭與其後尚無資料之儲存格，未指定之欄為通用格式；下載之檔欲填寫後上傳時，文字欄給'@'可使輸入之'1-3'、'0780809014'、'1.10'維持原文字，不被Excel轉為日期或數值。格式只影響顯示與其後輸入之解讀，不改變寫出之值；依opt.funGetKeysHook處理後之欄序對應，opt.funGetMatHook增刪或調換欄時不隨之調整，其給予帶style鍵之儲存格者該格以其style為準；格式代碼原樣寫入，不檢查是否為Excel可接受者，預設{}
         * @param {String} [opt.fileName='data.xlsx'] 輸入檔名字串，非字串或空字串時為'data.xlsx'，未以'.xlsx'結尾(不分大小寫)時自動補上，例如'v1.2'存為'v1.2.xlsx'，預設'data.xlsx'
         * @param {String} [opt.sheetName='data'] 輸入分頁名稱字串，須為字串且符合Excel規則(至多31字且以UTF-16碼元計，表情符號與擴充B區漢字各計2字；不含[ ] : * ? / \、首尾非單引號、非History)，不符或非字串時為'data'並於console提示，預設'data'
         * @param {Boolean} [opt.debug=false] 輸入是否提示無效之選項布林值，恰為true時，上列各鍵(opt.sheetName除外)有給予但無效者以`[w-aggrid-vue downloadData] invalid opt.<鍵>: must be ..., using default ...`提示，同一鍵同一原因於頁面載入期間只提示一次，預設false
         * @param {Function} [opt.funLog=null] 輸入接收opt.debug之提示之函數，格式為(msg, { fn, reason, key })=>{}，未給予時交給表格之opt.funLog，皆未給予時以console.warn輸出，預設null
         * @returns {Array} 回傳下載內容之二維陣列(opt.funGetMatHook處理後)，未經opt.funGetMatHook改寫之儲存格中null與undefined為空字串、數值與字串原樣、布林值為'true'或'false'、NaN與±Infinity為同名字串('NaN'、'Infinity'、'-Infinity')、Date為不帶引號之ISO 8601字串(UTC，例'1970-01-01T00:00:00.000Z')、物件與陣列為JSON字串
         * @throws {Error} 下列情形同步拋錯且不產生檔案，訊息前綴為'[w-aggrid-vue] downloadData: '：掛鉤回傳Promise('<掛鉤名> must return synchronously, Promise is not supported')、opt.funGetKeysHook未回傳陣列或含非空字串、非有限數值之key、無可下載欄位('no downloadable keys')、opt.funGetLtdtHook未回傳陣列或含非物件之列、opt.funGetMatHook未回傳二維陣列或全為空列、最終二維陣列超過Excel單一分頁之上限('too many rows, ...'為含表頭列超過1048576列，'too many columns, ..., invalid row[i]'為任一列超過16384欄)；掛鉤與opt.kpCellFormat之函數自身拋錯時原樣拋出；觸發下載後之寫檔失敗僅以'[w-aggrid-vue] downloadData: can not write excel file'記錄於console，無法回報
         */
        downloadData: function(opt = {}) {
            //console.log('methods downloadData', opt)

            let vo = this

            //keys為opt.keys之順序且含隱藏欄, rows為全部列
            return downloadCore(vo, 'downloadData', vo.keys, vo.rows, opt)
        },

        /**
         * 開啟上傳視窗讀取Excel檔案，並以其數據取代或附加於表格數據
         *
         * 須於使用者操作(例如點擊)之事件處理函數內呼叫，否則瀏覽器不開啟選檔視窗，回傳之Promise亦不會結束。讀檔規則：讀取.xlsx之指定分頁，首列為表頭，表頭須與opt.keys完全相同(含大小寫與空白)或經表格之opt.kpConvertKeysWhenUploadData轉換，空表頭之欄略過，檔案內重複之表頭取第一欄，其後各欄依序改名為'<表頭>_1'、'<表頭>_2'等(與其他表頭同名者再往後編號)，轉換後同名時依欄序後者覆蓋；整列皆無值之列略過，含空字串儲存格之列或只有無表頭欄有值之列讀為空白列；值一律讀為字串，日期儲存格讀為'YYYY-MM-DDTHH:mm:ss.SSS'(即Excel儲存格之年月日時分秒，不含時區，與執行環境時區無關)，日期型之表頭亦同。寫入時只保留opt.keys之欄，缺欄之值為空字串；個別空白列照常寫入，全部列皆空白時拒絕；附加模式會重建既有之列物件。多次呼叫時各次獨立完成，依完成先後寫入，後完成者覆蓋，故宜於前一次結束後才再呼叫。上傳屬程式化之整表資料取代或附加，不受opt.kpCellEditable約束(kpCellEditable只約束使用者之互動編輯，如雙擊、F2、鍵入與貼上)，不可編輯之欄與列同樣會被寫入
         *
         * @param {Object} [opt={}] 輸入設定物件，未給予或非物件時為{}(後者於console提示)，各鍵未給予或非指定之值或型態時皆使用預設，預設{}
         * @param {Function} [opt.beforeUpload=null] 輸入寫入表格前之數據處理函數，輸入為讀取Excel所得(已依表格之opt.kpConvertKeysWhenUploadData轉換鍵值)之各列物件陣列，無數據列時為空陣列；須回傳處理後之數據陣列，或resolve為該陣列之Promise(含thenable)，各列須為物件(可為空物件)；欲中止上傳時拋錯或回傳rejected Promise，其錯誤原樣reject且保持參照；非函數時視為未給予，預設null
         * @param {Number|String} [opt.parseSheetInd=0] 輸入讀取Excel檔案之第幾個分頁之非負整數，可為整數字串，依活頁簿分頁順序且含隱藏分頁，未給予或無效時為0，預設0
         * @param {String} [opt.uploadMode='replace'] 輸入上傳模式字串，可選'replace'(取代表格數據)、'append'(附加於表格數據之後)，未給予或無效時為'replace'，預設'replace'
         * @param {Boolean} [opt.debug=false] 輸入是否提示無效之選項布林值，恰為true時，上列各鍵有給予但無效者以`[w-aggrid-vue uploadData] invalid opt.<鍵>: must be ..., using default ...`提示，同一鍵同一原因於頁面載入期間只提示一次，預設false
         * @param {Function} [opt.funLog=null] 輸入接收opt.debug之提示之函數，格式為(msg, { fn, reason, key })=>{}，未給予時交給表格之opt.funLog，皆未給予時以console.warn輸出，預設null
         * @returns {Promise} 回傳Promise，resolve回傳上傳後之表格數據陣列，與opt.rows為同一陣列，resolve時表格已更新，隨即呼叫pasteText、downloadDisplayData、uploadData等皆以新數據為準，opt.rowsChange於其後觸發；reject時本方法不寫入表格數據(beforeUpload自身對外之改動不回復)，亦不觸發opt.rowsChange。reject之值：本方法產生者為錯誤物件{ msg, err }，msg為下列代碼，err為說明(除'no file'、'can not read excel'與'can not read file'外皆以'[w-aggrid-vue] uploadData: '為前綴)：使用者於選檔視窗取消時msg為'no file'、err為'file selection was canceled'，此時未呼叫beforeUpload，呼叫端可依msg判斷為取消而不提示；選檔或讀取檔案失敗(例如檔案過大)時msg為'can not read file'、err為wsemi之錯誤物件；無法讀取Excel時msg為'can not read excel'；指定之分頁不存在時msg為'can not get data from sheet'；beforeUpload回傳值不合約定時msg為'invalid beforeUpload return'；無可寫入之列或全部列於opt.keys之值皆為空時msg為'no data'，呼叫端可視為無作為；無任一列有opt.keys之值時(例如首列非表頭、表頭與opt.keys不符、讀到隱藏分頁)msg為'no matching keys'。beforeUpload自身拋錯或reject時，其錯誤原樣reject且保持參照
         */
        uploadData: async function(opt = {}) {
            //console.log('methods uploadData', opt)

            let vo = this

            //newErr, 本方法產生之錯誤物件, err加前綴供辨識來源(呼叫端如w-table-vue可能只記錄錯誤內容), msg維持簡短代碼供呼叫端比對
            let newErr = (msg, err) => {
                return {
                    msg,
                    err: `[w-aggrid-vue] uploadData: ${err}`,
                }
            }

            //以下開啟選檔視窗前之處理皆須同步執行, 不可有await, 否則瀏覽器之使用者啟動逾時而不開窗

            //opt
            if (!isobj(opt)) {
                if (isGiven(opt)) {
                    logUseDefault(vo, 'uploadData', 'opt', opt, '{}')
                }
                opt = {}
            }

            //params
            let { beforeUpload, parseSheetInd, uploadMode } = opt

            //rd
            let rd = genOptReader(vo, 'uploadData', opt, { beforeUpload, parseSheetInd, uploadMode })

            //beforeUpload, 須為函數, 否則視為未給予(不處理數據)
            beforeUpload = rd('beforeUpload', null, isfun, 'a function', 'null')

            //uploadMode, 'replace'(取代)或'append'(附加), 否則為'replace'
            uploadMode = rd.enum('uploadMode', 'replace', ['replace', 'append'])

            //parseSheetInd, 非負整數(含整數字串, 例如select所綁定之'1'), 否則為0; useLimitSafe使Infinity亦視為無效
            parseSheetInd = cint(rd('parseSheetInd', 0, (v) => isp0int(v, { useLimitSafe: true }), 'a non-negative integer', '0'))
            // console.log('parseSheetInd', parseSheetInd)

            //domShowInputAndGetFilesU8Arrs, 檔案過大或讀取失敗時wsemi以其錯誤物件reject, 包成{ msg, err }
            let d = null
            try {
                d = await domShowInputAndGetFilesU8Arrs()
            }
            catch (err) {
                return Promise.reject({
                    msg: 'can not read file',
                    err,
                })
            }
            // console.log('d', d)

            //check, 使用者取消選檔時wsemi以空陣列resolve(不視為錯誤), 若直接取d[0].u8a會拋TypeError, 故於此攔截並以msg='no file'標示, 呼叫端可依msg判斷為取消而不提示; 此時尚未呼叫beforeUpload亦未變動表格數據
            if (!isearr(d)) {
                return Promise.reject({
                    msg: 'no file',
                    err: 'file selection was canceled',
                })
            }

            //取第一個檔案
            let file = d[0]

            //getDataFromExcelFileU8Arr
            let r = await getDataFromExcelFileU8Arr(file.u8a, { fmt: 'ltdt' })

            //check
            if (!isarr(r)) {
                return Promise.reject({
                    msg: 'can not read excel',
                    err: r.error,
                })
            }

            //check, 指定之分頁不存在(parseSheetInd之型別已於開窗前檢查)
            if (parseSheetInd >= size(r)) {
                return Promise.reject(newErr('can not get data from sheet', `sheet[${parseSheetInd}] does not exist, the workbook has ${size(r)} sheet(s)`))
            }

            //rows, 取第parseSheetInd個分頁之數據
            let rows = get(r, `${parseSheetInd}.data`)
            if (!isarr(rows)) {
                return Promise.reject(newErr('can not get data from sheet', `sheet[${parseSheetInd}] has no data`))
            }

            //kpConvertKeysWhenUploadData
            if (iseobj(vo.kpConvertKeysWhenUploadData)) {
                rows = map(rows, (row) => {
                    let t = {}
                    each(Object.keys(row), (k) => {
                        let rk = getOwn(vo.kpConvertKeysWhenUploadData, k)
                        setRowValue(t, isGiven(rk) ? rk : k, row[k]) //值為null、undefined者同未給, 不轉換
                    })
                    return t
                })
            }

            //beforeUpload, 以await取值使同步陣列、Promise與thenable皆可; 自身拋錯或reject原樣傳出並保持參照(w-table-vue以參照比對其無有效數據之錯誤物件)
            if (isfun(beforeUpload)) {
                let rs = await beforeUpload(rows)
                if (isundefined(rs)) {
                    return Promise.reject(newErr('invalid beforeUpload return', 'beforeUpload returned undefined, it must return an array of rows (missing return?)'))
                }
                if (!isarr(rs)) {
                    return Promise.reject(newErr('invalid beforeUpload return', 'beforeUpload must return an array, or a Promise resolving an array'))
                }
                let ind = findIndex(rs, (row) => {
                    return !isobj(row) //可為空物件, 讀檔器對只有無表頭欄有值之列亦產生空物件
                })
                if (ind >= 0) {
                    return Promise.reject(newErr('invalid beforeUpload return', `beforeUpload must return an array of objects, invalid row[${ind}]`))
                }
                rows = rs
            }

            //以下檢查須在beforeUpload之後(w-table-vue之包裝於無有效數據時先行reject其錯誤物件), 亦須在投影(pickRowsByKeys)之前(投影後各列皆有keys之鍵, 無從判斷原列有無值)

            //keys
            let keys = vo.keys

            //check, 無可寫入之列
            if (size(rows) === 0) {
                return Promise.reject(newErr('no data', 'there is no row to upload'))
            }

            //check, 無任一列有keys之值(取值同pickRowsByKeys), 例如首列非表頭、表頭與keys不符、未設kpConvertKeysWhenUploadData或讀到隱藏分頁
            let bMatch = some(rows, (row) => {
                return some(keys, (key) => {
                    return !isundefined(getRowValue(row, key))
                })
            })
            if (!bMatch) {
                return Promise.reject(newErr('no matching keys', 'no value of opt.keys is found in the uploaded rows, the first row of the sheet must be the header whose names equal opt.keys or are converted by opt.kpConvertKeysWhenUploadData, and parseSheetInd counts hidden sheets'))
            }

            //check, 全部列於keys之值皆為空(''、null、undefined), 與w-table-vue判定無有效數據之準則相同; 個別空白列照常寫入
            let bAllEmpty = every(rows, (row) => {
                return every(keys, (key) => {
                    let v = getRowValue(row, key)
                    return v === '' || isnull(v) || isundefined(v)
                })
            })
            if (bAllEmpty) {
                return Promise.reject(newErr('no data', 'all rows are empty in opt.keys'))
            }

            //pickRowsByKeys, 讀取欄位值拋錯者(beforeUpload所回傳之列)不以空字串寫入, 以原錯誤reject
            let errGet = null
            rows = pickRowsByKeys(rows, keys, {
                onError: (err) => {
                    errGet = { err }
                },
            })
            if (errGet) {
                return Promise.reject(errGet.err)
            }

            //uploadMode
            if (uploadMode === 'replace') {
                // rows=rows
            }
            else if (uploadMode === 'append') {

                //rowsTemp
                let rowsTemp = get(vo, 'opt.rows', [])
                rowsTemp = cloneDeep(rowsTemp)

                //push
                each(rows, (v) => {
                    rowsTemp.push(v)
                })

                //save
                rows = rowsTemp

                // //setTimeout, 變更數據後頁面會先渲染, delay後才能調捲軸, 否則太快執行會被頁面渲染蓋掉
                // setTimeout(() => {

                //     //getGridOptions
                //     let o = vo.getGridOptions()

                //     //ensureIndexVisible, scrollTo(index)
                //     o.api.ensureIndexVisible(size(rowsTemp) - 1, 'bottom') //捲到最下

                // }, 1)

            }

            //需使用set強制更新外部opt物件的rows並再同步更新至內部rows, 否則外面數據會沒更動
            set(vo, `opt.rows`, rows)

            //內部rows(vo.rows)與opt.rows同步為同一陣列, 並等表格套用後才完成, 使完成後立即呼叫之pasteText、downloadDisplayData、uploadData等皆以新列為準
            //opt非響應式者(例如父層以計算屬性或模板內之物件給予)set後不會觸發changeOpt, 只靠此處更新表格; 表格已不存在(選檔期間元件已銷毀)者只寫回opt.rows即完成
            vo.rows = rows
            setRowsAct(vo, rows, 'upload')
            await vo.$nextTick()

            // //rowsChange, rows是內部已更新數據, 直接用於回傳函數
            // vo.rowsChange(rows) //agRowDataUpdated也會觸發並再觸發rowsChange, 故此處不觸發

            return rows
        },

        triggerFilterChange: async function(from) {
            //console.log('methods triggerFilterChange', from)

            let vo = this

            //filterall, hasFilterall
            let filterall = vo.filterall
            let hasFilterall = vo.hasFilterall

            //flts, 為取得當下(觸發後之下一個更新週期)之過濾狀態
            let flts = null
            try {
                flts = await vo.getFilters()
            }
            catch (err) {
                //表格不可用(元件或ag-grid已銷毀)時不發事件; 其餘錯誤記錄後亦不發事件, 避免以錯誤之過濾狀態通知呼叫端
                if (isGridAvailable(vo.getApi())) {
                    logErr(vo, '[w-aggrid-vue] triggerFilterChange:', err)
                }
                return
            }

            //check, 取得過濾狀態後至此之間表格可能已銷毀
            if (!isGridAvailable(vo.getApi())) {
                return
            }

            //isFilter
            let isFilter = hasFilterall || size(flts) > 0

            //filterChange
            vo.filterChange({
                from,
                filterall,
                flts,
                isFilter,
                // ev,
            })

        },

    },
}
</script>

<style>
.CompCssWAggridVue .ag-theme-balham, .ag-header {
    font-family: inherit;
}
.CompCssWAggridVue .ag-theme-balham .ag-header {
    font-family: inherit;
}
.CompCssWAggridVue .ag-header-cell .ag-input-field-input, .ag-filter .ag-input-field-input {
    transition: all 0.5s;
    padding: 3px 8px;
    box-shadow: inherit !important;
    background-color: #fff;
    border: 1px solid #ccc;
    border-radius: 5px;
}
.CompCssWAggridVue .ag-input-field-input:focus {
    border: 1px solid #777;
}
/* kpHeadFocusHighlight為false之欄不顯示焦點框; ag-grid 31之焦點框規則為.ag-cell-focus:focus-within, 儲存格內子控制項(tabindex元素、input、button)取得焦點時儲存格只符合:focus-within不符合:focus, 故須兩者並列; 保留:focus以相容舊版ag-grid */
.CompCssWAggridVue .no-border.ag-cell:focus,
.CompCssWAggridVue .no-border.ag-cell:focus-within{
  border-color: transparent !important;
  outline: none;
}
/* 隱形捲軸(瀏覽器捲軸寬為0, 如浮動捲軸、無頭瀏覽器)時, ag-grid 31之橫向捲軸以position:absolute; bottom:0疊在資料區底部(ag-grid.css之.ag-body-horizontal-scroll.ag-scrollbar-invisible), 非Apple平台恆顯示並攔截點擊, 捲到最下時最後一列之下半(約16px)點不到; 改回占位排列, 由資料區讓出捲軸之高度(高度仍由ag-grid依是否有橫向捲動設定, 無橫向捲動時隱藏而不占位); bottom須加!important: ag-grid於隱形捲軸時以行內style把bottom設為置底列總高度(將絕對定位之捲軸抬到置底列之上), 改為相對定位後該值會使捲軸上移而蓋住置底列; 直向隱形捲軸不比照(占位排列會使資料區比橫向捲軸窄16px, 捲到最右時最後一欄右緣被裁切, 見規則帳本R27與6節#26) */
.CompCssWAggridVue .ag-body-horizontal-scroll.ag-scrollbar-invisible{
  position: relative;
  bottom: auto !important;
}
</style>
