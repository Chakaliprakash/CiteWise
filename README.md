# CiteWise — Source-Cited Document Q&A Assistant

CiteWise is a Retrieval-Augmented Generation (RAG) copilot that answers questions from uploaded documents and shows the source document and page/chunk behind each answer.

## Current implementation
- Java 21 + Spring Boot 3 backend foundation.
- React + Vite responsive dashboard.
- Health endpoint: `GET /api/health`.
- Initial in-memory DSA inverted index with unit tests.
- MySQL schema for documents, chunks, chat sessions, messages, and citations.
- PDFBox and Apache Tika dependencies for document extraction work.

The upload → extraction → chunking → retrieval → grounded answer → citation pipeline is being implemented in milestones. The starter dashboard currently previews local file selections; it does not claim to have uploaded or indexed them yet.

## Architecture
- **Frontend:** React + Vite
- **Backend:** Java 21, Spring Boot 3
- **Storage:** MySQL for document metadata, chunks, and chat history
- **Document extraction:** Apache PDFBox and Apache Tika
- **AI:** Gemini API through server-side environment configuration
- **Retrieval:** Inverted index, BM25 ranking, optional semantic similarity, and Top-K selection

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
Requirements: Java 21+, Node.js 20+, and MySQL 8+.

Backend:
```bash
cd backend
mvn spring-boot:run
```

Frontend:
```bash
cd frontend
npm install
npm run dev
```

Configure secrets through environment variables. Never commit API keys or database passwords.

## Team ownership
- **Prakash — Backend & integration:** Spring Boot APIs, document pipeline, persistence, AI orchestration, integration.
- **Nihanth — Frontend:** React UI, upload experience, chat, citations, responsive layout.
- **Surya — Retrieval / DSA:** inverted index, Trie suggestions, BM25, Top-K ranking, retrieval tests.

## Branch convention
- `feature/backend`
- `feature/frontend`
- `feature/dsa-engine`

Integrate reviewed work into `main` after builds and tests pass.
