import chalk from "chalk";
import inquirer from "inquirer";

export type HitlMode = "on" | "off";

export interface AuthorizationOptions {
	context?: Record<string, unknown>;
	prompt?: string;
}

export interface AuthorizationResult {
	approved: boolean;
	response?: string;
}

interface CacheEntry {
	expiresAt: number;
	approved: boolean;
	response?: string;
}

const ttlMinutes = Number(process.env.WHATSAGENT_HITL_TTL_MIN ?? 15);
const DEFAULT_TTL_MS = ttlMinutes * 60_000;

export class HitlGate {
	private readonly mode: HitlMode;
	private readonly cache = new Map<string, CacheEntry>();

	constructor(mode?: HitlMode) {
		this.mode =
			mode ?? (process.env.WHATSAGENT_HITL === "on" ? "on" : "off");
	}

	async authorize(
		action: string,
		options: AuthorizationOptions = {},
	): Promise<AuthorizationResult> {
		if (this.mode === "off") {
			return { approved: true };
		}

		if (!process.stdout.isTTY) {
			return { approved: false };
		}

		const cacheKey = this.buildCacheKey(action, options.context);
		const cached = this.cache.get(cacheKey);
		if (cached && cached.expiresAt > Date.now()) {
			return {
				approved: cached.approved,
				response: cached.response,
			};
		}

		const decision = await inquirer.prompt([
			{
				type: "list",
				name: "permission",
				message: this.buildMessage(action, options.context),
				choices: [
					{
						name: "Allow once",
						value: "allow_once",
					},
					{
						name: `Allow for ${ttlMinutes}m`,
						value: "allow_cache",
					},
					{ name: "Deny", value: "deny" },
				],
			},
			{
				type: "input",
				name: "response",
				message:
					options.prompt ??
					"Optional response to pass back to the LLM (press enter to skip)",
				when: (answers) => answers.permission !== "deny",
			},
		]);

		const approved =
			decision.permission === "allow_once" ||
			decision.permission === "allow_cache";

		if (decision.permission === "allow_cache") {
			this.cache.set(cacheKey, {
				approved: true,
				response: decision.response,
				expiresAt: Date.now() + DEFAULT_TTL_MS,
			});
		}

		if (decision.permission === "deny") {
			this.cache.set(cacheKey, {
				approved: false,
				expiresAt: Date.now() + DEFAULT_TTL_MS,
			});
		}

		return { approved, response: decision.response };
	}

	private buildCacheKey(
		action: string,
		context?: Record<string, unknown>,
	): string {
		return `${action}:${JSON.stringify(context ?? {})}`;
	}

	private buildMessage(
		action: string,
		context?: Record<string, unknown>,
	): string {
		const ctx =
			context && Object.keys(context).length > 0
				? chalk.gray(` ${JSON.stringify(context)}`)
				: "";
		return `Allow LLM action "${action}"?${ctx}`;
	}
}
