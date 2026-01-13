# Spec-to-Ship Workflow Configuration
# Edit this file to customize workflow behavior

# Model selection for each phase
PROVIDER_DEFAULT="copilot"
# MODEL_CLARIFY="opus"
# MODEL_SPECS="sonnet"
# MODEL_ARCH="opus"
# MODEL_PLAN="opus"
# MODEL_BUILD_PRIMARY="opus"
# MODEL_BUILD_SECONDARY="sonnet"
# MODEL_GATE="sonnet"
# MODEL_FEEDBACK="haiku"

TEST_COMMAND="bun test"

# Human-in-the-Loop (HITL) settings
HITL_ENABLED="false"
HITL_MODE="milestone"  # Options: task, milestone, uncertain, every:N
HITL_TIMEOUT=""        # Auto-continue timeout (e.g., 5m, 1h) - empty for no timeout

# Build loop settings
BUILD_MAX_ITERATIONS="0"  # 0 = unlimited
BUILD_BACKPRESSURE_TESTS="true"
BUILD_BACKPRESSURE_TYPECHECK="false"
BUILD_BACKPRESSURE_LINT="true"

# Retry settings
RETRY_MAX_ATTEMPTS="3"
RETRY_BASE_DELAY="2"  # seconds
