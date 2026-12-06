import { z } from 'zod';

export const NodeCategorySchema = z.enum(['driver', 'commodity', 'macro', 'sector', 'index']);
export const LagBucketSchema = z.enum(['immediate', 'weeks', 'months', 'quarters']);
export const ConfidenceLevelSchema = z.enum(['high', 'medium', 'low']);

export const CausalNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  category: NodeCategorySchema,
  subcategory: z.string().min(1),
  region: z.string().min(1),
  ticker: z.string().optional(),
  unit: z.string().optional(),
  baselineVolatility: z.number().min(0).optional(),
  tags: z.array(z.string()).default([]),
});

export const CausalEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  polarity: z.union([z.literal(1), z.literal(-1)]),
  strength: z.number().min(0).max(1),
  lag: LagBucketSchema,
  lagDays: z.union([z.literal(1), z.literal(21), z.literal(90), z.literal(180)]),
  confidence: ConfidenceLevelSchema,
  mechanism: z.string().min(1),
});

export const GraphExportSchema = z.object({
  version: z.number().optional(),
  nodes: z.array(CausalNodeSchema).min(1),
  edges: z.array(CausalEdgeSchema),
});

export const DetectedShockSchema = z.object({
  id: z.string().min(1),
  nodeId: z.string().min(1),
  magnitude: z.number().min(-1).max(1),
  source: z.enum(['market', 'news', 'agent', 'manual']),
  label: z.string().min(1),
  reason: z.string().min(1),
  url: z.string().optional(),
  enabled: z.boolean().default(true),
});

export const AgentBriefingSchema = z.object({
  generatedAt: z.string().min(1),
  summary: z.string().min(1),
  shocks: z.array(DetectedShockSchema),
});

export type GraphExportPayload = z.infer<typeof GraphExportSchema>;
export type AgentBriefingPayload = z.infer<typeof AgentBriefingSchema>;
