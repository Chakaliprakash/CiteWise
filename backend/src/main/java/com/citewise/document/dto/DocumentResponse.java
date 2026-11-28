package com.citewise.document.dto;

import com.citewise.document.entity.DocumentEntity;
import java.time.Instant;

public record DocumentResponse(
        Long id, String filename, String contentType, long fileSize,
        String status, Integer pageCount, long chunkCount, Instant createdAt
) {
    public static DocumentResponse from(DocumentEntity entity, long chunkCount) {
        return new DocumentResponse(entity.getId(), entity.getOriginalFilename(),
                entity.getContentType(), entity.getFileSize(), entity.getStatus(),
                entity.getPageCount(), chunkCount, entity.getCreatedAt());
    }
}
