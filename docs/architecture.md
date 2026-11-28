# CiteWise Architecture

## MVP
Start with PDF and TXT upload, text extraction, page-aware chunking, keyword retrieval, cited answers, and a responsive document chat UI. Add DOCX and semantic retrieval after the basic flow is reliable.

## Backend modules
- `document`: validation, storage, extraction, chunking, document status.
- `retrieval`: candidate search and BM25 ranking.
- `retrieval.dsa`: inverted index, Trie suggestions, and Top-K selection.
- `chat`: question orchestration and response DTOs.
- `ai`: Gemini provider adapter; secrets stay on the server.
- `citation`: citation validation and source metadata.

## Planned API
- `GET /api/health`
- `POST /api/documents`
- `GET /api/documents`
- `DELETE /api/documents/{id}`
- `POST /api/chat/ask`
- `GET /api/chat/sessions/{id}`

## Grounding contract
Retrieval results contain chunk ID, document ID, filename, page number where available, excerpt, and relevance score. The answer generator receives only retrieved chunks. Citations are built from those exact chunk records. If evidence is insufficient, return an explicit no-evidence response; never invent page numbers or sources.

## Safety and reliability
- Validate file type and size.
- Generate server-side filenames; never trust client paths.
- Store uploads outside the public web root.
- Never expose provider keys to the browser.
- Return citations only for chunks that exist.
