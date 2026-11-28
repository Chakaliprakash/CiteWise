package com.citewise.retrieval.service;

import com.citewise.document.entity.DocumentChunkEntity;
import com.citewise.document.repository.DocumentChunkRepository;
import com.citewise.retrieval.dto.SearchRequest;
import com.citewise.retrieval.dto.SearchResult;
import com.citewise.retrieval.dsa.Bm25Ranker;
import com.citewise.retrieval.dsa.TopKSelector;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class RetrievalService {
    private final DocumentChunkRepository chunks;
    private final Bm25Ranker ranker = new Bm25Ranker();
    private final TopKSelector topK = new TopKSelector();

    public RetrievalService(DocumentChunkRepository chunks) { this.chunks = chunks; }

    @Transactional(readOnly = true)
    public List<SearchResult> search(SearchRequest request) {
        int limit = request.limit() == null ? 5 : Math.max(1, Math.min(request.limit(), 20));
        Set<Long> selectedIds = request.documentIds() == null ? Set.of() : Set.copyOf(request.documentIds());
        List<DocumentChunkEntity> corpus = chunks.findAllWithDocument().stream()
                .filter(chunk -> "READY".equals(chunk.getDocument().getStatus()))
                .filter(chunk -> selectedIds.isEmpty() || selectedIds.contains(chunk.getDocument().getId()))
                .toList();

        List<Bm25Ranker.Scored<DocumentChunkEntity>> ranked =
                ranker.rank(corpus, request.query(), DocumentChunkEntity::getContent, corpus.size());
        return topK.select(ranked, limit).stream().map(scored -> {
            DocumentChunkEntity chunk = scored.item();
            String content = chunk.getContent();
            String excerpt = content.length() > 500 ? content.substring(0, 500) + "…" : content;
            return new SearchResult(chunk.getId(), chunk.getDocument().getId(),
                    chunk.getDocument().getOriginalFilename(), chunk.getPageNumber(), excerpt, scored.score());
        }).toList();
    }
}
