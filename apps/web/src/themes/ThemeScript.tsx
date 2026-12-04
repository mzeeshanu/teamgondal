import { PREFS_KEY, STORAGE_KEY, WIDE } from "./theme";

// Runs before the page paints, so the chosen theme, accent and motion show without a flash. Pages stay
// static: the server never needs to know the choice. data-frame follows the window for Auto.
const code = `(function(){var h=document.documentElement,t="auto";try{var s=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});if(s==="game"||s==="tower"||s==="dock")t=s}catch(e){}h.dataset.theme=t;var m=window.matchMedia(${JSON.stringify(WIDE)});function f(){var c=h.dataset.theme;h.dataset.frame=c==="auto"||!c?(m.matches?"game":"dock"):c}f();m.addEventListener("change",f);try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"{}");if(/^#[0-9a-f]{6}$/i.test(p.accent)&&p.accent!=="#ffd100")h.style.setProperty("--color-racing",p.accent);if(p.motion==="calm"||p.motion==="off")h.dataset.motion=p.motion}catch(e){}})()`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
