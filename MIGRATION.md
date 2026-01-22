# Migration Guide: v1.0.0

## Overview

WhatsAgent v1.0.0 introduces significant improvements to the Kapso integration by migrating from a custom API client to the official `@kapso/whatsapp-cloud-api` SDK. This provides better reliability, automatic type safety, and improved error handling.

## What Changed

### 1. Internal Architecture

**Before (v0.x):**
- Custom HTTP client making direct calls to Meta's Graph API
- Manual request/response handling
- Custom error parsing

**After (v1.0.0):**
- Official `@kapso/whatsapp-cloud-api` SDK
- Built-in Zod validation
- Standardized error handling
- Better type safety

### 2. Configuration (No Breaking Changes for Most Users)

The high-level `createKapsoIntegration()` API **remains unchanged**. Your existing code continues to work:

```typescript
// ✅ This still works in v1.0.0
const kapso = createKapsoIntegration(agent, {
  accessToken: process.env.KAPSO_ACCESS_TOKEN!,
  phoneNumberId: process.env.KAPSO_PHONE_NUMBER_ID!,
  webhookSecret: process.env.KAPSO_WEBHOOK_SECRET!,
  verifyToken: process.env.KAPSO_VERIFY_TOKEN!,
});
```

**Internal changes** (only affects advanced users directly using `KapsoApiClient`):
- `accessToken` is now internally converted to `kapsoApiKey` for the SDK
- Default `baseUrl` changed from `https://graph.facebook.com/v21.0` to `https://api.kapso.ai/meta/whatsapp` (Kapso proxy)

### 3. Response Types

Some response types now match the SDK's format:

**SendMessageResponse:**
```typescript
// Before (v0.x)
{
  messaging_product: "whatsapp",
  contacts: [{ input: string, wa_id: string }],
  messages: [{ id: string }]
}

// After (v1.0.0)
{
  contacts: [{ input: string, wa_id: string }],
  messages: [{ id: string }]
}
// Note: messaging_product field removed (not provided by SDK)
```

**MediaInfoResponse:**
```typescript
// ✅ Still uses snake_case for backward compatibility
{
  id: string,
  messaging_product: "whatsapp",  // Added back for compatibility
  url: string,
  mime_type: string,              // snake_case preserved
  sha256: string,
  file_size: number
}
```

## Migration Steps

### Step 1: Update Dependencies

```bash
npm install whatsagent@^1.0.0
# or
bun install whatsagent@^1.0.0
```

The SDK dependency (`@kapso/whatsapp-cloud-api@^0.1.1`) is automatically included.

### Step 2: Test Your Integration

Most applications require **no code changes**. Run your existing tests:

```bash
npm test
```

### Step 3: Update Advanced Usage (If Applicable)

#### If you're using `KapsoApiClient` directly:

**Before:**
```typescript
import { createKapsoClient } from "whatsagent/kapso/api/client";

const client = createKapsoClient({
  accessToken: process.env.KAPSO_ACCESS_TOKEN!,
  phoneNumberId: process.env.KAPSO_PHONE_NUMBER_ID!,
  baseUrl: "https://graph.facebook.com/v21.0",  // Old default
});
```

**After (v1.0.0):**
```typescript
import { createKapsoClient } from "whatsagent/kapso/api/client";

const client = createKapsoClient({
  accessToken: process.env.KAPSO_ACCESS_TOKEN!,
  phoneNumberId: process.env.KAPSO_PHONE_NUMBER_ID!,
  // baseUrl now defaults to Kapso proxy (recommended)
  baseUrl: "https://api.kapso.ai/meta/whatsapp",  // New default
});
```

#### If you're checking `messaging_product` in responses:

**Before:**
```typescript
const response = await client.sendText("1234567890", "Hello");
if (response.messaging_product === "whatsapp") {
  // ...
}
```

**After (v1.0.0):**
```typescript
const response = await client.sendText("1234567890", "Hello");
// messaging_product field no longer present in send responses
// Check for successful message ID instead:
if (response.messages[0]?.id) {
  // Message sent successfully
}
```

## Breaking Changes

### 1. Deprecated Methods

The following methods now throw errors if called directly:

```typescript
// ❌ Deprecated - throws error
client.request("POST", "/messages", body);

// ✅ Use specific methods instead
client.sendText(to, text, options);
client.sendImage(to, media, options);
```

```typescript
// ❌ Deprecated - throws error
client.sendMessage(messageObject, options);

// ✅ Use specific typed methods
client.sendText(to, text);
client.sendImage(to, media);
client.sendButtons(to, body, buttons);
```

### 2. Response Type Changes

If you're using TypeScript and accessing response fields:

```typescript
import type { SendMessageResponse } from "whatsagent/kapso/api/types";

// Before: messaging_product was required
const response: SendMessageResponse = await client.sendText(...);
console.log(response.messaging_product);  // ❌ No longer exists

// After: Check message ID instead
const response: SendMessageResponse = await client.sendText(...);
console.log(response.messages[0].id);  // ✅ Works in all versions
```

### 3. Error Handling

Error structure remains the same, but errors now come from the SDK:

```typescript
import { KapsoApiError } from "whatsagent/kapso/api/client";

try {
  await client.sendText("invalid", "Hello");
} catch (error) {
  if (error instanceof KapsoApiError) {
    console.error(error.message);  // ✅ Still works
    console.error(error.code);     // ✅ Still works
    console.error(error.type);     // ✅ Still works
  }
}
```

## Benefits of v1.0.0

### 1. Better Type Safety
- Zod schema validation at runtime
- SDK types are maintained by Kapso team
- Fewer type mismatches

### 2. Improved Error Handling
- Structured error responses
- Better error messages
- Consistent error format

### 3. Future-Proof
- Automatic updates when Kapso adds features
- Maintained by official team
- Following Kapso's best practices

### 4. Reduced Maintenance
- No need to manually sync with Meta API changes
- SDK handles version updates
- Less internal code to maintain

## Testing Checklist

Use this checklist to verify your migration:

- [ ] **Dependencies updated**: `npm install` or `bun install` successful
- [ ] **Type checking passes**: `npm run typecheck` or `tsc --noEmit`
- [ ] **Unit tests pass**: All existing tests continue to work
- [ ] **Send messages**: Text, images, videos, documents all send successfully
- [ ] **Interactive messages**: Buttons and lists work correctly
- [ ] **Media handling**: Upload, download, and get info for media files
- [ ] **Webhook handling**: Incoming messages processed correctly
- [ ] **Error handling**: Errors caught and handled appropriately
- [ ] **Production deployment**: Deployed and tested in staging/production

## Rollback Plan

If you encounter issues, you can temporarily pin to v0.x:

```json
{
  "dependencies": {
    "whatsagent": "^0.x.x"
  }
}
```

Then report the issue at: https://github.com/whatsagent/whatsagent/issues

## Common Issues

### Issue: "kapsoApiKey is required" error

**Cause**: Direct SDK usage without proper config

**Solution**: Use the wrapped client which handles config translation:
```typescript
// ✅ This works - config is translated internally
const client = createKapsoClient({
  accessToken: token,  // Automatically becomes kapsoApiKey
  phoneNumberId: phoneId,
});
```

### Issue: TypeScript errors about missing `messaging_product`

**Cause**: Updated types no longer include this field in SendMessageResponse

**Solution**: Check for message ID instead:
```typescript
// ❌ Before
if (response.messaging_product === "whatsapp")

// ✅ After
if (response.messages[0]?.id)
```

### Issue: Custom baseUrl not working

**Cause**: Kapso proxy is now the default

**Solution**: Explicitly set baseUrl if using direct Meta API:
```typescript
createKapsoClient({
  accessToken: token,
  phoneNumberId: phoneId,
  baseUrl: "https://graph.facebook.com/v21.0",  // Explicit
});
```

## Need Help?

- **Documentation**: See [README.md](./README.md) and [examples/](./examples/)
- **Issues**: https://github.com/whatsagent/whatsagent/issues
- **Examples**: Check [examples/04-kapso-integration.ts](./examples/04-kapso-integration.ts)

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for complete version history.
