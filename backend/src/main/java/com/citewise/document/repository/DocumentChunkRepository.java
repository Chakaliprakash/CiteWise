package com.citewise.document.repository;

import com.citewise.document.entity.DocumentChunkEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DocumentChunkRepository extends JpaRepository<DocumentChunkEntity, Long> {
    List<DocumentChunkEntity> findByDocumentIdOrderByChunkIndexAsc(Long documentId);
    long countByDocumentId(Long documentId);
}
