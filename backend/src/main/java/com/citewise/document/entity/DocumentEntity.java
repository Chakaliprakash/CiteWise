package com.citewise.document.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "documents")
public class DocumentEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String originalFilename;
    @Column(nullable = false, unique = true) private String storedFilename;
    private String contentType;
    @Column(nullable = false) private long fileSize;
    @Column(nullable = false) private String status = "UPLOADED";
    private Integer pageCount;
    @Column(nullable = false, updatable = false) private Instant createdAt = Instant.now();

    protected DocumentEntity() {}
    public DocumentEntity(String originalFilename, String storedFilename, String contentType, long fileSize) {
        this.originalFilename = originalFilename;
        this.storedFilename = storedFilename;
        this.contentType = contentType;
        this.fileSize = fileSize;
    }
    public Long getId() { return id; }
    public String getOriginalFilename() { return originalFilename; }
    public String getStoredFilename() { return storedFilename; }
    public String getContentType() { return contentType; }
    public long getFileSize() { return fileSize; }
    public String getStatus() { return status; }
    public Integer getPageCount() { return pageCount; }
    public Instant getCreatedAt() { return createdAt; }
    public void setStatus(String status) { this.status = status; }
    public void setPageCount(Integer pageCount) { this.pageCount = pageCount; }
}
