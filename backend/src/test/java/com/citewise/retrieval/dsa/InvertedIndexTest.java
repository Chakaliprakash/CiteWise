package com.citewise.retrieval.dsa;

import org.junit.jupiter.api.Test;
import java.util.Set;
import static org.junit.jupiter.api.Assertions.*;

class InvertedIndexTest {
    @Test
    void supportsOrSearch() {
        InvertedIndex index = new InvertedIndex();
        index.addDocument(1L, "Spring Boot Java services");
        index.addDocument(2L, "React user interfaces");
        index.addDocument(3L, "Java and Spring");
        assertEquals(Set.of(1L, 3L), index.search("Java"));
        assertEquals(Set.of(1L, 2L, 3L), index.search("Spring React"));
    }

    @Test
    void supportsAndSearch() {
        InvertedIndex index = new InvertedIndex();
        index.addDocument(10L, "Spring Boot Java backend");
        index.addDocument(20L, "Java frontend");
        assertEquals(Set.of(10L), index.searchAllTerms("Spring Java"));
        assertTrue(index.searchAllTerms("Spring Python").isEmpty());
    }

    @Test
    void handlesBlankInput() {
        InvertedIndex index = new InvertedIndex();
        index.addDocument(1L, "Some content");
        assertTrue(index.search(" ").isEmpty());
        assertTrue(index.searchAllTerms(null).isEmpty());
    }
}
