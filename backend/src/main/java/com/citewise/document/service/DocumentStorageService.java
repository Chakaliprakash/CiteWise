package com.citewise.document.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;

@Component
public class DocumentStorageService {
    private final Path uploadDirectory;

    public DocumentStorageService(@Value("${citewise.storage.upload-dir:./uploads}") String uploadDir) {
        this.uploadDirectory = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public Path store(MultipartFile file, String extension) throws IOException {
        Files.createDirectories(uploadDirectory);
        String generatedName = UUID.randomUUID() + "." + extension;
        Path destination = uploadDirectory.resolve(generatedName).normalize();
        if (!destination.startsWith(uploadDirectory)) {
            throw new IOException("Invalid storage path");
        }
        file.transferTo(destination);
        return destination;
    }

    public void delete(String storedFilename) {
        try {
            Path target = uploadDirectory.resolve(storedFilename).normalize();
            if (target.startsWith(uploadDirectory)) Files.deleteIfExists(target);
        } catch (IOException ignored) {
            // Database deletion must not be blocked by a stale local file.
        }
    }
}
