package com.citewise.retrieval.dsa;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class Bm25RankerTest {
    private final Bm25Ranker ranker = new Bm25Ranker();

    @Test
    void ranksRelevantTextAboveUnrelatedText() {
        List<String> corpus = List.of(
                "Java Spring Boot backend service",
                "Cooking recipes and ingredients",
                "Spring Boot Java REST API development"
        );
        var results = ranker.rank(corpus, "Java Spring Boot", text -> text, 3);
        assertEquals(2, results.get(0).item().contains("Java"));
        assertTrue(results.get(0).score() > results.get(1).score());
        assertTrue(results.stream().noneMatch(result -> result.item().startsWith("Cooking")));
    }

    @Test
    void returnsEmptyForBlankQuery() {
        assertTrue(ranker.rank(List.of("some text"), " ", text -> text, 5).isEmpty());
    }
}
