# Security and API key handling

## Gemini API keys

CiteWise does not include a shared Gemini API key. Each developer who wants AI-generated chat answers must create their own Gemini Developer API key and store it in a local `.env` file:

```properties
GEMINI_API_KEY=your_private_key
GEMINI_MODEL=gemini-2.5-flash
```

The repository's `.env.example` intentionally leaves `GEMINI_API_KEY` empty. Never commit a real API key, database password, access token, or other secret.

The local `.env` file is ignored by Git. For hosted deployments, configure the key as a secret environment variable in the hosting provider. Do not expose it in frontend code, browser requests, screenshots, logs, or public issue reports.

Without a valid Gemini key, the backend can still start and document retrieval can still be used, but AI-generated chat answers are unavailable.

If a key is exposed, revoke it immediately with its provider and create a replacement.
