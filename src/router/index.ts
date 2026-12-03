import type { Component } from "vue";
import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
} from "vue-router";
import { resolveSchema } from "@/domain/schema/schema-resolver.ts";
import { buildSchemaRoutes, type WorkflowRoute } from "./schema-routes.ts";
import CampaignsLayout from "@/views/CampaignsLayout.vue";
import CampaignListView from "@/views/CampaignListView.vue";
import CampaignDetailView from "@/views/CampaignDetailView.vue";
import SchemaCollectionView from "@/views/SchemaCollectionView.vue";
import SchemaEntityView from "@/views/SchemaEntityView.vue";
import PartyCollectionView from "@/views/PartyCollectionView.vue";
import PlayerCharacterView from "@/views/PlayerCharacterView.vue";
import JournalView from "@/views/JournalView.vue";

export function createAppRouter(schemaDocument: object) {
  const schema = resolveSchema(
    schemaDocument as Parameters<typeof resolveSchema>[0],
  );
  const routeViews = {
    layout: CampaignsLayout,
    rootCollection: (field: string) =>
      field === "campaigns" ? CampaignListView : SchemaCollectionView,
    collection: (parentType: string, field: string): Component => {
      if (parentType === "Campaign" && field === "party") return PartyCollectionView;
      if (parentType === "Campaign" && field === "journal") return JournalView;
      return SchemaCollectionView;
    },
    entity: (entityType: string): Component => {
      if (entityType === "Campaign") return CampaignDetailView;
      if (entityType === "PlayerCharacter") return PlayerCharacterView;
      return SchemaEntityView;
    },
  };
  const workflows: WorkflowRoute[] = [
    {
      parentType: "Campaign",
      collection: "party",
      path: "new",
      name: "campaign-party-new",
      breadcrumb: "New character",
      component: PlayerCharacterView,
    },
  ];

  const routes: RouteRecordRaw[] = [
    { path: "/", redirect: { name: "campaigns-list" } },
    ...buildSchemaRoutes(schema, routeViews, workflows),
    { path: "/:pathMatch(.*)*", redirect: { name: "campaigns-list" } },
  ];

  return createRouter({
    history: createWebHistory(
      (import.meta as ImportMeta & { env: { BASE_URL: string } }).env.BASE_URL,
    ),
    routes,
  });
}
