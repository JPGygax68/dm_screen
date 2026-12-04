<script setup lang="ts">
import { nextTick, shallowRef, useTemplateRef } from "vue";
import type { Campaign, JournalEntry } from "@/generated/models/data.schema";
import { useDataStore } from "@/stores/data-store.ts";
import JournalEntryForm from "./JournalEntryForm.vue";

const props = defineProps<{ campaign: Campaign }>();
const store = useDataStore();
const isAdding = shallowRef(false);
const editingId = shallowRef<string | null>(null);
const isSaving = shallowRef(false);
const errorMessage = shallowRef("");
const entriesElement = useTemplateRef<HTMLElement>("entries");

async function openForm(): Promise<void> {
  isAdding.value = true;
  await nextTick();
  entriesElement.value?.scrollTo({ top: entriesElement.value.scrollHeight });
}

function startEditing(entryId: string): void {
  editingId.value = entryId;
  nextTick(() => {
    const form = document.querySelector(`[data-edit-form="${entryId}"]`);
    form?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

function cancelEditing(): void {
  editingId.value = null;
  errorMessage.value = "";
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

async function updateEntry(content: string, entryId: string): Promise<void> {
  if (isSaving.value || !content.trim()) return;
  isSaving.value = true;
  errorMessage.value = "";
  try {
    const entry = props.campaign.journal?.find((e) => e.id === entryId);
    if (!entry) throw new Error("Journal entry not found");
    entry.content = content;
    await store.updateEntity("JournalEntry", entry);
    editingId.value = null;
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "Unable to update the journal entry.";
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
        v-if="!isAdding && editingId === null"
        type="button"
        class="bg-moss-dark px-4 py-3 text-sm font-bold text-paper transition hover:bg-moss"
        @click="openForm"
      >
        Add entry
      </button>
    </div>

    <p v-if="!campaign.journal?.length" class="py-6 text-sm text-ink/60">No journal entries yet.</p>
    <div ref="entries" :class="{ 'max-h-72 overflow-y-auto': isAdding || editingId !== null }">
      <ol class="grid gap-2 py-4">
        <li v-for="entry in campaign.journal" :key="entry.id" class="w-full border border-ink/15 bg-white/55">
          <template v-if="editingId === entry.id">
            <JournalEntryForm
              :key="`edit-${entry.id}`"
              :data-edit-form="entry.id"
              mode="edit"
              :initial-content="entry.content"
              :saving="isSaving"
              :error-message="errorMessage"
              @save="updateEntry($event, entry.id)"
              @cancel="cancelEditing"
            />
          </template>
          <template v-else>
            <details class="group px-4 py-3">
              <summary class="cursor-pointer flex items-start justify-between gap-4">
                <div class="flex-1">
                  <time :datetime="entry.createdAt" class="block text-sm font-bold text-moss-dark">
                    {{ formatDate(entry.createdAt) }}
                  </time>
                  <span v-if="entry.title" class="mt-1 block font-bold">{{ entry.title }}</span>
                  <span class="mt-1 line-clamp-2 whitespace-pre-wrap break-words group-open:hidden">{{ entry.content }}</span>
                </div>
                <span class="shrink-0 text-moss-dark transition group-open:rotate-90">▶</span>
              </summary>
              <p class="mt-3 whitespace-pre-wrap break-words">{{ entry.content }}</p>
              <button
                type="button"
                class="mt-3 px-4 py-2 bg-moss-dark text-sm font-bold text-paper transition hover:bg-moss"
                @click.prevent="startEditing(entry.id)"
              >
                Edit
              </button>
            </details>
          </template>
        </li>
      </ol>
    </div>

    <JournalEntryForm
      v-if="isAdding"
      mode="create"
      :saving="isSaving"
      :error-message="errorMessage"
      @save="saveEntry"
      @cancel="isAdding = false; errorMessage = ''"
    />
  </section>
</template>
