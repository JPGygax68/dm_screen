<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef, useTemplateRef } from "vue";
import { onBeforeRouteLeave, onBeforeRouteUpdate } from "vue-router";

const props = withDefaults(defineProps<{ saving: boolean; errorMessage: string; mode?: "create" | "edit"; initialContent?: string }>(), {
  mode: "create"
});
const emit = defineEmits<{ save: [content: string]; cancel: [] }>();
const content = shallowRef(props.initialContent ?? "");
const textarea = useTemplateRef<HTMLTextAreaElement>("content");

function confirmDiscard(): boolean {
  if (props.saving) return false;
  if (props.mode === "create" && !content.value) return true;
  if (props.mode === "edit" && content.value === props.initialContent) return true;
  return window.confirm("Discard the unsaved journal entry changes?");
}

function beforeUnload(event: BeforeUnloadEvent): void {
  if (!content.value && !props.saving) return;
  if (props.mode === "edit" && content.value === props.initialContent) return;
  event.preventDefault();
}

onBeforeRouteLeave(confirmDiscard);
onBeforeRouteUpdate((to, from) =>
  to.params.campaignId === from.params.campaignId || confirmDiscard(),
);
onMounted(() => {
  textarea.value?.focus();
  window.addEventListener("beforeunload", beforeUnload);
});
onUnmounted(() => window.removeEventListener("beforeunload", beforeUnload));
</script>

<template>
  <form class="border border-ink/15 bg-white/55 p-4" @submit.prevent="emit('save', content)">
    <label for="journal-content" class="block text-sm font-bold">{{ mode === "edit" ? "Edit entry" : "New entry" }}</label>
    <textarea
      id="journal-content"
      ref="content"
      v-model="content"
      :rows="mode === 'edit' ? 4 : 6"
      required
      :disabled="saving"
      :class="['mt-2 block w-full border border-ink/30 bg-white p-3 focus-visible:outline-2 focus-visible:outline-moss', mode === 'edit' && 'max-h-32 overflow-y-auto']"
    />
    <p v-if="errorMessage" class="mt-2 text-sm text-error" role="alert">{{ errorMessage }}</p>
    <div class="mt-3 flex flex-wrap gap-2 justify-between">
      <button type="button" :disabled="saving" class="px-4 py-2 text-sm text-moss-dark underline" @click="confirmDiscard() && emit('cancel')">
        Cancel
      </button>
      <button
        type="submit"
        :disabled="saving || !content.trim() || (mode === 'edit' && content === initialContent)"
        class="bg-moss-dark px-4 py-2 text-sm font-bold text-paper disabled:opacity-50"
      >
        {{ saving ? (mode === "edit" ? "Updating..." : "Saving...") : (mode === "edit" ? "Update entry" : "Save entry") }}
      </button>
    </div>
  </form>
</template>
