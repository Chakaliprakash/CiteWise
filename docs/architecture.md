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


## Implemented document pipeline (feature/backend)
- `POST /api/documents` accepts a multipart field named `file` and currently supports PDF and TXT up to 20 MB.
- PDF extraction uses PDFBox one page at a time; TXT is read as UTF-8 and represented as page 1.
- Text is split into 180-word chunks with 30-word overlap, preserving source page numbers.
- Original filenames are retained as metadata; files are stored under generated UUID names in the configured upload directory.
- `GET /api/documents` returns metadata and persisted chunk counts.
- `DELETE /api/documents/{id}` removes the document and its database chunks; it also attempts to remove the stored file.

The frontend must treat the document as ready only when the API returns `status: READY`. An `EMPTY` status means the file was readable but yielded no extractable text. Only PDF and TXT are enabled in this first upload milestone.


## Retrieval milestone (feature/backend)
- `POST /api/retrieval/search` accepts a query, optional document IDs, and an optional result limit (default 5, maximum 20).
- BM25 ranks extracted chunks using term frequency, inverse document frequency, and document-length normalization.
- A PriorityQueue min-heap selects the highest-scoring K results.
- Search results include the real chunk ID, document ID, original filename, page number, excerpt, and score.
- A Trie implementation and unit tests provide the foundation for autocomplete; the HTTP suggestion endpoint is a later integration step.

Example request:
```json
{
  "query": "What are the project deadlines?",
  "documentIds": [1, 2],
  "limit": 5
}
```

The retrieval API is lexical BM25 at this stage. Gemini answer generation, semantic embeddings, and answer citations are not yet wired into the chat flow.
