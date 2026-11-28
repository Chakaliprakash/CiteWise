# CiteWise — Source-Cited Document Q&A Assistant

CiteWise is a Retrieval-Augmented Generation (RAG) copilot that answers questions from uploaded documents and shows the source document and page/chunk behind each answer.

## Current implementation
- Java 21 + Spring Boot 3 backend.
- React + Vite responsive dashboard.
- Health endpoint: `GET /api/health`.
- MySQL persistence for documents and extracted chunks.
- PDFBox extraction, overlapping text chunking, BM25 retrieval, Top-K selection, and Trie data structure.
- Spring XML configuration for the backend datasource, JPA, and transaction manager.

## Architecture
- **Frontend:** React + Vite
- **Backend:** Java 21, Spring Boot 3
- **Storage:** MySQL for document metadata, chunks, and chat history
- **Document extraction:** Apache PDFBox and Apache Tika
- **AI:** Gemini API through server-side environment configuration
- **Retrieval:** BM25 ranking, Top-K selection, and Trie vocabulary support

## RAG flow
1. Upload a document.
2. Extract text and page metadata.
3. Split text into overlapping chunks.
4. Index chunks for retrieval.
5. Retrieve and rank relevant chunks for a question.
6. Generate an answer using only retrieved evidence.
7. Return citations that point to the actual source document and page.

**Grounding rule:** If retrieved sources do not support an answer, CiteWise must say it cannot find enough evidence. It must never invent citations or page numbers.

## Repository layout
```
frontend/       React application
backend/        Spring Boot application
database/       SQL schema
docs/           Architecture notes
```

## Local development

Requirements: Java 21+, Maven, and MySQL 8+.

### 1. Create the database

Run this once in MySQL:

```sql
CREATE DATABASE citewise;
```

### 2. Configure the backend

The backend uses `backend/src/main/resources/applicationContext.xml`. There is no `application.yml` or `application.properties`.

In Windows PowerShell, set the database environment variables in the terminal you will use to run the app:

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/citewise?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="YOUR_LOCAL_MYSQL_PASSWORD"
```

Replace the placeholder with your local MySQL password. Do not commit real passwords, API keys, or local environment files to GitHub.

Optional settings:

```powershell
$env:UPLOAD_DIR="./uploads"
$env:GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

### 3. Run the backend

```powershell
cd backend
mvn spring-boot:run
```

The API starts at `http://localhost:8080`.

### 4. Run the frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

## Backend API quick check
- `GET /api/health`
- `POST /api/documents` — multipart field: `file`
- `GET /api/documents`
- `DELETE /api/documents/{id}`
- `POST /api/retrieval/search` — JSON: `{"query":"What is Java?","limit":5}`

## Team ownership
- **Prakash — Backend & integration:** Spring Boot APIs, document pipeline, persistence, AI orchestration, integration.
- **Nihanth — Frontend:** React UI, upload experience, chat, citations, responsive layout.
- **Surya — Retrieval / DSA:** inverted index, Trie suggestions, BM25, Top-K ranking, retrieval tests.

## Branch convention
- `feature/backend`
- `feature/frontend`
- `feature/dsa-engine`

Integrate reviewed work into `main` after builds and tests pass.
