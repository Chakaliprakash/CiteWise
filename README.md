# CiteWise — Source-Cited Document Q&A Assistant

CiteWise is a Retrieval-Augmented Generation (RAG) copilot that answers questions from uploaded documents and returns source document/page/chunk citations.

## Current implementation
- Java 21 + Spring Boot 3 backend.
- React + Vite frontend.
- MySQL 8 persistence for documents and extracted chunks.
- PDFBox extraction, overlapping text chunking, BM25 retrieval, Top-K selection.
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

## Clone and run (Windows / PowerShell)

### Requirements
- Git
- Java 21+
- Maven 3.9+
- Node.js 20+ (Node 24 also works)
- Docker Desktop (recommended for the included MySQL setup)
- A Gemini Developer API key from Google AI Studio (needed only for AI-generated chat answers)

### 1. Clone the repository
```powershell
git clone https://github.com/Chakaliprakash/CiteWise.git
cd CiteWise
```

### 2. Create local configuration
```powershell
Copy-Item .env.example .env
```
The example contains a development-only MySQL password so the included Compose setup works immediately. It is not a private credential and must not be reused for production. Add your own `GEMINI_API_KEY` to `.env` to enable AI answers. Without a key, the backend and document retrieval can still start, but Gemini chat generation cannot work.

### 3. Start MySQL
```powershell
docker compose up -d mysql
```
Wait until MySQL is healthy:
```powershell
docker compose ps
```
The database is persisted in the `citewise_mysql_data` Docker volume. To stop MySQL without deleting data:
```powershell
docker compose down
```
To delete the local database volume as well (destructive):
```powershell
docker compose down -v
```

If you already have MySQL 8 installed, you can use it instead: create a database named `citewise` and update `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in `.env`.

### 4. Start the backend
Open a terminal at the repository root:
```powershell
cd backend
mvn clean test
mvn spring-boot:run
```
The API starts at `http://localhost:8080`.

### 5. Start the frontend
Open a second terminal at the repository root:
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Open `http://localhost:5173`.

On macOS/Linux, use `npm install` and `npm run dev` instead of `npm.cmd`.

### 6. Verify the backend
Open `http://localhost:8080/api/health`. The frontend also checks the API connection. Upload a PDF/TXT, then ask a question about its content. AI answers require a valid Gemini key.

## Configuration reference

| Variable | Purpose |
|---|---|
| `DB_URL` | JDBC URL for MySQL |
| `DB_USERNAME` | MySQL username |
| `DB_PASSWORD` | Local MySQL password |
| `UPLOAD_DIR` | Uploaded document storage directory |
| `GEMINI_API_KEY` | Your private Gemini Developer API key; required for generated chat answers |
| `GEMINI_MODEL` | Gemini model name; defaults to `gemini-2.5-flash` |

The backend loads `.env` from the repository root or backend directory. Existing OS environment variables take precedence. Keep `.env` private: it is ignored by Git. Never put API keys, passwords, or other credentials in source files, commits, screenshots, or logs. Each contributor should create their own `.env`. For hosted deployments, configure secrets as environment variables in the hosting provider.

The Gemini key is sent server-to-server in the `x-goog-api-key` request header; it is never sent to the browser. If a key has been exposed in chat, screenshots, logs, or Git, revoke it and create a replacement.

## Troubleshooting
- **MySQL connection refused:** ensure Docker Desktop is running and `docker compose ps` shows the MySQL service healthy.
- **Port 3306 already in use:** stop the other MySQL service or change the host side of the Compose port mapping and update `DB_URL`.
- **Port 8080 already in use:** stop the other process or configure the backend server port.
- **Frontend cannot reach backend:** keep the backend running on port 8080; Vite proxies `/api` requests to it.
- **Chat returns an API error:** check that `GEMINI_API_KEY` is valid, the selected model is enabled for your key, and your Google AI Studio quota is available. A missing/invalid key affects generated answers, not the ability to start the frontend.
- **Windows PowerShell blocks npm.ps1:** use `npm.cmd` commands as shown above.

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
