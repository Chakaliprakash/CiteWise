# CiteWise — Source-Cited Document Q&A Assistant

CiteWise is a Retrieval-Augmented Generation (RAG) copilot that answers questions from uploaded documents and returns source document/page/chunk citations.

## Current implementation
- Java 21 + Spring Boot 3 backend.
- React + Vite responsive dashboard.
- MySQL persistence for documents and extracted chunks.
- PDFBox extraction, overlapping text chunking, BM25 retrieval, Top-K selection, and Trie data structure.
- Gemini-powered answer generation using retrieved document evidence.
- Source citations containing document ID, filename, page number, chunk ID, excerpt, and relevance score.
- Local `.env` loading for developer-specific configuration.

## RAG flow
1. Upload a PDF or TXT document.
2. Extract text and page metadata.
3. Split text into overlapping chunks and persist them.
4. Retrieve relevant chunks with BM25.
5. Send only retrieved excerpts to Gemini with grounding instructions.
6. Return the answer and source references.
7. If retrieval finds no matching evidence, return an insufficient-evidence response without calling Gemini.

**Grounding rule:** CiteWise instructs the model to answer only from retrieved evidence. Generative models can still make mistakes, so verify cited excerpts.

## Local development
Requirements: Java 21+, Maven, and MySQL 8+.

Create the database once in MySQL:
```sql
CREATE DATABASE citewise;
```

From the repository root, create your private environment file:
```powershell
Copy-Item .env.example .env
notepad .env
```
Set your own `DB_PASSWORD` and a valid Gemini Developer API key generated in Google AI Studio. The Gemini key is sent server-to-server in the `x-goog-api-key` request header; it is never sent to the browser. Never commit `.env`, database passwords, or API keys. If a key is pasted into chat, screenshots, logs, or Git, revoke it and create a replacement. Each teammate must create their own local `.env`.

The backend loads `.env` from the repository root or backend directory. Existing OS environment variables take precedence.

Configuration:
- `GEMINI_API_KEY` — Gemini Developer API key (required for answers).
- `GEMINI_MODEL` — model name available to your Google AI Studio project; defaults to `gemini-2.5-flash`.

If chat fails, check the HTTP status shown in the CiteWise error: 400 (request/key/model configuration), 401/403 (key or API access), 404 (model name), 429 (quota/rate limit), or 5xx (temporary provider issue). The backend logs the status and model but deliberately does not log the API key or response body.
- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` — local MySQL connection.
- `UPLOAD_DIR` — document storage directory.

Run backend:
```powershell
cd backend
mvn clean test
mvn spring-boot:run
```
The API starts at `http://localhost:8080`.

Run frontend in another terminal:
```powershell
cd frontend
npm install
npm run dev
```

## Backend API
- `GET /api/health` — health check.
- `POST /api/documents` — upload PDF/TXT; multipart field: `file`.
- `GET /api/documents` — list uploaded documents.
- `DELETE /api/documents/{id}` — delete a document and its chunks.
- `POST /api/retrieval/search` — lexical retrieval.
- `POST /api/chat` — retrieve evidence and generate an answer with citations.

### Chat request
```json
{
  "query": "What does the document say about RAG?",
  "documentIds": [],
  "limit": 5
}
```
`documentIds` is optional; omit it or pass an empty array to search all READY documents. `limit` defaults to 5 and is capped at 10 for chat.

### Chat response shape
```json
{
  "answer": "RAG retrieves relevant chunks before answer generation. [S1]",
  "grounded": true,
  "citations": [
    {
      "sourceId": "S1",
      "chunkId": 12,
      "documentId": 3,
      "filename": "notes.pdf",
      "pageNumber": 2,
      "excerpt": "Relevant source text...",
      "relevanceScore": 1.42
    }
  ]
}
```
The `[S1]` marker maps to `sourceId` in `citations`. If retrieval finds no matching evidence, the endpoint returns an insufficient-evidence answer and an empty citations list without calling Gemini.

## Team ownership
- **Prakash — Backend & integration:** Spring Boot APIs, document pipeline, persistence, AI orchestration, integration.
- **Nihanth — Frontend:** React UI, upload experience, chat, citations, responsive layout.
- **Surya — Retrieval / DSA:** inverted index, Trie suggestions, BM25, Top-K ranking, retrieval tests.

## Branch convention
- `feature/backend`
- `feature/frontend`
- `feature/dsa-engine`

Integrate reviewed work into `main` only after builds and tests pass.
