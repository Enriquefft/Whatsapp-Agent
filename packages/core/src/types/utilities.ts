/**
 * Custom Utility Types for Advanced TypeScript Features
 * Provides utility types for better type safety and developer experience
 */

// =============================================================================
// Deep Readonly Utilities
// =============================================================================

/**
 * Recursively makes all properties readonly
 */
export type DeepReadonly<T> = {
	readonly [P in keyof T]: T[P] extends object ? DeepReadonly<T[P]> : T[P];
};

/**
 * Helper to create deep readonly objects
 */
export function createDeepReadonly<T>(obj: T): DeepReadonly<T> {
	return obj as DeepReadonly<T>;
}

// =============================================================================
// Exact Type Utilities
// =============================================================================

/**
 * Creates an exact type that disallows additional properties
 */
export type Exact<T, U extends T = T> = T & {
	[K in keyof U]: K extends keyof T ? T[K] : never;
} & Record<Exclude<keyof T, keyof U>, never>;

// =============================================================================
// Brand Type Utilities
// =============================================================================

/**
 * Create a branded type
 */
export function createBrand<T, B extends string>(
	value: T,
): T & { readonly __brand: B } {
	return value as T & { readonly __brand: B };
}

/**
 * Type guard for branded types
 */
export function isBranded<T, B extends string>(
	value: unknown,
	brand: B,
): value is T & { readonly __brand: B } {
	return (
		typeof value === "object" &&
		value !== null &&
		"__brand" in value &&
		typeof value.__brand === "string" &&
		value.__brand === brand
	);
}

// =============================================================================
// Path Type Utilities
// =============================================================================

/**
 * Represents a path to a nested property
 */
export type Path<T, K extends string> = K extends keyof T
	? T[K] extends object
		? `${ParentPath<T>}.${K}`
		: K
	: never;

/**
 * Type of parent path (for recursion)
 */
type ParentPath<T> = T extends string
	? T extends `${infer _}.${infer Rest}`
		? Rest
		: never
	: never;

// =============================================================================
// Collection Type Utilities
// =============================================================================

/**
 * Non-empty array type
 */
export type NonEmptyArray<T> = [T, ...Array<T>];

/**
 * Type guard for non-empty arrays
 */
export function isNonEmptyArray<T>(arr: T[]): arr is NonEmptyArray<T> {
	return arr.length > 0;
}

/**
 * Filter out undefined values from array
 */
export function filterDefined<T>(arr: (T | undefined)[]): T[] {
	return arr.filter((item): item is T => item !== undefined);
}

/**
 * Type-safe array chunking
 */
export function chunk<T>(array: T[], size: number): T[][] {
	const chunks: T[][] = [];
	for (let i = 0; i < array.length; i += size) {
		chunks.push(array.slice(i, i + size));
	}
	return chunks;
}

// =============================================================================
// Function Type Utilities
// =============================================================================

/**
 * Async function type with better inference
 */
export type AsyncFunction<T extends readonly unknown[], R> = (
	...args: T
) => Promise<R>;

/**
 * Type-safe function composition
 */
export function pipe<T, U>(fn: (arg: T) => U): (arg: T) => U {
	return fn;
}

/**
 * Type-safe function composition
 */
export function compose<T, U, V>(
	f: (arg: T) => U,
	g: (arg: U) => V,
): (arg: T) => V {
	return (arg: T) => g(f(arg));
}

// =============================================================================
// String Type Utilities
// =============================================================================

/**
 * Template literal type for string matching
 */
export type StringLiteral<T extends readonly string[]> = T[number];

/**
 * Type guard for string literals
 */
export function isStringLiteral<T extends readonly string[]>(
	value: string,
	strings: T,
): value is StringLiteral<T> {
	return (strings as readonly string[]).includes(value);
}

/**
 * Type-safe string interpolation
 */
export function joinPath<T extends readonly string[]>(
	parts: readonly [...T],
	separator = ".",
): StringLiteral<T> {
	return parts.join(separator) as StringLiteral<T>;
}
