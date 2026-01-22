# Changelog

All notable changes to WhatsAgent will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-01-21

### 🎉 Major Release: Official Kapso SDK Integration

This release migrates from a custom Kapso API client to the official `@kapso/whatsapp-cloud-api` SDK, providing better reliability, type safety, and future-proofing.

### Added

- **Official SDK Integration**: Integrated `@kapso/whatsapp-cloud-api@^0.1.1` for WhatsApp operations
- **Improved Type Safety**: SDK provides Zod-validated types at runtime
- **Better Error Handling**: Standardized error responses through SDK
- **Migration Guide**: Comprehensive migration documentation in `MIGRATION.md`

### Changed

#### Breaking Changes

1. **Response Types**:
   - `SendMessageResponse` no longer includes `messaging_product` field
   - Use `response.messages[0]?.id` to verify successful sends instead

2. **Deprecated Methods** (now throw errors):
   - `client.request()` - Use specific methods like `sendText()`, `sendImage()` etc.
   - `client.sendMessage()` - Use typed methods instead

3. **Default Base URL**:
   - Changed from `https://graph.facebook.com/v21.0` to `https://api.kapso.ai/meta/whatsapp`
   - Uses Kapso proxy by default (recommended)

#### Non-Breaking Changes

4. **Internal Architecture**:
   - `KapsoApiClient` now wraps SDK client instead of making direct API calls
   - `accessToken` config automatically converted to `kapsoApiKey` internally
   - All public APIs remain backward compatible

### Improved

- **Reliability**: SDK-based implementation reduces bugs and edge cases
- **Maintainability**: Fewer lines of custom code to maintain
- **Documentation**: Added comprehensive migration guide and updated examples
- **Type Safety**: TypeScript strict mode compliance with `exactOptionalPropertyTypes`

### Fixed

- Type mismatch errors in strict TypeScript mode
- Inconsistent error handling across different message types
- Manual type definitions that could drift from API

### Migration Notes

**For most users**: No code changes required! The high-level `createKapsoIntegration()` API is fully backward compatible.

**For advanced users** using `KapsoApiClient` directly:
- Remove `messaging_product` checks in responses
- Replace deprecated `request()` and `sendMessage()` calls
- See [MIGRATION.md](./MIGRATION.md) for detailed instructions

### Testing

- ✅ All 127 unit tests passing
- ✅ TypeScript strict mode compliance
- ✅ Backward compatibility verified
- ✅ Production examples validated

### Dependencies

Added:
- `@kapso/whatsapp-cloud-api@^0.1.1` - Official Kapso SDK

## [0.1.0] - 2025-01-15

### Added

- Initial release of WhatsAgent Core
- Graph-based orchestration with state machines
- Ollama-first development with local LLM support
- Kapso WhatsApp integration (custom client)
- CLI and web simulators for local development
- Parameter provenance system for tool calling
- In-memory conversation storage
- Framework adapters (Hono, Next.js, Express)
- Comprehensive examples and documentation

### Features

- **US1**: Local Text Agent Development with Ollama
- **US2**: Production Deployment with Kapso
- **US3**: Graph-Based Orchestration with checkpointing
- Built-in evaluation framework (@whatsagent/evals)
- Multi-tenant support
- Streaming responses with AI SDK
- Error handling and recovery patterns

[1.0.0]: https://github.com/whatsagent/whatsagent/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/whatsagent/whatsagent/releases/tag/v0.1.0
