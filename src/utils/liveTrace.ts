import chalk from "chalk";
import ora from "ora";
import { randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";

type TraceEventType =
	| "start"
	| "prompt"
	| "token"
	| "tool_call"
	| "tool_result"
	| "error"
	| "end";

export interface TraceEvent {
	type: TraceEventType;
	at: string;
	data?: Record<string, unknown>;
	traceId: string;
}

export interface LiveTraceOptions {
	traceId?: string;
	task?: string;
	model?: string;
	tenant?: string;
	costLimit?: number;
	enableConsole?: boolean;
	persist?: boolean;
	traceFile?: string;
	redact?: (input: string) => string;
}

const DEFAULT_TRACE_FILE = "traces/trace.jsonl";

/**
 * Lightweight live tracer for LLM calls. Streams condensed progress to console
 * while persisting full JSONL traces for later inspection.
 */
export class LiveTrace {
	private readonly traceId: string;
	private readonly opts: Required<Omit<LiveTraceOptions, "redact">> &
		Pick<LiveTraceOptions, "redact">;
	private readonly startedAt = Date.now();
	private readonly spinner?: ora.Ora;
	private tokenCount = 0;

	constructor(options: LiveTraceOptions = {}) {
		this.traceId = options.traceId ?? randomUUID();
		const enableConsole =
			options.enableConsole ??
			process.env.WHATSAGENT_TRACE_CONSOLE !== "0";
		const persist =
			options.persist ?? process.env.WHATSAGENT_TRACE_PERSIST === "1";
		this.opts = {
			task: options.task ?? "llm-run",
			model: options.model ?? "unknown",
			tenant: options.tenant ?? "default",
			costLimit: options.costLimit ?? 0,
			enableConsole,
			persist,
			traceFile:
				options.traceFile ??
				process.env.WHATSAGENT_TRACE_FILE ??
				DEFAULT_TRACE_FILE,
			redact: options.redact,
			traceId: this.traceId,
		};

		if (this.opts.enableConsole) {
			this.spinner = ora(
				`LLM ${this.opts.model} – starting (${this.opts.task})`,
			).start();
		}

		this.record("start", {
			task: this.opts.task,
			model: this.opts.model,
			tenant: this.opts.tenant,
			costLimit: this.opts.costLimit,
		});
	}

	logPrompt(prompt: unknown): void {
		this.record("prompt", { prompt: this.redactPayload(prompt) });
		this.updateSpinner("Prompt dispatched");
	}

	logToken(token: string, latencyMs?: number): void {
		this.tokenCount += 1;
		this.record("token", { token: this.redactText(token), latencyMs });
		this.updateSpinner(
			`Streaming (${this.tokenCount} tokens) ${this.previewToken(token)}`,
		);
	}

	logToolCall(name: string, input: unknown): void {
		this.record("tool_call", {
			name,
			input: this.redactPayload(input),
		});
		this.updateSpinner(`Tool call: ${name}`);
	}

	logToolResult(name: string, output: unknown): void {
		this.record("tool_result", {
			name,
			output: this.redactPayload(output),
		});
		this.updateSpinner(`Tool result: ${name}`);
	}

	logError(error: unknown): void {
		const message =
			error instanceof Error ? error.message : JSON.stringify(error);
		this.record("error", { message: this.redactText(message) });
		if (this.spinner) {
			this.spinner.fail(`LLM error: ${message}`);
		}
	}

	finish(result?: unknown, stats?: Record<string, unknown>): void {
		const durationMs = Date.now() - this.startedAt;
		this.record("end", {
			durationMs,
			tokens: this.tokenCount,
			result: this.redactPayload(result),
			stats,
		});
		if (this.spinner) {
			this.spinner.succeed(
				`LLM ${this.opts.model} finished in ${durationMs}ms (${this.tokenCount} tokens)`,
			);
		} else if (this.opts.enableConsole) {
			// Fallback console output without spinner
			console.log(
				chalk.green(
					`LLM ${this.opts.model} finished in ${durationMs}ms (${this.tokenCount} tokens)`,
				),
			);
		}
	}

	/**
	 * Wrap an async token stream to automatically log tokens and latencies.
	 */
	async *wrapStream<T extends AsyncIterable<string>>(
		stream: T,
	): AsyncIterable<string> {
		let lastTimestamp = Date.now();
		for await (const chunk of stream) {
			const now = Date.now();
			this.logToken(chunk, now - lastTimestamp);
			lastTimestamp = now;
			yield chunk;
		}
	}

	private previewToken(token: string): string {
		const sanitized = token.replace(/\s+/g, " ").trim();
		if (!sanitized) return "";
		return sanitized.length > 24
			? `${sanitized.slice(0, 24)}…`
			: sanitized;
	}

	private redactText(input: string): string {
		if (!this.opts.redact) return input;
		return this.opts.redact(input);
	}

	private redactPayload(payload: unknown): unknown {
		if (typeof payload === "string") {
			return this.redactText(payload);
		}
		if (Array.isArray(payload)) {
			return payload.map((entry) => this.redactPayload(entry));
		}
		if (payload && typeof payload === "object") {
			return Object.fromEntries(
				Object.entries(payload).map(([key, value]) => [
					key,
					this.redactPayload(value),
				]),
			);
		}
		return payload;
	}

	private updateSpinner(text: string): void {
		if (this.spinner) {
			this.spinner.text = text;
		}
	}

	private async record(
		type: TraceEventType,
		data?: Record<string, unknown>,
	): Promise<void> {
		const event: TraceEvent = {
			type,
			at: new Date().toISOString(),
			data,
			traceId: this.traceId,
		};

		if (this.opts.persist) {
			const traceDir = path.dirname(this.opts.traceFile);
			try {
				await fs.mkdir(traceDir, { recursive: true });
				await fs.appendFile(
					this.opts.traceFile,
					`${JSON.stringify(event)}\n`,
					"utf-8",
				);
			} catch (err) {
				// If tracing fails we still want the run to proceed.
				if (this.spinner) {
					this.spinner.warn(
						`Trace write failed: ${
							err instanceof Error ? err.message : String(err)
						}`,
					);
				}
			}
		}
	}
}
