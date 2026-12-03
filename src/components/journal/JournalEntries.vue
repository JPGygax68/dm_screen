<script setup lang="ts">
import { nextTick, shallowRef, useTemplateRef } from "vue";
import type { Campaign } from "@/generated/models/data.schema";
import { useDataStore } from "@/stores/data-store.ts";
import JournalEntryForm from "./JournalEntryForm.vue";

const props = defineProps<{ campaign: Campaign }>();
const store = useDataStore();
const isAdding = shallowRef(false);
const isSaving = shallowRef(false);
const errorMessage = shallowRef("");
const entriesElement = useTemplateRef<HTMLElement>("entries");

async function openForm(): Promise<void> {
  isAdding.value = true;
  await nextTick();
  entriesElement.value?.scrollTo({ top: entriesElement.value.scrollHeight });
}

async function saveEntry(content: string): Promise<void> {
  if (isSaving.value || !content.trim()) return;
  isSaving.value = true;
  errorMessage.value = "";
  let draftId: string | undefined;
  try {
    draftId = store.beginDraft("JournalEntry", {
      content,
      createdAt: new Date().toISOString(),
    });
    const journal = props.campaign.journal ?? (props.campaign.journal = []);
    await store.commitDraft(draftId, "JournalEntry", {
      type: "Campaign",
      id: props.campaign.id,
      field: "journal",
      collection: journal,
    });
    isAdding.value = false;
  } catch (error) {
    if (draftId) store.cancelDraft(draftId);
    errorMessage.value = error instanceof Error ? error.message : "Unable to save the journal entry.";
  } finally {
    isSaving.value = false;
  }
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}
</script>

<template>
  <section class="mx-auto max-w-6xl px-6 py-8 lg:px-10">
    <div class="flex flex-wrap items-start justify-between gap-4 border-b border-ink/15 pb-4">
      <div>
        <h1 class="font-display text-3xl">Adventure journal</h1>
        <p class="mt-1 text-sm text-ink/60">{{ campaign.name }}</p>
      </div>
      <button
        v-if="!isAdding"
        type="button"
        class="bg-moss-dark px-4 py-3 text-sm font-bold text-paper transition hover:bg-moss"
        @click="openForm"
      >
        Add entry
      </button>
    </div>

    <p v-if="!campaign.journal?.length" class="py-6 text-sm text-ink/60">No journal entries yet.</p>
    <div ref="entries" :class="{ 'max-h-72 overflow-y-auto': isAdding }">
      <ol class="grid gap-2 py-4">
        <li v-for="entry in campaign.journal" :key="entry.id" class="border border-ink/15 bg-white/55">
          <details class="group px-4 py-3">
            <summary class="cursor-pointer">
              <time :datetime="entry.createdAt" class="block text-sm font-bold text-moss-dark">
                {{ formatDate(entry.createdAt) }}
              </time>
              <span v-if="entry.title" class="mt-1 block font-bold">{{ entry.title }}</span>
              <span class="mt-1 line-clamp-2 whitespace-pre-wrap break-words group-open:hidden">{{ entry.content }}</span>
            </summary>
            <p class="mt-3 whitespace-pre-wrap break-words">{{ entry.content }}</p>
          </details>
        </li>
      </ol>
    </div>

    <JournalEntryForm
      v-if="isAdding"
      :saving="isSaving"
      :error-message="errorMessage"
      @save="saveEntry"
      @cancel="isAdding = false; errorMessage = ''"
    />
  </section>
</template>
