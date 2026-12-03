<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { RouterLink, useRoute } from "vue-router";
import JournalEntries from "@/components/journal/JournalEntries.vue";
import type { Campaign } from "@/generated/models/data.schema";
import { useDataStore } from "@/stores/data-store.ts";

const route = useRoute();
const { roots } = storeToRefs(useDataStore());
const campaign = computed(() => {
  const campaignId = route.params.campaignId;
  if (typeof campaignId !== "string") return undefined;
  return ((roots.value.campaigns ?? []) as Campaign[]).find((item) => item.id === campaignId);
});
</script>

<template>
  <JournalEntries v-if="campaign" :key="campaign.id" :campaign="campaign" />
  <section v-else class="mx-auto max-w-6xl px-6 py-8 lg:px-10">
    <p class="text-ink/70">Campaign not found.</p>
    <RouterLink :to="{ name: 'campaigns-list' }" class="mt-4 inline-block text-moss-dark underline">
      Back to campaigns
    </RouterLink>
  </section>
</template>
