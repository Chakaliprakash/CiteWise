CREATE DATABASE IF NOT EXISTS citewise CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE citewise;
CREATE TABLE IF NOT EXISTS documents (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 original_filename VARCHAR(255) NOT NULL,
 stored_filename VARCHAR(255) NOT NULL,
 content_type VARCHAR(150),
 file_size BIGINT NOT NULL,
 status VARCHAR(30) NOT NULL DEFAULT 'UPLOADED',
 page_count INT,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_documents_status(status),
 INDEX idx_documents_created_at(created_at)
);
CREATE TABLE IF NOT EXISTS document_chunks (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 document_id BIGINT NOT NULL,
 chunk_index INT NOT NULL,
 page_number INT,
 content LONGTEXT NOT NULL,
 token_count INT,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_chunks_document FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE CASCADE,
 UNIQUE KEY uq_document_chunk(document_id,chunk_index),
 INDEX idx_chunks_document_page(document_id,page_number)
);
CREATE TABLE IF NOT EXISTS chat_sessions (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 title VARCHAR(255),
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS chat_messages (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 session_id BIGINT NOT NULL,
 role VARCHAR(20) NOT NULL,
 content LONGTEXT NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_messages_session FOREIGN KEY(session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE,
 INDEX idx_messages_session_created(session_id,created_at)
);
CREATE TABLE IF NOT EXISTS answer_citations (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 message_id BIGINT NOT NULL,
 chunk_id BIGINT NOT NULL,
 relevance_score DOUBLE,
 CONSTRAINT fk_citations_message FOREIGN KEY(message_id) REFERENCES chat_messages(id) ON DELETE CASCADE,
 CONSTRAINT fk_citations_chunk FOREIGN KEY(chunk_id) REFERENCES document_chunks(id) ON DELETE CASCADE,
 INDEX idx_citations_message(message_id)
);
