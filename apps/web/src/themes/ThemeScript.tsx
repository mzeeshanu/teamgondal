import { STORAGE_KEY } from "./theme";

// Runs before the page paints, so the chosen theme shows without a flash. Pages stay static: the
// server never needs to know the choice.
const code = `try{var t=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});document.documentElement.dataset.theme=t==="tower"||t==="dock"?t:"auto"}catch(e){document.documentElement.dataset.theme="auto"}`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
