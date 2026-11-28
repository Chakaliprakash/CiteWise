package com.citewise.retrieval.dsa;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class TrieTest {
    @Test
    void returnsWordsMatchingPrefixInSortedOrder() {
        Trie trie = new Trie();
        trie.insert("spring");
        trie.insert("springboot");
        trie.insert("sql");
        trie.insert("docker");
        assertEquals(List.of("spring", "springboot"), trie.suggest("spr", 5));
    }

    @Test
    void respectsLimitAndMissingPrefixes() {
        Trie trie = new Trie();
        trie.insert("java");
        trie.insert("javascript");
        assertEquals(1, trie.suggest("ja", 1).size());
        assertTrue(trie.suggest("xyz", 10).isEmpty());
    }
}
