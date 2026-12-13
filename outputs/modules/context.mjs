// packages/context/index.ts
function assembleContext(input) {
  const { current, parent = [], packIds, policy, question } = input;
  const warnings = [];
  if (policy.mode === "custom" && (!Array.isArray(policy.ids) || policy.ids.some((id) => typeof id !== "string" || !id.trim())))
    throw Error("Custom context requires message IDs");
  const selected = new Set(policy.ids);
  const members = new Set(packIds);
  const used = /* @__PURE__ */ new Set();
  const history = [];
  function collect(rows, filter) {
    const eligible = rows.filter(
      (r) => (!filter || filter.has(r.id)) && (!r.status || r.status === "complete")
    );
    const latest = new Map(
      eligible.filter((r) => r.role === "assistant").map((r) => [r.turn, r.id])
    );
    for (const r of eligible) {
      if (used.has(r.id) || policy.mode !== "custom" && r.role === "assistant" && latest.get(r.turn) !== r.id)
        continue;
      history.push(r);
      used.add(r.id);
    }
  }
  switch (policy.mode) {
    case "none":
      break;
    case "custom":
      collect(parent, selected);
      collect(current, selected);
      if (used.size < selected.size) warnings.push("missing-selection");
      break;
    case "pack":
      if (!packIds || !input.parent) warnings.push("missing-pack");
      else collect(parent, members);
      collect(current);
      break;
    case "parent":
      if (!input.parent) warnings.push("missing-parent");
      collect(parent);
      collect(current);
      break;
    case "current":
      collect(current);
      break;
    default:
      throw new Error("Unknown context mode");
  }
  const messages = history.map(({ role, content }) => ({ role, content }));
  if (question?.trim())
    messages.push({ role: "user", content: question.trim() });
  return {
    messages,
    sourceIds: history.map((r) => r.id),
    warnings,
    characters: messages.reduce(
      (sum, r) => sum + Array.from(r.content).length,
      0
    )
  };
}
export {
  assembleContext
};
