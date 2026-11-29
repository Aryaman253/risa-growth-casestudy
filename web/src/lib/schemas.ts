import { z } from "zod";
export const TaskSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(4000).nullish(),
  campaign_id: z.string().max(20).nullish(),
  owner_id: z.string().max(20).nullish(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish().or(z.literal("")),
  status: z.enum(["todo", "in_progress", "blocked", "done"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  source: z.enum(["manual", "copilot", "visitor_bot", "seed", "decision_board", "bets"]).optional(),
  evidence: z.string().max(4000).nullish(),
});

export const CampaignSchema = z.object({
  campaign_name: z.string().min(2).max(80).optional(),
  channel: z.string().max(40).nullish(),
  target_audience: z.string().max(300).nullish(),
  objective: z.string().max(300).nullish(),
  owner_id: z.string().max(20).nullish(),
  planned_start_at: z.string().nullish(),
  planned_end_at: z.string().nullish(),
  status: z.enum(["active", "paused", "stopped", "planned"]).optional(),
  budget_inr: z.coerce.number().int().min(0).nullish(),
  notes: z.string().max(2000).nullish(),
  decision: z.enum(["scale", "keep", "fix", "stop", "insufficient-evidence", ""]).nullish(),
});

export const DailySchema = z.object({
  campaign_id: z.string(),
  activity_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  impressions: z.coerce.number().int().min(0).optional(),
  clicks: z.coerce.number().int().min(0).optional(),
  reported_reach: z.coerce.number().int().min(0).optional(),
  landing_page_sessions: z.coerce.number().int().min(0).optional(),
  registration_starts: z.coerce.number().int().min(0).optional(),
  marketing_spend_inr: z.coerce.number().int().optional(),
  platform: z.string().max(60).optional(),
});

