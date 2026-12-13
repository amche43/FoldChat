import { createApp, h, shallowRef, onUnmounted } from "vue";
import { connect } from "./model.js";
createApp({
  setup() {
    const { session, rows } = connect();
    const items = shallowRef(rows());
    const stop = session.subscribe(() => (items.value = rows()));
    onUnmounted(() => {
      stop();
      session.dispose();
    });
    return () =>
      items.value.map((r) =>
        h(
          r.click ? "button" : "p",
          { key: r.key, onClick: r.click, class: r.user ? "user" : "" },
          r.text,
        ),
      );
  },
}).mount("main");
