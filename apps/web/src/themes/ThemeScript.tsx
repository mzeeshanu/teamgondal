import { PREFS_KEY, STORAGE_KEY } from "./theme";

// Runs before the page paints, so the chosen theme, accent, motion and size show without a flash. Pages stay
// static: the server never needs to know the choice. Auto shows the game frame.
const code = `(function(){var h=document.documentElement,t="auto";try{var s=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});if(s==="game"||s==="tower"||s==="dock")t=s}catch(e){}h.dataset.theme=t;h.dataset.frame=t==="auto"?"game":t;try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"{}");if(/^#[0-9a-f]{6}$/i.test(p.accent)&&p.accent!=="#ffd100")h.style.setProperty("--color-racing",p.accent);if(p.motion==="calm"||p.motion==="off")h.dataset.motion=p.motion;if(p.size==="compact"||p.size==="standard"||p.size==="large")h.dataset.size=p.size}catch(e){}})()`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
