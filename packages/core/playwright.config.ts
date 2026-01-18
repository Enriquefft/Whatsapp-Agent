import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright configuration for E2E tests
 * Used for testing web simulator and voice UI components
 */
export default defineConfig({
	// Fail the build on CI if you accidentally left test.only in the source code
	forbidOnly: !!process.env.CI,

	// Run tests in files in parallel
	fullyParallel: true,

	// Output folder for test artifacts
	outputDir: "./tests/e2e/test-results",

	// Configure projects for major browsers
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
		},

		{
			name: "firefox",
			use: { ...devices["Desktop Firefox"] },
		},

		{
			name: "webkit",
			use: { ...devices["Desktop Safari"] },
		},

		// Mobile viewports for responsive testing
		{
			name: "Mobile Chrome",
			use: { ...devices["Pixel 5"] },
		},
		{
			name: "Mobile Safari",
			use: { ...devices["iPhone 12"] },
		},
	],

	// Reporter to use
	reporter: [
		["list"],
		["html", { outputFolder: "./tests/e2e/playwright-report" }],
		["json", { outputFile: "./tests/e2e/results.json" }],
	],

	// Retry on CI only
	retries: process.env.CI ? 2 : 0,
	// Test directory
	testDir: "./tests/e2e",

	// Maximum time one test can run
	timeout: 60000, // 60 seconds

	// Shared settings for all the projects below
	use: {
		// Base URL to use in actions like `await page.goto('/')`
		baseURL: process.env.BASE_URL || "http://localhost:3000",
		ignoreHTTPSErrors: true,

		// Screenshot on failure
		screenshot: "only-on-failure",

		// Collect trace when retrying the failed test
		trace: "on-first-retry",

		// Video on failure
		video: "retain-on-failure",

		// Context options
		viewport: { height: 720, width: 1280 },
	},

	// Run local dev server before starting the tests
	webServer: process.env.CI
		? undefined
		: {
				command: "npm run dev:simulator",
				port: 3000,
				reuseExistingServer: !process.env.CI,
				timeout: 120000, // 2 minutes to start
			},
});
