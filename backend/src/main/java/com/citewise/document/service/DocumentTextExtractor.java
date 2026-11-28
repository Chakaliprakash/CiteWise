package com.citewise.document.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

@Component
public class DocumentTextExtractor {
    public record ExtractedPage(int pageNumber, String text) {}

    public List<ExtractedPage> extract(Path path, String extension) throws IOException {
        if ("txt".equals(extension)) {
            String text = Files.readString(path, StandardCharsets.UTF_8);
            return List.of(new ExtractedPage(1, text));
        }
        if (!"pdf".equals(extension)) throw new IllegalArgumentException("Only PDF and TXT files are supported");

        List<ExtractedPage> pages = new ArrayList<>();
        try (PDDocument document = Loader.loadPDF(path.toFile())) {
            PDFTextStripper stripper = new PDFTextStripper();
            for (int page = 1; page <= document.getNumberOfPages(); page++) {
                stripper.setStartPage(page);
                stripper.setEndPage(page);
                pages.add(new ExtractedPage(page, stripper.getText(document)));
            }
        }
        return pages;
    }
}
