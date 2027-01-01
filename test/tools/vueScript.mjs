//於 node 執行 WAggridVue.vue 之 <script>, 供單元測試取得其模組層函數(未匯出)與元件選項物件(methods、computed 等), 不起瀏覽器、不需打包
//匯入照原始碼之 import 列載入, 不另列清單以免與原始碼不同步; node 無法載入者以空物件、空函數代之(ag-grid-vue、domTooltip), 樣式檔略過
import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'


let fp = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'components', 'WAggridVue.vue')


//loadVueScript, 執行元件碼, 回傳 { component, <names 各函數> }; names 為模組層函數名陣列, stubs 為以替身取代之匯入(鍵為匯入名)
export async function loadVueScript(names = [], stubs = {}) {
    let vue = fs.readFileSync(fp, 'utf8').replace(/\r\n/g, '\n')
    let script = vue.slice(vue.indexOf('<script>') + '<script>'.length, vue.lastIndexOf('</script>'))

    //deps, 各匯入名之值
    let deps = {}
    for (let m of script.matchAll(/^import (?:(\* as )?(\w+) from )?'([^']+)'.*$/gm)) {
        let [, bAll, name, id] = m
        if (!name) {
            continue //樣式檔
        }
        if (Object.prototype.hasOwnProperty.call(stubs, name)) {
            deps[name] = stubs[name]
        }
        else if (bAll) {
            deps[name] = {} //ag-grid-vue
        }
        else if (name === 'domTooltip') {
            deps[name] = () => {} //其相依之 tippy.js 匯入樣式檔
        }
        else {
            let md = await import(id.startsWith('.') ? pathToFileURL(path.resolve(path.dirname(fp), id)).href : id)
            deps[name] = md.default
        }
    }

    //code
    let n = script.split('\nexport default {').length - 1
    if (n !== 1) {
        throw new Error(`元件碼之 export default 須恰為 1 處: ${n}`)
    }
    let code = script.replace(/^import .*$/gm, '').replace('\nexport default {', '\nlet component = {')
    let ks = Object.keys(deps)
    return new Function(...ks, `${code}\nreturn { ${['component', ...names].join(', ')} }`)(...ks.map((k) => deps[k])) // eslint-disable-line no-new-func
}
