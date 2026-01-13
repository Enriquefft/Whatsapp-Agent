# Project Constitution

**Version**: 1.0.0
**Ratified**: 2026-01-12
**Last Amended**: 2026-01-12

## Purpose

WhatsAgent enables developers to build production-grade AI agents for WhatsApp with zero-API local development and seamless cloud deployment. The library prioritizes developer experience while ensuring reliability, security, and performance at scale.

## Core Principles

### 1. Zero-Friction Development

**Rule**: Local development must work without any API keys, cloud dependencies, or external services.

**Rationale**: Developers need rapid iteration cycles without cost or configuration barriers.

**Enforcement**:
- CI validates that examples run with only Ollama installed
- Build fails if core functionality requires API keys in dev mode
- First agent must work within 5 minutes of setup

### 2. Type Safety First

**Rule**: All public APIs must be fully typed with TypeScript, runtime validation via Zod schemas.

**Rationale**: Type safety prevents runtime errors and enables confident refactoring in production systems.

**Enforcement**:
- TypeScript strict mode enforced
- All tool inputs/outputs validated with Zod
- No `any` types in public interfaces
- Avoid `as` type casting (except for `as const`)

### 3. Production Resilience

**Rule**: Every conversation must be recoverable via checkpointing, with sub-500ms webhook acknowledgment.

**Rationale**: WhatsApp agents handle critical customer interactions that cannot fail or lose state.

**Enforcement**:
- Integration tests verify checkpoint recovery
- Performance benchmarks enforce P99 < 500ms
- Automatic failover on webhook timeout

### 4. Security by Design

**Rule**: All data encrypted at rest/transit, strict input validation on all endpoints, comprehensive audit logging.

**Rationale**: WhatsApp conversations contain sensitive personal data requiring defense-in-depth security.

**Enforcement**:
- Encryption verified in CI/CD pipeline
- All inputs validated against Zod schemas before processing
- Audit logs capture all data access with correlation IDs

### 5. Consistent Code Organization

**Rule**: Follow established patterns - commands in src/commands/, libraries in src/lib/, maintain existing conventions.

**Rationale**: Consistent structure reduces cognitive load and enables efficient team collaboration.

**Enforcement**:
- Linter rules enforce directory structure
- PR reviews check naming consistency
- Documentation updated for new patterns

### 6. Quality Assurance

**Rule**: Maintain 80% test coverage, all LLM responses evaluated against quality metrics before deployment.

**Rationale**: Production agents require consistent quality and reliability to maintain user trust.

**Enforcement**:
- Coverage reports fail builds below 80% threshold
- LLM-as-Judge evaluation in CI pipeline
- Regression tests prevent quality degradation

### 7. Framework Agnostic

**Rule**: Core library must work with Next.js, Hono, Express without framework-specific dependencies.

**Rationale**: Teams use diverse tech stacks and need flexibility in integration patterns.

**Enforcement**:
- Integration tests for each framework adapter
- No framework-specific imports in core
- Adapter pattern for framework features

## Governance

### Amendment Process
1. Propose via PR to constitution file
2. Require 2 approvals from core team
3. Document rationale

### Enforcement
- Build phase validates against principles
- Use `--force` with justification to override

### Version Policy
- MAJOR: Principle changes
- MINOR: New constraints
- PATCH: Typo fixes
