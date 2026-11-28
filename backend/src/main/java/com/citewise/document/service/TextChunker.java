package com.citewise.document.service;

import org.springframework.stereotype.Component;
import java.util.ArrayList;
import java.util.List;

@Component
public class TextChunker {
    private static final int CHUNK_WORDS = 180;
    private static final int OVERLAP_WORDS = 30;

    public List<String> chunk(String text) {
        if (text == null || text.isBlank()) return List.of();
        String[] words = text.trim().split("\\s+");
        List<String> chunks = new ArrayList<>();
        int start = 0;
        while (start < words.length) {
            int end = Math.min(start + CHUNK_WORDS, words.length);
            chunks.add(String.join(" ", java.util.Arrays.copyOfRange(words, start, end)));
            if (end == words.length) break;
            start = end - OVERLAP_WORDS;
        }
        return chunks;
    }
}
