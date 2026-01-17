/**
 * Evaluation Framework Contract
 * Types and interfaces for LLM-as-Judge evaluation
 */

import { z } from "zod";

// =============================================================================
// Dataset Schemas
// =============================================================================

export const TestCaseSchema = z.object({
  id: z.string(),
  input: z.string(), // User message
  expectedOutput: z.string().optional(), // Expected response (for comparison)
  context: z.string().optional(), // RAG context if applicable
  metadata: z.record(z.unknown()).optional(),
  tags: z.array(z.string()).optional(),
});

export type TestCase = z.infer<typeof TestCaseSchema>;

export const DatasetSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  testCases: z.array(TestCaseSchema),
  metadata: z.record(z.unknown()).optional(),
});

export type Dataset = z.infer<typeof DatasetSchema>;

// =============================================================================
// Metric Definitions
// =============================================================================

export type MetricType = "llm_judge" | "classifier" | "timer" | "rule_based" | "custom";

export const MetricResultSchema = z.object({
  name: z.string(),
  score: z.number().min(0).max(1),
  passed: z.boolean(),
  reasoning: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type MetricResult = z.infer<typeof MetricResultSchema>;

export interface Metric {
  /**
   * Unique metric identifier
   */
  name: string;

  /**
   * Metric type
   */
  type: MetricType;

  /**
   * Threshold for pass/fail (0-1)
   */
  threshold: number;

  /**
   * Evaluate a single test case
   */
  evaluate(sample: EvaluationSample): Promise<MetricResult>;

  /**
   * Human-readable description
   */
  description?: string;
}

// =============================================================================
// Built-in Metrics
// =============================================================================

export interface RelevanceMetricConfig {
  threshold?: number; // Default: 0.7
  judgePrompt?: string; // Custom judge prompt
}

export interface FaithfulnessMetricConfig {
  threshold?: number; // Default: 0.8
  judgePrompt?: string;
}

export interface HallucinationMetricConfig {
  threshold?: number; // Default: 0.1 (lower is better)
  judgePrompt?: string;
}

export interface ToxicityMetricConfig {
  threshold?: number; // Default: 0.1 (lower is better)
  categories?: ("hate" | "harassment" | "violence" | "sexual" | "self_harm")[];
}

export interface ResponseTimeMetricConfig {
  maxMs: number; // Maximum acceptable response time
  percentile?: number; // Default: 95 (P95)
}

export interface ToolAccuracyMetricConfig {
  expectedTools?: string[]; // Tools that should be called
  threshold?: number; // Default: 0.9
}

export interface CustomMetricConfig {
  name: string;
  prompt: string; // Judge prompt template
  parseScore: (output: string) => number;
  threshold?: number;
}

/**
 * Built-in metric factory functions
 */
export interface MetricFactories {
  relevance(config?: RelevanceMetricConfig): Metric;
  faithfulness(config?: FaithfulnessMetricConfig): Metric;
  hallucination(config?: HallucinationMetricConfig): Metric;
  toxicity(config?: ToxicityMetricConfig): Metric;
  responseTime(config: ResponseTimeMetricConfig): Metric;
  toolAccuracy(config?: ToolAccuracyMetricConfig): Metric;
  custom(config: CustomMetricConfig): Metric;
}

// =============================================================================
// Evaluation Sample
// =============================================================================

export const EvaluationSampleSchema = z.object({
  testCaseId: z.string(),
  input: z.string(),
  output: z.string(), // Agent's actual response
  expectedOutput: z.string().optional(),
  context: z.string().optional(), // RAG context used
  toolCalls: z.array(z.object({
    name: z.string(),
    arguments: z.record(z.unknown()),
    result: z.unknown(),
  })).optional(),
  responseTimeMs: z.number().nonnegative(),
  tokenUsage: z.object({
    prompt: z.number().int().nonnegative(),
    completion: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
  }).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type EvaluationSample = z.infer<typeof EvaluationSampleSchema>;

// =============================================================================
// Evaluation Results
// =============================================================================

export const SampleResultSchema = z.object({
  testCaseId: z.string(),
  input: z.string(),
  output: z.string(),
  metrics: z.array(MetricResultSchema),
  overallScore: z.number().min(0).max(1),
  passed: z.boolean(),
  errors: z.array(z.string()).optional(),
});

export type SampleResult = z.infer<typeof SampleResultSchema>;

export const EvaluationResultsSchema = z.object({
  id: z.string().uuid(),
  evaluationName: z.string(),
  datasetName: z.string(),

  // Aggregate scores
  overall: z.number().min(0).max(1),
  metrics: z.record(z.number().min(0).max(1)),
  passed: z.boolean(),

  // Individual results
  samples: z.array(SampleResultSchema),

  // Statistics
  stats: z.object({
    totalSamples: z.number().int().nonnegative(),
    passedSamples: z.number().int().nonnegative(),
    failedSamples: z.number().int().nonnegative(),
    avgResponseTimeMs: z.number().nonnegative(),
    totalTokens: z.number().int().nonnegative(),
    totalCost: z.number().nonnegative().optional(),
  }),

  // Timing
  startedAt: z.date(),
  completedAt: z.date(),
  durationMs: z.number().nonnegative(),
});

export type EvaluationResults = z.infer<typeof EvaluationResultsSchema>;

// =============================================================================
// Evaluator Interface
// =============================================================================

export interface EvaluatorConfig {
  /**
   * Agent to evaluate
   */
  agent: unknown; // Agent type from agent-config.ts

  /**
   * Cloud LLM for judging (required for reliable results)
   */
  judgeModel: unknown; // LanguageModel from Vercel AI SDK

  /**
   * Metrics to evaluate
   */
  metrics: Metric[];

  /**
   * Test datasets
   */
  datasets: Record<string, string | Dataset>; // name -> path or Dataset

  /**
   * Sampling configuration (for production sampling)
   */
  sampling?: {
    rate: number; // 0-1, percentage of conversations to sample
    strategy: "random" | "stratified" | "recent";
  };

  /**
   * Caching for judge responses
   */
  cache?: {
    enabled: boolean;
    ttl: string; // e.g., "24h"
  };

  /**
   * Parallel execution
   */
  parallel?: {
    enabled: boolean;
    maxConcurrency: number;
  };

  /**
   * Thresholds for pass/fail
   */
  thresholds?: {
    overall?: number;
    perMetric?: Record<string, number>;
  };
}

export interface Evaluator {
  /**
   * Run evaluation on a dataset
   * @param datasetName - Name of dataset to evaluate
   * @param options - Runtime options
   */
  run(datasetName: string, options?: RunOptions): Promise<EvaluationResults>;

  /**
   * Run evaluation on all datasets
   * @param options - Runtime options
   */
  runAll(options?: RunOptions): Promise<Record<string, EvaluationResults>>;

  /**
   * Evaluate a single sample (for real-time production evaluation)
   * @param sample - Sample to evaluate
   */
  evaluateSample(sample: EvaluationSample): Promise<SampleResult>;

  /**
   * Get evaluation history
   * @param options - Filter options
   */
  getHistory(options?: HistoryOptions): Promise<EvaluationResults[]>;

  /**
   * Compare two evaluation runs
   * @param runId1 - First run ID
   * @param runId2 - Second run ID
   */
  compare(runId1: string, runId2: string): Promise<ComparisonResult>;
}

export interface RunOptions {
  parallel?: boolean;
  maxConcurrency?: number;
  timeout?: number;
  verbose?: boolean;
  saveResults?: boolean;
  outputPath?: string;
}

export interface HistoryOptions {
  limit?: number;
  since?: Date;
  datasetName?: string;
  passed?: boolean;
}

export interface ComparisonResult {
  run1: EvaluationResults;
  run2: EvaluationResults;
  delta: {
    overall: number;
    metrics: Record<string, number>;
  };
  improved: string[]; // Metric names that improved
  regressed: string[]; // Metric names that regressed
  unchanged: string[]; // Metric names within noise threshold
}

// =============================================================================
// Simulation Testing
// =============================================================================

export interface PersonaConfig {
  name: string;
  traits: string[];
  goals: string[];
  style?: {
    formality: "casual" | "formal" | "mixed";
    verbosity: "brief" | "normal" | "verbose";
    patience: "low" | "medium" | "high";
  };
}

export interface ScenarioConfig {
  id: string;
  name: string;
  description: string;
  initialContext?: string;
  expectedOutcomes: string[];
  maxTurns: number;
}

export interface SimulationConfig {
  /**
   * Agent to simulate conversations with
   */
  agent: unknown;

  /**
   * Model to generate user messages (can be different from judge)
   */
  simulatorModel: unknown;

  /**
   * Personas to simulate
   */
  personas: PersonaConfig[];

  /**
   * Scenarios to run
   */
  scenarios: ScenarioConfig[];

  /**
   * Number of conversations per persona/scenario combination
   */
  conversationsPerScenario: number;

  /**
   * Maximum turns per conversation
   */
  maxTurns: number;

  /**
   * Metrics to evaluate conversations
   */
  metrics: ("resolution_rate" | "handoff_rate" | "satisfaction" | "turns_to_resolution")[];
}

export interface SimulationResults {
  id: string;
  config: SimulationConfig;

  // Aggregate metrics
  metrics: {
    resolution_rate: number;
    handoff_rate: number;
    satisfaction: number;
    avg_turns_to_resolution: number;
  };

  // Per-scenario breakdown
  scenarios: Record<string, {
    conversations: number;
    resolved: number;
    handedOff: number;
    avgTurns: number;
    avgSatisfaction: number;
  }>;

  // Per-persona breakdown
  personas: Record<string, {
    conversations: number;
    resolved: number;
    handedOff: number;
    avgTurns: number;
    avgSatisfaction: number;
  }>;

  // Sample conversations
  sampleConversations: SimulatedConversation[];

  // Timing
  startedAt: Date;
  completedAt: Date;
  durationMs: number;
}

export interface SimulatedConversation {
  id: string;
  persona: string;
  scenario: string;
  turns: {
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
  }[];
  outcome: "resolved" | "handed_off" | "abandoned" | "max_turns";
  turnsToOutcome: number;
  satisfactionScore?: number;
}

export interface Simulator {
  /**
   * Run simulation
   */
  run(options?: SimulationRunOptions): Promise<SimulationResults>;

  /**
   * Run single scenario for debugging
   */
  runScenario(
    scenarioId: string,
    persona: PersonaConfig
  ): Promise<SimulatedConversation>;
}

export interface SimulationRunOptions {
  parallel?: boolean;
  maxConcurrency?: number;
  verbose?: boolean;
  saveResults?: boolean;
}

// =============================================================================
// Factory Functions
// =============================================================================

/**
 * Create an evaluator instance
 */
export type CreateEvaluator = (config: EvaluatorConfig) => Evaluator;

/**
 * Create a simulator instance
 */
export type CreateSimulator = (config: SimulationConfig) => Simulator;

/**
 * Load dataset from file
 */
export type LoadDataset = (path: string) => Promise<Dataset>;

/**
 * Save evaluation results
 */
export type SaveResults = (results: EvaluationResults, path: string) => Promise<void>;
