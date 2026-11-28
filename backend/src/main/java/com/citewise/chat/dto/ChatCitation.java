package com.citewise.chat.dto;

public record ChatCitation(
        String sourceId,
        Long chunkId,
        Long documentId,
        String filename,
        Integer pageNumber,
        String excerpt,
        double relevanceScore
) {}
