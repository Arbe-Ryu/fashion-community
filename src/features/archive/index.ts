import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { demoRepo } from "@/features/demo/repo";
import { supabaseRepo } from "./supabase-repo";
import type { ArchiveRepo } from "./types";

export const getRepo = (): ArchiveRepo => (isSupabaseConfigured() ? supabaseRepo : demoRepo);
export * from "./types";
export { tagCounts, participantCount, displayTags } from "./filter";
