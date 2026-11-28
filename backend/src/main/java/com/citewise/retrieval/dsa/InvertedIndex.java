package com.citewise.retrieval.dsa;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** Thread-safe in-memory inverted index mapping normalized terms to chunk IDs. */
public class InvertedIndex {
    private final Map<String, Set<Long>> postings = new ConcurrentHashMap<>();

    public void addDocument(long chunkId, String content) {
        for (String term : tokenize(content)) {
            postings.computeIfAbsent(term, ignored -> ConcurrentHashMap.newKeySet()).add(chunkId);
        }
    }

    /** OR search: returns chunks containing at least one query term. */
    public Set<Long> search(String query) {
        Set<Long> result = new HashSet<>();
        for (String term : tokenize(query)) {
            result.addAll(postings.getOrDefault(term, Set.of()));
        }
        return result;
    }

    /** AND search: returns chunks containing every query term. */
    public Set<Long> searchAllTerms(String query) {
        List<String> terms = tokenize(query);
        if (terms.isEmpty()) return Set.of();
        Set<Long> result = null;
        for (String term : terms) {
            Set<Long> matches = postings.getOrDefault(term, Set.of());
            if (result == null) result = new HashSet<>(matches);
            else result.retainAll(matches);
            if (result.isEmpty()) return Set.of();
        }
        return result == null ? Set.of() : result;
    }

    private List<String> tokenize(String text) {
        if (text == null || text.isBlank()) return List.of();
        return Arrays.stream(text.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+"))
                .filter(token -> !token.isBlank()).toList();
    }

    public int termCount() { return postings.size(); }
    public void clear() { postings.clear(); }
}
