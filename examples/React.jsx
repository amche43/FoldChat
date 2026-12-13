import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { connect } from "./model.js";
const { session, rows } = connect();
function Chat() {
  const [items, set] = useState(rows);
  useEffect(() => session.subscribe(() => set(rows())), []);
  return items.map((r) =>
    r.click ? (
      <button key={r.key} onClick={r.click}>
        {r.text}
      </button>
    ) : (
      <p key={r.key} className={r.user ? "user" : ""}>
        {r.text}
      </p>
    ),
  );
}
createRoot(document.querySelector("main")).render(<Chat />);
