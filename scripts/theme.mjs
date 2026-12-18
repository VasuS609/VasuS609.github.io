export const init = `(()=>{let mode="dark";try{mode=localStorage.getItem("theme")||mode}catch{}
const media=matchMedia("(prefers-color-scheme: light)")
window.applyTheme=value=>{mode=value;document.documentElement.dataset.theme=mode==="system"?(media.matches?"light":"dark"):mode}
applyTheme(mode);media.onchange=()=>applyTheme(mode)
addEventListener("DOMContentLoaded",()=>{const select=document.querySelector("#theme");if(select){select.value=mode;select.onchange=()=>{applyTheme(select.value);try{localStorage.setItem("theme",mode)}catch{}}}})
})()`;
