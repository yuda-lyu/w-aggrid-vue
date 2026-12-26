//受測之 w-aggrid-vue.umd.js 取自何處
//- 預設為專案 dist/(發布流程以 toolg/gDistRollupComps.mjs 產生; 改 src 後未重建者, 其上驗不到本次修改)
//- 測試檔可於 before 呼叫 buildSrcDist 自現行 src 打包至 test/_tmp/<測試檔名>/, 並以 openPage 之選項 fpDist 載入, 不依賴 dist/ 已重建
//- 環境變數 E2E_DIST_DIR(現成 dist 夾, 含 w-aggrid-vue.umd.js; 相對路徑以工作目錄解析)有給時, 全部測試檔改用該夾且不打包: 供以修前版驗紅燈、以同一份新產物驗全部 e2e
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import rollupFiles from 'w-package-tools/src/rollupFiles.mjs'


let projRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
let FN = 'w-aggrid-vue.umd.js'


//BUILD_TIMEOUT, before 內打包之時限(單獨打包約 30 秒, 他套件同時測試時數倍)
export const BUILD_TIMEOUT = 600000


//distFromEnv, 環境變數 E2E_DIST_DIR 所指夾內之 umd 檔, 未給時為 null; 有給而檔案不存在時拋錯
export function distFromEnv() {
    let fd = process.env.E2E_DIST_DIR
    if (!fd) {
        return null
    }
    let fp = path.join(path.resolve(fd), FN)
    if (!fs.existsSync(fp)) {
        throw new Error(`E2E_DIST_DIR 找不到 ${fp}`)
    }
    return fp
}


//getDistFile, 未自行打包之測試檔所載入之 umd 檔
export function getDistFile() {
    return distFromEnv() || path.join(projRoot, 'dist', FN)
}


//buildSrcDist, 以與 toolg/gDistRollupComps.mjs 相同之設定自 src 打包至 fdTar(打包前清空), 回傳 umd 檔之絕對路徑; E2E_DIST_DIR 有給時不打包而回傳該檔
export async function buildSrcDist(fdTar) {
    let fpEnv = distFromEnv()
    if (fpEnv) {
        return fpEnv
    }
    fs.mkdirSync(fdTar, { recursive: true })
    await rollupFiles({
        fns: 'WAggridVue.vue',
        fdSrc: path.join(projRoot, 'src', 'components'),
        fdTar,
        format: 'umd',
        nameDistType: 'kebabCase',
        globals: {
            'vue': 'Vue',
        },
        external: [
            'vue',
        ],
        bLog: false,
    })
    let fp = path.join(fdTar, FN)
    if (!fs.existsSync(fp)) {
        throw new Error(`打包後找不到 ${fp}`)
    }
    return fp
}
