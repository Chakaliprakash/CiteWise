package com.citewise.retrieval.dsa;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class TopKSelectorTest {
    @Test
    void returnsHighestKInDescendingOrder() {
        TopKSelector selector = new TopKSelector();
        List<Bm25Ranker.Scored<String>> values = List.of(
                new Bm25Ranker.Scored<>("a", 1.0),
                new Bm25Ranker.Scored<>("b", 4.0),
                new Bm25Ranker.Scored<>("c", 2.0)
        );
        var result = selector.select(values, 2);
        assertEquals(List.of("b", "c"), result.stream().map(Bm25Ranker.Scored::item).toList());
    }
}
