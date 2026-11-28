package com.citewise.document.service;

import com.citewise.document.dto.DocumentResponse;
import com.citewise.document.entity.DocumentChunkEntity;
import com.citewise.document.entity.DocumentEntity;
import com.citewise.document.repository.DocumentChunkRepository;
import com.citewise.document.repository.DocumentRepository;
import jakarta.transaction.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class DocumentService {
    private static final long MAX_FILE_SIZE = 20L * 1024 * 1024;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "txt");

    private final DocumentRepository documents;
    private final DocumentChunkRepository chunks;
    private final DocumentStorageService storage;
    private final DocumentTextExtractor extractor;
    private final TextChunker chunker;

    public DocumentService(DocumentRepository documents, DocumentChunkRepository chunks,
                           DocumentStorageService storage, DocumentTextExtractor extractor,
                           TextChunker chunker) {
        this.documents = documents;
        this.chunks = chunks;
        this.storage = storage;
        this.extractor = extractor;
        this.chunker = chunker;
    }

    @Transactional
    public DocumentResponse upload(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a non-empty file");
        if (file.getSize() > MAX_FILE_SIZE) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Maximum file size is 20 MB");

        String originalName = file.getOriginalFilename() == null ? "document" : Path.of(file.getOriginalFilename()).getFileName().toString();
        int dot = originalName.lastIndexOf('.');
        if (dot < 1) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File extension is required");
        String extension = originalName.substring(dot + 1).toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Only PDF and TXT files are currently supported");
        }

        Path storedPath = null;
        DocumentEntity entity = null;
        try {
            storedPath = storage.store(file, extension);
            entity = documents.save(new DocumentEntity(originalName, storedPath.getFileName().toString(),
                    file.getContentType(), file.getSize()));
            entity.setStatus("PROCESSING");

            List<DocumentTextExtractor.ExtractedPage> pages = extractor.extract(storedPath, extension);
            int chunkIndex = 0;
            int pageCount = pages.size();
            for (DocumentTextExtractor.ExtractedPage page : pages) {
                for (String content : chunker.chunk(page.text())) {
                    chunks.save(new DocumentChunkEntity(entity, chunkIndex++, page.pageNumber(),
                            content, content.split("\\s+").length));
                }
            }
            entity.setPageCount(pageCount);
            entity.setStatus(chunkIndex == 0 ? "EMPTY" : "READY");
            return DocumentResponse.from(entity, chunkIndex);
        } catch (IOException | RuntimeException exception) {
            if (storedPath != null) storage.delete(storedPath.getFileName().toString());
            if (exception instanceof ResponseStatusException responseStatusException) throw responseStatusException;
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Could not process this document. Check that the file is valid and readable.", exception);
        }
    }

    @Transactional
    public List<DocumentResponse> list() {
        return documents.findAll().stream()
                .map(document -> DocumentResponse.from(document, chunks.countByDocumentId(document.getId())))
                .toList();
    }

    @Transactional
    public void delete(Long id) {
        DocumentEntity document = documents.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        String storedFilename = document.getStoredFilename();
        chunks.deleteByDocumentId(id);\n        documents.delete(document);
        storage.delete(storedFilename);
    }
}
