//通用宿主頁 test/pages/mount.html 之共用操作
//宿主頁依各案例於頁面載入前注入之設定掛載表格(設定格式見該頁說明); 儲存格與表頭一律依畫面欄序取得, 不依欄 id(欄位 key 重複或與物件內建成員同名時, ag-grid 之欄 id 不等於 key)
import assert from 'assert/strict'
import { openPage, pageUrl } from './e2e-setup.mjs'
import { waitUntilExist, pollUntil } from './e2eLib.mjs'


//openMount, 以設定函數 cfg(於頁面內執行, 回傳各表格設定之陣列)開啟宿主頁; opt 同 openPage, 另有 before 為先於設定注入之腳本
export function openMount(cfg, opt = {}) {
    let { before = null, ...rest } = opt
    let initScript = `${before ? `;(${before.toString()})();` : ''}window.__cfg = ${cfg.toString()}`
    return openPage(pageUrl('mount.html'), { viewport: { width: 1400, height: 900 }, ...rest, initScript })
}


//gridCells, 某表格中間欄容器內各列(依畫面列序)各格(依畫面欄序)之顯示文字
export function gridCells(page, id) {
    return page.evaluate((id) => {
        let num = (e, k) => Number(e.getAttribute(k))
        return Array.from(document.querySelectorAll(`#${id} .ag-center-cols-container .ag-row`))
            .sort((a, b) => num(a, 'row-index') - num(b, 'row-index'))
            .map((r) => Array.from(r.querySelectorAll('.ag-cell'))
                .sort((a, b) => num(a, 'aria-colindex') - num(b, 'aria-colindex'))
                .map((c) => c.innerText))
    }, id)
}


//waitCells, 等某表格各格之顯示文字為預期, 逾時以 deepEqual 呈現差異
export async function waitCells(page, id, expected, timeout = 10000) {
    let now = null
    await pollUntil(`${id} 之儲存格文字`, async () => {
        now = await gridCells(page, id)
        return JSON.stringify(now) === JSON.stringify(expected)
    }, { timeout, interval: 50 }).catch(() => null)
    assert.deepEqual(now, expected, `${id} 之儲存格文字`)
}


//gridHeads, 某表格各欄(依畫面欄序)之表頭文字
export function gridHeads(page, id) {
    return page.evaluate((id) => {
        return Array.from(document.querySelectorAll(`#${id} .ag-header-row-column .ag-header-cell`))
            .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
            .map((c) => c.innerText.trim())
    }, id)
}


//waitHeads, 等某表格各欄之表頭文字為預期
export async function waitHeads(page, id, expected, timeout = 10000) {
    let now = null
    await pollUntil(`${id} 之表頭文字`, async () => {
        now = await gridHeads(page, id)
        return JSON.stringify(now) === JSON.stringify(expected)
    }, { timeout, interval: 50 }).catch(() => null)
    assert.deepEqual(now, expected, `${id} 之表頭文字`)
}


//cellAt, 某表格第 ri 列(畫面列序)第 ci 欄(aria-colindex 由 1 起算, 此處由 0)之儲存格
export function cellAt(page, id, ri, ci) {
    return page.locator(`#${id} .ag-center-cols-container .ag-row[row-index="${ri}"] .ag-cell[aria-colindex="${ci + 1}"]`)
}


//waitEditor, 等某表格之儲存格編輯器開啟(open 為 true)或關閉
export function waitEditor(page, id, open = true) {
    return waitUntilExist(page, `${id} 編輯器${open ? '開啟' : '關閉'}`, ({ id, open }) => !!document.querySelector(`#${id} .ag-cell-inline-editing input`) === open, { timeout: 10000, arg: { id, open } })
}


//editCell, 真滑鼠雙擊儲存格、真鍵盤輸入文字並按 Enter
export async function editCell(page, id, ri, ci, text) {
    await cellAt(page, id, ri, ci).dblclick()
    await waitEditor(page, id)
    await page.keyboard.press('Control+A')
    await page.keyboard.type(text)
    await page.keyboard.press('Enter')
    await waitEditor(page, id, false)
}


//clickCell, 真滑鼠單擊儲存格, 若開啟編輯器則按 Escape 離開(焦點留在該格)
export async function clickCell(page, id, ri, ci) {
    await cellAt(page, id, ri, ci).click()
    let focused = `#${id} .ag-center-cols-container .ag-row[row-index="${ri}"] .ag-cell[aria-colindex="${ci + 1}"]`
    await waitUntilExist(page, `${id} 第 ${ri} 列第 ${ci} 欄取得焦點`, (s) => document.querySelector(s).contains(document.activeElement), { timeout: 10000, arg: focused })
    let editing = await page.evaluate((id) => !!document.querySelector(`#${id} .ag-cell-inline-editing input`), id)
    if (editing) {
        await page.keyboard.press('Escape')
        await waitEditor(page, id, false)
        await waitUntilExist(page, `${id} 離開編輯器後焦點仍在該格`, (s) => document.querySelector(s).contains(document.activeElement), { timeout: 10000, arg: focused })
    }
}


//clipboard, 授權並寫入剪貼簿(headless 瀏覽器之剪貼簿與作業系統隔離)
export async function setClipboard(page, text) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.evaluate((t) => navigator.clipboard.writeText(t), text)
}


//frames, 等頁面經過 n 個繪製週期(供[不應發生]類斷言前, 讓已排定之更新執行完)
export function frames(page, n = 3) {
    return page.evaluate((n) => new Promise((resolve) => {
        let f = () => {
            if (n-- <= 0) {
                resolve()
                return
            }
            requestAnimationFrame(f)
        }
        f()
    }), n)
}
