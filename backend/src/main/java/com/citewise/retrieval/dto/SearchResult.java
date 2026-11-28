package com.citewise.retrieval.dto;

public record SearchResult(Long chunkId, Long documentId, String filename,
                            Integer pageNumber, String excerpt, double relevanceScore) {}
