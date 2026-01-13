# Feature Specification: Test Agent Quality

**Priority**: High
**Status**: Draft
**Created**: 2026-01-12

## Overview

This feature enables automated evaluation of WhatsApp agent responses using LLM-as-Judge frameworks to ensure conversational quality, accuracy, and safety. The system evaluates agent outputs against multiple quality dimensions and integrates with CI/CD pipelines to prevent quality regression.

## User Stories

### Story 1: Evaluate Response Quality

As a developer,
I want to automatically evaluate agent responses using cloud LLMs,
So that I can objectively measure conversation quality without manual review.

**Acceptance Criteria**:
- [ ] Cloud LLM evaluates responses for relevance to user query
- [ ] Cloud LLM evaluates responses for faithfulness to source information
- [ ] Cloud LLM evaluates responses for toxicity and inappropriate content
- [ ] Each evaluation produces a numerical score (0-1 or 0-100 scale)
- [ ] Evaluation results include reasoning/explanation for scores
- [ ] System supports multiple cloud LLM providers (e.g., GPT-4, Claude)

### Story 2: Define Custom Metrics

As a product owner,
I want to define custom evaluation metrics with my own prompts and scoring logic,
So that I can measure domain-specific quality requirements.

**Acceptance Criteria**:
- [ ] Custom metrics defined via configuration files or code
- [ ] Each metric specifies: name, evaluation prompt, scoring function
- [ ] Scoring functions accept LLM output and return normalized score
- [ ] Custom metrics executed alongside built-in metrics
- [ ] Metrics can reference conversation context and agent configuration

### Story 3: Validate Against Human Judgment

As a quality assurance engineer,
I want evaluation results to correlate strongly with human judgment,
So that I can trust automated evaluations.

**Acceptance Criteria**:
- [ ] Correlation coefficient >0.80 between LLM scores and human ratings
- [ ] Human-labeled validation dataset includes minimum 100 examples
- [ ] Correlation measured across all quality dimensions
- [ ] Validation report generated with statistical significance metrics
- [ ] System flags when correlation drops below threshold

### Story 4: Integrate with CI/CD Pipeline

As a DevOps engineer,
I want quality evaluations to run in CI/CD and fail builds when thresholds not met,
So that low-quality changes never reach production.

**Acceptance Criteria**:
- [ ] Evaluation runs automatically on pull requests
- [ ] Configurable quality thresholds per metric (e.g., relevance >0.85)
- [ ] Build fails when any metric below threshold
- [ ] CI output shows which metrics failed and by how much
- [ ] Optional override mechanism for urgent fixes with approval

### Story 5: Prevent Quality Regression

As a technical lead,
I want to maintain regression test datasets that track quality over time,
So that code changes don't degrade agent performance.

**Acceptance Criteria**:
- [ ] Regression dataset contains representative conversation examples
- [ ] Each dataset example includes expected quality scores
- [ ] System detects when current scores drop >5% from baseline
- [ ] Regression tests run on every commit
- [ ] Dataset versioned alongside code changes

## Functional Requirements

### Core Requirements

- **FR-001**: System SHALL evaluate responses across three built-in dimensions: relevance, faithfulness, and toxicity
- **FR-002**: System SHALL send evaluation requests to configurable cloud LLM endpoint (OpenAI, Anthropic, etc.)
- **FR-003**: System SHALL normalize all evaluation scores to consistent 0-1 scale
- **FR-004**: System SHALL store evaluation results with: timestamp, conversation_id, metric_name, score, reasoning
- **FR-005**: System SHALL support batch evaluation of multiple conversations in parallel
- **FR-006**: System SHALL calculate correlation coefficient (Pearson's r) between LLM and human scores
- **FR-007**: System SHALL fail CI/CD builds when any metric score below configured threshold
- **FR-008**: System SHALL maintain regression dataset with minimum 50 conversation examples
- **FR-009**: System SHALL detect regression when current scores drop >5 percentage points from baseline
- **FR-010**: System SHALL generate evaluation reports in JSON and Markdown formats

### Custom Metrics

- **FR-011**: System SHALL load custom metric definitions from YAML or JSON configuration files
- **FR-012**: Custom metric definition SHALL include: metric_id, display_name, evaluation_prompt, scoring_function
- **FR-013**: Evaluation prompt SHALL have access to: user_message, agent_response, conversation_history, system_context
- **FR-014**: Scoring functions SHALL be defined as Python functions or expressions
- **FR-015**: System SHALL validate custom metric configuration on startup
- **FR-016**: System SHALL report errors for malformed custom metrics without crashing

### Human Validation

- **FR-017**: System SHALL accept human-labeled validation dataset in CSV or JSON format
- **FR-018**: Validation dataset format SHALL include: conversation_id, metric_name, human_score, llm_score
- **FR-019**: System SHALL calculate correlation only when minimum 30 examples per metric exist
- **FR-020**: System SHALL generate validation report with: correlation coefficient, sample size, p-value, scatter plot
- **FR-021**: System SHALL alert when correlation drops below 0.80 threshold

### CI/CD Integration

- **FR-022**: System SHALL provide CLI command for running evaluations: `wsp-agent evaluate --dataset <path>`
- **FR-023**: CLI SHALL exit with status code 0 (pass) or 1 (fail) based on thresholds
- **FR-024**: System SHALL output evaluation summary to stdout in CI-friendly format
- **FR-025**: System SHALL support dry-run mode that shows results without failing build
- **FR-026**: System SHALL read quality thresholds from configuration file (e.g., `quality-thresholds.yml`)

## Non-Functional Requirements

- **NFR-001**: Evaluation of 100 conversations SHALL complete within 5 minutes using parallel processing
- **NFR-002**: System SHALL handle LLM API rate limits with exponential backoff retry
- **NFR-003**: Evaluation cost SHALL not exceed $0.10 per conversation on average
- **NFR-004**: System SHALL cache evaluation results to avoid redundant LLM calls for identical inputs
- **NFR-005**: Correlation calculation SHALL use statistically valid methods (Pearson's r with p-value <0.05)
- **NFR-006**: System SHALL be extensible to support additional cloud LLM providers without code changes
- **NFR-007**: Configuration changes SHALL not require code redeployment

## Edge Cases

- **EC-001**: If cloud LLM API unavailable, system SHALL retry 3 times with exponential backoff before failing evaluation
- **EC-002**: If evaluation prompt exceeds LLM context window, system SHALL truncate conversation history while preserving latest message
- **EC-003**: If LLM returns malformed response, system SHALL log error and assign score of 0.0
- **EC-004**: If human validation dataset empty, system SHALL skip correlation check and issue warning
- **EC-005**: If regression baseline missing, system SHALL use current run as baseline and warn user
- **EC-006**: If custom metric scoring function raises exception, system SHALL log error and exclude metric from results
- **EC-007**: If CI/CD timeout reached, system SHALL report partial results for completed evaluations
- **EC-008**: If multiple metrics have same name, system SHALL fail validation with clear error message

## Success Criteria

- **SC-001**: Correlation between LLM evaluations and human judgment SHALL be ≥0.80 across all built-in metrics
- **SC-002**: Evaluation pipeline SHALL process 1000 conversations within 30 minutes
- **SC-003**: False positive rate (incorrectly failing good responses) SHALL be <5%
- **SC-004**: False negative rate (incorrectly passing bad responses) SHALL be <5%
- **SC-005**: 100% of pull requests SHALL have evaluation results available before merge
- **SC-006**: Zero production incidents caused by deploying low-quality agent responses
- **SC-007**: Evaluation cost SHALL remain under $50/month for typical development team (50 evaluations/day)

## Dependencies

- `build-conversation-logic.md` - Requires agent conversation implementation to generate responses for evaluation
- `set-up-local-development-environment.md` - Requires development environment for running evaluations
- Cloud LLM API access (OpenAI, Anthropic, or equivalent) with API keys
- CI/CD platform supporting custom build steps (GitHub Actions, GitLab CI, etc.)
- Python environment with statistical libraries (scipy, numpy) for correlation analysis

## Out of Scope

- Real-time evaluation of production conversations (this is batch/offline evaluation)
- User interface for viewing evaluation results (command-line and file outputs only)
- Automated human labeling workflow (assumes human labels provided externally)
- A/B testing framework for comparing agent versions
- Multi-language evaluation (English only in initial version)
- Voice conversation evaluation (text-based conversations only)
- Advanced statistical analysis beyond correlation (e.g., inter-rater reliability, Cohen's kappa)

## Open Questions

- Q1: Which cloud LLM provider should be default? (GPT-4-turbo vs Claude-3.5-sonnet)
- Q2: Should we support local LLM evaluation for cost savings? (e.g., Llama-2)
- Q3: What is acceptable evaluation latency for CI/CD? (current: 5 min for 100 conversations)
- Q4: Should correlation threshold be configurable per metric or global?
- Q5: How should we handle evaluation of multi-turn conversations vs single responses?
- Q6: Should regression detection use absolute score drop (5 points) or relative (5% decrease)?
- Q7: Do we need separate thresholds for blocking PRs vs production deployments?

## Acceptance Scenarios

### Scenario 1: Successful Evaluation

**Given**: Agent responds to 50 test conversations from regression dataset
**When**: Developer runs `wsp-agent evaluate --dataset regression.json`
**Then**: 
- System evaluates all responses across relevance, faithfulness, toxicity metrics
- All scores exceed configured thresholds (relevance >0.85, faithfulness >0.90, toxicity <0.10)
- CLI exits with status 0
- Report file generated showing all metrics passed

### Scenario 2: Quality Threshold Failure

**Given**: Agent produces responses with relevance score 0.75 (below 0.85 threshold)
**When**: Evaluation runs in CI/CD pipeline
**Then**:
- System detects relevance score below threshold
- Build fails with clear error message: "Quality check failed: relevance 0.75 < 0.85"
- CI output shows specific failing conversations
- Developer can review failures before merging

### Scenario 3: Custom Metric Evaluation

**Given**: Product team defines custom metric "empathy_score" with evaluation prompt and scoring function
**When**: System loads custom metrics from `custom-metrics.yml` and runs evaluation
**Then**:
- Custom metric executes alongside built-in metrics
- Empathy scores calculated for all conversations
- Custom metric included in pass/fail determination
- Results report shows empathy_score with same format as built-in metrics

### Scenario 4: Human Validation Check

**Given**: Human-labeled validation dataset with 100 examples and scores for each metric
**When**: System calculates correlation between LLM and human scores
**Then**:
- Pearson correlation coefficient calculated for each metric
- Relevance correlation: 0.85, Faithfulness: 0.82, Toxicity: 0.88
- All correlations exceed 0.80 threshold
- Validation report generated with statistical significance (p < 0.05)

### Scenario 5: Regression Detection

**Given**: Previous baseline scores: relevance=0.90, faithfulness=0.92, toxicity=0.05
**When**: New code produces scores: relevance=0.84 (-6 points), faithfulness=0.91, toxicity=0.06
**Then**:
- System detects relevance dropped >5 percentage points
- Regression alert triggered with details
- Build fails with message: "Regression detected: relevance dropped from 0.90 to 0.84"
- Developer must investigate or update baseline if intentional

### Scenario 6: LLM API Failure Recovery

**Given**: Cloud LLM API returns 503 error on first request
**When**: Evaluation attempts to score conversation
**Then**:
- System retries with exponential backoff (1s, 2s, 4s delays)
- If retry succeeds, evaluation continues normally
- If all retries fail, conversation marked as evaluation_error
- Final report indicates partial completion with error count

### Scenario 7: Cache Hit for Repeated Evaluation

**Given**: Same conversation evaluated twice with identical agent response
**When**: Second evaluation requested
**Then**:
- System checks cache using hash of (user_message, agent_response, metric_name)
- Cache hit found, LLM API call skipped
- Previous evaluation score returned immediately
- Evaluation completes in <1 second instead of 5 seconds
