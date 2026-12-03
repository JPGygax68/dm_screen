import assert from "node:assert/strict";
import { createPinia, setActivePinia } from "pinia";
import dataSchema from "../src/generated/models/data.schema.json" with { type: "json" };
import { configureDataStore, useDataStore } from "../src/stores/data-store.ts";
import { MemoryStorageAdapter } from "../src/domain/persistence/memory-storage-adapter.ts";
import { EntityValidationError } from "../src/domain/validation/entity-validator.ts";

setActivePinia(createPinia());
const adapter = new MemoryStorageAdapter();
configureDataStore(dataSchema, adapter);

const store = useDataStore();
await store.load();
assert.deepEqual(store.roots.campaigns, []);

// Draft lifecycle: BeginDraft/UpdateDraft/CommitDraft for a root-level entity.
const campaignDraftId = store.beginDraft("Campaign", { name: "The Sunken Keep" });
assert.ok(store.drafts[campaignDraftId]);
store.updateDraft(campaignDraftId, { description: "A flooded ruin" });
const campaign = await store.commitDraft(campaignDraftId, "Campaign");
assert.equal(store.drafts[campaignDraftId], undefined);
assert.equal(store.roots.campaigns.length, 1);
assert.equal((store.roots.campaigns[0] as { description: string }).description, "A flooded ruin");

// CancelDraft discards without persisting.
const cancelledDraftId = store.beginDraft("PlayerCharacter", { name: "Discarded" });
store.cancelDraft(cancelledDraftId);
assert.equal(store.drafts[cancelledDraftId], undefined);

// Committing a child links it into the parent's reactive collection and into storage.
// (Note: Since species, gender, and classes are not marked as required in the schema,
// incomplete PCs are valid - this test just verifies the commit lifecycle works)
const incompletePcDraftId = store.beginDraft("PlayerCharacter", { name: "Incomplete" });
const incompletePc = await store.commitDraft(incompletePcDraftId, "PlayerCharacter", {
  type: "Campaign",
  id: (campaign as { id: string }).id,
  field: "party",
  collection: (campaign as { party: unknown[] }).party
});
assert.equal((campaign as { party: unknown[] }).party.length, 1);
assert.equal(((campaign as { party: unknown[] }).party[0] as { id: string }).id, (incompletePc as { id: string }).id);

const pcDraftId = store.beginDraft("PlayerCharacter", { name: "Elandra", maxHitPoints: 30 });
store.updateDraft(pcDraftId, { species: "elf", gender: "female", classes: ["fighter"] });
const pc = await store.commitDraft(pcDraftId, "PlayerCharacter", {
  type: "Campaign",
  id: (campaign as { id: string }).id,
  field: "party",
  collection: (campaign as { party: unknown[] }).party
});
assert.equal((campaign as { party: unknown[] }).party.length, 2);
assert.equal(((campaign as { party: unknown[] }).party[1] as { id: string }).id, (pc as { id: string }).id);
assert.deepEqual((pc as { abilityScores: Record<string, number> }).abilityScores, {
  str: 10,
  dex: 10,
  con: 10,
  int: 10,
  wis: 10,
  cha: 10
});
assert.deepEqual((pc as { abilityBonuses: Record<string, number> }).abilityBonuses, {
  str: 0,
  dex: 0,
  con: 0,
  int: 0,
  wis: 0,
  cha: 0
});

// Journal entries need no title and retain their text, timestamp and append order.
const journal = (campaign as { journal: unknown[] }).journal;
const createdAt = "2026-12-03T21:14:00.000Z";
const firstEntryId = store.beginDraft("JournalEntry", { content: "First line\nSecond line", createdAt });
await store.commitDraft(firstEntryId, "JournalEntry", {
  type: "Campaign", id: (campaign as { id: string }).id, field: "journal", collection: journal
});
const secondEntryId = store.beginDraft("JournalEntry", { content: "Another entry", createdAt });
await store.commitDraft(secondEntryId, "JournalEntry", {
  type: "Campaign", id: (campaign as { id: string }).id, field: "journal", collection: journal
});
const invalidEntryId = store.beginDraft("JournalEntry", { content: 42, createdAt: "not a date" });
await assert.rejects(
  store.commitDraft(invalidEntryId, "JournalEntry", {
    type: "Campaign", id: (campaign as { id: string }).id, field: "journal", collection: journal
  }),
  EntityValidationError
);
store.cancelDraft(invalidEntryId);
assert.equal(journal.length, 2);

// A fresh store instance backed by the same adapter reconstructs the identical nested graph.
setActivePinia(createPinia());
configureDataStore(dataSchema, adapter);
const reloadedStore = useDataStore();
await reloadedStore.load();
assert.equal(reloadedStore.roots.campaigns.length, 1);
const reloadedCampaign = reloadedStore.roots.campaigns[0] as {
  party: { name: string }[];
  journal: { id: string; title?: string; content: string; createdAt: string }[];
};
assert.equal(reloadedCampaign.party.length, 2);
assert.equal(reloadedCampaign.party[1].name, "Elandra");
assert.deepEqual(reloadedCampaign.journal, [
  { id: firstEntryId, content: "First line\nSecond line", createdAt },
  { id: secondEntryId, content: "Another entry", createdAt },
]);

const reloadedPc = reloadedCampaign.party[1] as { id: string; name: string; species: string };
await reloadedStore.updateEntity("PlayerCharacter", { ...reloadedPc, name: "Elandra Brightwood" });
assert.equal((await adapter.get(`PlayerCharacter:${reloadedPc.id}`))?.data.name, "Elandra Brightwood");
await assert.rejects(
  reloadedStore.updateEntity("PlayerCharacter", { ...reloadedPc, species: "" }),
  EntityValidationError
);
assert.equal((await adapter.get(`PlayerCharacter:${reloadedPc.id}`))?.data.name, "Elandra Brightwood");

// removeChild unlinks from the in-memory graph and from storage.
const reloadedPcId = (reloadedCampaign as unknown as { party: { id: string }[] }).party[0].id;
await reloadedStore.removeChild("PlayerCharacter", reloadedPcId, {
  type: "Campaign",
  id: (reloadedStore.roots.campaigns[0] as { id: string }).id,
  field: "party",
  collection: reloadedCampaign.party
});
assert.equal(reloadedCampaign.party.length, 1);
assert.equal(reloadedCampaign.party[0].name, "Elandra");

console.log("Data store draft lifecycle tests passed.");
