package com.citewise.document.repository;

import com.citewise.document.entity.DocumentChunkEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface DocumentChunkRepository extends JpaRepository<DocumentChunkEntity, Long> {
    List<DocumentChunkEntity> findByDocumentIdOrderByChunkIndexAsc(Long documentId);
    long countByDocumentId(Long documentId);
    void deleteByDocumentId(Long documentId);    void deleteByDocumentId(Long documentId);

    @Query("select c from DocumentChunkEntity c join fetch c.document")
    List<DocumentChunkEntity> findAllWithDocument();
}
