<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&height=170&color=0:111827,55:164e63,100:0f766e&text=CiteWise&fontColor=ffffff&fontSize=38&fontAlignY=42&desc=Project%20Overview%20%7C%20Prakash%20Chakali&descAlignY=67&descSize=14" width="100%" alt="CiteWise banner"/>

[![Stars](https://img.shields.io/github/stars/Chakaliprakash/CiteWise?style=flat-square)](https://github.com/Chakaliprakash/CiteWise/stargazers) [![Forks](https://img.shields.io/github/forks/Chakaliprakash/CiteWise?style=flat-square)](https://github.com/Chakaliprakash/CiteWise/forks) [![Last Commit](https://img.shields.io/github/last-commit/Chakaliprakash/CiteWise?style=flat-square)](https://github.com/Chakaliprakash/CiteWise/commits)

# CiteWise

<p><em>A source-cited document Q&A assistant using PDF and text extraction, BM25 retrieval, and Gemini-powered grounded answers.</em></p>

[Repository](https://github.com/Chakaliprakash/CiteWise) · [Issues](https://github.com/Chakaliprakash/CiteWise/issues) · [Developer portfolio](https://prakash-chakali-portfolio.vercel.app/)

<sub>Prakash Chakali · Project documentation</sub>

</div>

---

## Current implementation
- Java 21 + Spring Boot 3 backend.
- React + Vite frontend.
- File-backed H2 persistence by default (no Docker/MySQL required); MySQL remains configurable for shared environments.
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
- A Gemini Developer API key from Google AI Studio (optional; needed only for AI-generated chat answers)

### 1. Clone the repository
```powershell
git clone https://github.com/Chakaliprakash/CiteWise.git
cd CiteWise
git checkout feature/backend
```

### 2. Create local configuration
```powershell
Copy-Item .env.example .env
```
The example uses a local file-backed H2 database (`jdbc:h2:file:./data/citewise`), so no Docker, MySQL server, or database password is required. The database is stored under `backend/data/` when you start the backend from the `backend` folder. Add your own `GEMINI_API_KEY` to `.env` to enable AI answers. Without a key, the backend and document retrieval can still start, but Gemini chat generation cannot work.

### 3. Start the backend
Open a terminal at the repository root:
```powershell
cd backend
mvn clean test
mvn spring-boot:run
```
The API starts at `http://localhost:8080`.

### 4. Start the frontend
Open a second terminal at the repository root:
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Open `http://localhost:5173`.

On macOS/Linux, use `npm install` and `npm run dev` instead of `npm.cmd`.

### 5. Verify the backend
Open `http://localhost:8080/api/health`. The frontend also checks the API connection. Upload a PDF/TXT, then ask a question about its content. AI answers require a valid Gemini key.

## Configuration reference

| Variable | Purpose |
|---|---|
| `DB_URL` | JDBC URL; defaults to a local file-backed H2 database |
| `DB_USERNAME` | Database username; defaults to H2 `sa` |
| `DB_PASSWORD` | Database password; empty by default for local H2 |
| `UPLOAD_DIR` | Uploaded document storage directory |
| `GEMINI_API_KEY` | Your private Gemini Developer API key; required for generated chat answers |
| `GEMINI_MODEL` | Gemini model name; defaults to `gemini-3-flash-preview` |
| `PORT` | HTTP server port; defaults to `8080` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed origins for `/api/**`; defaults to `*` |

The backend loads `.env` from the repository root or backend directory. Existing OS environment variables take precedence. JDBC selects the correct driver from the configured JDBC URL, so no separate driver setting is needed. To use MySQL instead of H2, set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in `.env`. Keep `.env` private: it is ignored by Git. Never put API keys, passwords, or other credentials in source files, commits, screenshots, or logs. Each contributor should create their own `.env`. For hosted deployments, configure secrets as environment variables in the hosting provider.

The Gemini key is sent server-to-server in the `x-goog-api-key` request header; it is never sent to the browser. If a key has been exposed in chat, screenshots, logs, or Git, revoke it and create a replacement.

## Troubleshooting
- **H2 database file issue:** stop the backend before moving or deleting the `backend/data/` directory; it contains your local database.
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

## Deployment

### Option 1: Single Docker container (recommended)
The root [Dockerfile](Dockerfile) builds the React frontend and bundles it into the Spring Boot JAR so the entire app runs on a single port (`$PORT`, default `8080`):
```powershell
docker compose up --build
```
Open `http://localhost:8080`. To also run a local MySQL container, use `docker compose --profile mysql up --build` and configure `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in `.env`.

For cloud PaaS hosts (such as Render using [render.yaml](render.yaml), Railway, or Fly.io), deploy directly from the `Dockerfile` and set `GEMINI_API_KEY` in the platform's environment variables.

### Option 2: Split frontend and backend
- **Backend:** Deploy `backend/` (Java 21 + Maven), setting `GEMINI_API_KEY`, `PORT`, and `CORS_ALLOWED_ORIGINS` (your frontend origin).
- **Frontend:** Deploy `frontend/` (`npm run build` -> `dist/`), setting `VITE_API_URL` to your backend URL.

## Team ownership
- **Prakash — Backend & integration:** Spring Boot APIs, document pipeline, persistence, AI orchestration, integration.
- **Nihanth — Frontend:** React UI, upload experience, chat, citations, responsive layout.
- **Surya — Retrieval / DSA:** inverted index, Trie suggestions, BM25, Top-K ranking, retrieval tests.

## Branch convention
- `feature/backend`
- `feature/frontend`
- `feature/dsa-engine`

Integrate reviewed work into `main` only after builds and tests pass.

