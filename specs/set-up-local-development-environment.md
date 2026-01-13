# Feature Specification: Set Up Local Development Environment

**Priority**: High
**Status**: Draft
**Created**: 2026-01-12

## Overview

This feature enables developers to quickly bootstrap a WhatsAgent project with zero external API dependencies using Ollama for local LLM inference. The setup provides a complete development environment including a WhatsApp simulator, TypeScript support, and example agent configurations, allowing developers to build and test conversational agents entirely offline.

## User Stories

### Story 1: Create New Project via CLI

As a developer,
I want to create a new WhatsAgent project using a single CLI command,
So that I can start building conversational agents without manual configuration.

**Acceptance Criteria**:
- [ ] CLI command initializes project structure with all required files
- [ ] Project includes package.json with correct dependencies
- [ ] TypeScript configuration is pre-configured and functional
- [ ] Generated project includes working example agent
- [ ] CLI provides progress feedback during setup
- [ ] Setup completes in under 30 seconds on typical hardware

### Story 2: Configure Ollama Integration

As a developer,
I want the project to automatically connect to my local Ollama instance,
So that I can test agents without configuring API keys or external services.

**Acceptance Criteria**:
- [ ] Project detects locally running Ollama instance
- [ ] Default configuration points to localhost Ollama endpoint
- [ ] System validates Ollama connection on startup
- [ ] Clear error message shown if Ollama is not running
- [ ] Configuration supports custom Ollama host and port
- [ ] Default model selection (e.g., llama2) is automatically configured

### Story 3: Launch Local Simulator

As a developer,
I want to test my agent in a WhatsApp-like simulator interface,
So that I can validate conversation flows without deploying to production.

**Acceptance Criteria**:
- [ ] Simulator provides chat interface resembling WhatsApp
- [ ] Simulator supports sending text messages to agent
- [ ] Agent responses appear in real-time in simulator
- [ ] Simulator accessible via local web browser
- [ ] Simulator preserves conversation history during session
- [ ] Simulator can be restarted without losing project state

### Story 4: Achieve First Working Agent

As a developer,
I want to have a functional agent responding to messages within 5 minutes,
So that I can quickly validate the framework meets my needs.

**Acceptance Criteria**:
- [ ] Default example agent responds to greetings
- [ ] Agent demonstrates basic conversation capabilities
- [ ] No additional configuration required beyond initial setup
- [ ] Complete setup-to-first-message workflow takes under 5 minutes
- [ ] Example includes inline documentation explaining key concepts

### Story 5: Receive TypeScript IDE Support

As a developer,
I want full TypeScript type definitions and autocompletion,
So that I can develop agents efficiently with fewer errors.

**Acceptance Criteria**:
- [ ] All API methods have complete TypeScript types
- [ ] IDE provides autocompletion for agent configuration
- [ ] Type errors highlighted before runtime
- [ ] Generated project includes tsconfig.json
- [ ] Types cover message handling, state management, and integrations
- [ ] JSDoc comments provide inline documentation

## Functional Requirements

### Core Requirements

- **FR-001**: CLI SHALL provide `create` command that generates complete project structure
- **FR-002**: System SHALL include package manager configuration (package.json) with all required dependencies
- **FR-003**: System SHALL generate TypeScript configuration (tsconfig.json) with strict mode enabled
- **FR-004**: System SHALL create example agent file demonstrating basic conversation patterns
- **FR-005**: System SHALL configure Ollama integration with default localhost endpoint (http://localhost:11434)
- **FR-006**: System SHALL provide local simulator accessible at http://localhost:3000
- **FR-007**: System SHALL validate Ollama availability before starting agent
- **FR-008**: System SHALL support manual project setup via step-by-step documentation
- **FR-009**: System SHALL include README with quick start instructions
- **FR-010**: System SHALL provide npm/yarn scripts for common development tasks
- **FR-011**: System SHALL export TypeScript type definitions for all public APIs
- **FR-012**: System SHALL include .gitignore with sensible defaults for Node.js projects

### Edge Cases

- **EC-001**: If Ollama is not installed, system SHALL provide installation instructions with download link
- **EC-002**: If Ollama is installed but not running, system SHALL display startup command
- **EC-003**: If default model is not downloaded, system SHALL provide pull command for model
- **EC-004**: If port 3000 is occupied, simulator SHALL automatically try next available port
- **EC-005**: If TypeScript is not globally installed, system SHALL use local project TypeScript
- **EC-006**: If project directory already exists, CLI SHALL prompt for overwrite confirmation
- **EC-007**: If network is offline, all functionality SHALL work without external dependencies

## Non-Functional Requirements

- **NFR-001**: Project setup SHALL complete in under 30 seconds on standard development hardware
- **NFR-002**: First agent message response SHALL occur within 5 minutes of starting setup
- **NFR-003**: Simulator SHALL load in under 2 seconds after server start
- **NFR-004**: Agent response latency SHALL be under 3 seconds for simple queries with Ollama
- **NFR-005**: System SHALL require zero external API keys or credentials
- **NFR-006**: Documentation SHALL be accessible offline within project files
- **NFR-007**: TypeScript compilation SHALL complete in under 5 seconds for initial build
- **NFR-008**: Memory usage SHALL remain under 500MB for basic example agent
- **NFR-009**: Project SHALL be compatible with Node.js 18+ and npm 9+
- **NFR-010**: All generated code SHALL follow consistent style conventions

## Success Criteria

- **SC-001**: 90% of developers achieve working agent within 5 minutes
- **SC-002**: 95% of setup attempts complete without errors
- **SC-003**: Zero external API calls required for basic functionality
- **SC-004**: Developer satisfaction score of 4.5/5 for setup experience
- **SC-005**: Less than 5% of users require support during initial setup

## Dependencies

- **External**: Ollama runtime installed on developer machine
- **External**: Node.js 18+ runtime environment
- **External**: npm or yarn package manager
- **Internal**: Core WhatsAgent SDK (base framework)

**Note**: This specification represents the foundation upon which all other activities depend. Other features reference this as a prerequisite.

## Out of Scope

- Production deployment configuration (covered in `deploy-to-production.md`)
- Voice call handling (covered in `handle-voice-calls.md`)
- Multi-tenant database setup (covered in `implement-multi-tenant-support.md`)
- Human handoff workflows (covered in `integrate-human-handoff.md`)
- Cloud-based LLM integration
- WhatsApp Business API registration
- Custom model fine-tuning
- Advanced monitoring and analytics
- Authentication and authorization systems

## Open Questions

- Should CLI support interactive prompts for project configuration options?
- Should we provide templates for different agent types (support, scheduling, etc.)?
- What model should be recommended as default (llama2, mistral, etc.)?
- Should simulator support media messages (images, audio) in initial release?
- Should we bundle VS Code workspace settings and recommended extensions?

## Acceptance Scenarios

### Scenario 1: New Developer Creates First Agent

**Given**: Developer has Node.js 18+ and Ollama installed and running
**When**: Developer executes `npx create-whatsagent my-bot`
**Then**: 
- Project directory "my-bot" is created
- All dependencies are installed automatically
- README is displayed with next steps
- Developer can run `npm start` immediately
- Simulator opens at http://localhost:3000
- Sending "Hello" receives intelligent response within 3 seconds

### Scenario 2: Setup Without CLI

**Given**: Developer prefers manual setup without CLI tools
**When**: Developer follows manual setup documentation
**Then**:
- Developer can clone or download starter template
- Step-by-step instructions cover npm install, configuration, and startup
- Manual setup achieves same result as CLI setup
- Process takes under 10 minutes following documentation

### Scenario 3: Ollama Not Running

**Given**: Developer has Ollama installed but not started
**When**: Developer tries to start agent
**Then**:
- System detects Ollama is unreachable
- Error message displays: "Ollama not detected. Start with: ollama serve"
- System provides troubleshooting link
- Agent does not crash or hang
- Developer can retry after starting Ollama

### Scenario 4: Port Conflict

**Given**: Port 3000 is already occupied by another process
**When**: Developer starts simulator
**Then**:
- System detects port conflict
- System automatically tries port 3001, 3002, etc.
- Success message shows actual port: "Simulator running at http://localhost:3001"
- Application functions normally on alternative port

### Scenario 5: TypeScript IDE Support

**Given**: Developer opens project in VS Code or similar TypeScript-aware IDE
**When**: Developer types agent configuration code
**Then**:
- Autocompletion suggests available methods and properties
- Inline documentation appears on hover
- Type errors are highlighted immediately
- Import statements are auto-generated
- Refactoring tools work correctly

### Scenario 6: Missing Ollama Model

**Given**: Ollama is running but default model not downloaded
**When**: Developer starts agent
**Then**:
- System detects missing model
- Error message displays: "Model 'llama2' not found. Download with: ollama pull llama2"
- System waits for model to be available
- After download, agent starts automatically without restart
