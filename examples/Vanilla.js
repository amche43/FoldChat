import { connect } from "./model.js";
const { session, rows } = connect();
const root = document.querySelector("main");
function render() {
  root.replaceChildren(
    ...rows().map((r) => {
      const el = document.createElement(r.click ? "button" : "p");
      el.textContent = r.text;
      if (r.click) el.onclick = r.click;
      if (r.user) el.className = "user";
      return el;
    }),
  );
}
session.subscribe(render);
render();
