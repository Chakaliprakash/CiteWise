package com.citewise.document.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "document_chunks", uniqueConstraints = @UniqueConstraint(
        name = "uq_document_chunk", columnNames = {"document_id", "chunk_index"}))
public class DocumentChunkEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "document_id", nullable = false)
    private DocumentEntity document;
    @Column(name = "chunk_index", nullable = false) private int chunkIndex;
    private Integer pageNumber;
    @Lob @Column(nullable = false, columnDefinition = "LONGTEXT") private String content;
    private Integer tokenCount;
    @Column(nullable = false, updatable = false) private Instant createdAt = Instant.now();

    protected DocumentChunkEntity() {}
    public DocumentChunkEntity(DocumentEntity document, int chunkIndex, Integer pageNumber, String content, int tokenCount) {
        this.document = document;
        this.chunkIndex = chunkIndex;
        this.pageNumber = pageNumber;
        this.content = content;
        this.tokenCount = tokenCount;
    }
    public Long getId() { return id; }
    public DocumentEntity getDocument() { return document; }
    public int getChunkIndex() { return chunkIndex; }
    public Integer getPageNumber() { return pageNumber; }
    public String getContent() { return content; }
    public Integer getTokenCount() { return tokenCount; }
}
