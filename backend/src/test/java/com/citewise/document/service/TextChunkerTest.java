package com.citewise.document.service;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class TextChunkerTest {
    private final TextChunker chunker = new TextChunker();

    @Test
    void returnsNoChunksForBlankText() {
        assertTrue(chunker.chunk(" ").isEmpty());
        assertTrue(chunker.chunk(null).isEmpty());
    }

    @Test
    void keepsShortTextInOneChunk() {
        assertEquals(List.of("one two three"), chunker.chunk("one two three"));
    }

    @Test
    void createsOverlappingChunksForLongText() {
        String text = java.util.stream.IntStream.rangeClosed(1, 200)
                .mapToObj(String::valueOf).collect(java.util.stream.Collectors.joining(" "));
        List<String> chunks = chunker.chunk(text);
        assertEquals(2, chunks.size());
        assertEquals(180, chunks.get(0).split("\\s+").length);
        assertEquals(50, chunks.get(1).split("\\s+").length);
        assertTrue(chunks.get(0).endsWith("180"));
        assertTrue(chunks.get(1).startsWith("151"));
    }
}
