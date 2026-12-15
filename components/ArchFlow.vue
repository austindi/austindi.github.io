<template>
  <ol class="arch-flow" aria-label="Architecture flow">
    <li v-for="(step, i) in steps" :key="i" class="arch-flow__step">
      <span class="arch-flow__index">{{ String(i + 1).padStart(2, "0") }}</span>
      <span class="arch-flow__label">{{ step }}</span>
    </li>
  </ol>
</template>

<script setup lang="ts">
// Usage: <ArchFlow>Source → Queue → Worker</ArchFlow>
// The slot text is split on arrows into numbered steps. Arrows inside parentheses stay within their step.
const slots = useSlots();

const steps = computed(() => {
  const text = (slots.default?.() ?? [])
    .map((node) => (typeof node.children === "string" ? node.children : ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of text) {
    if (char === "(") depth += 1;
    if (char === ")") depth = Math.max(0, depth - 1);
    if (char === "→" && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  parts.push(current.trim());
  return parts.filter(Boolean);
});
</script>

<style scoped>
.arch-flow {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
}

.arch-flow__step {
  position: relative;
  display: grid;
  gap: 8px;
  align-content: start;
  padding: 14px 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--panel);
}

.arch-flow__step:last-child {
  border-color: color-mix(in srgb, var(--accent) 50%, var(--line));
  background: var(--accent-soft);
}

.arch-flow__index {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--accent);
}

.arch-flow__step:not(:last-child) .arch-flow__index::after {
  content: "→";
  color: var(--muted);
}

.arch-flow__label {
  font-size: 0.92rem;
  font-weight: 500;
  line-height: 1.4;
}
</style>
