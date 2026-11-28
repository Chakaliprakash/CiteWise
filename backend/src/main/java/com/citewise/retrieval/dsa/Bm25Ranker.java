package com.citewise.retrieval.dsa;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** BM25 lexical relevance scorer over a collection of searchable chunks. */
public class Bm25Ranker {
    private static final double K1 = 1.5;
    private static final double B = 0.75;
    public record Scored<T>(T item, double score) {}

    public <T> List<Scored<T>> rank(List<T> corpus, String query, Function<T, String> textOf, int limit) {
        if (corpus == null || corpus.isEmpty() || query == null || query.isBlank() || limit <= 0) return List.of();
        List<List<String>> tokenized = corpus.stream().map(item -> tokenize(textOf.apply(item))).toList();
        double averageLength = tokenized.stream().mapToInt(List::size).average().orElse(0.0);
        if (averageLength == 0) return List.of();

        Map<String, Integer> documentFrequency = new HashMap<>();
        for (List<String> terms : tokenized) {
            for (String term : new HashSet<>(terms)) documentFrequency.merge(term, 1, Integer::sum);
        }
        List<String> queryTerms = tokenize(query);
        List<Scored<T>> scores = new ArrayList<>();

        for (int i = 0; i < corpus.size(); i++) {
            List<String> terms = tokenized.get(i);
            int length = terms.size();
            Map<String, Integer> frequencies = terms.stream()
                    .collect(Collectors.toMap(Function.identity(), ignored -> 1, Integer::sum));
            double score = 0.0;
            for (String term : queryTerms) {
                int tf = frequencies.getOrDefault(term, 0);
                if (tf == 0) continue;
                int df = documentFrequency.getOrDefault(term, 0);
                double idf = Math.log(1.0 + (corpus.size() - df + 0.5) / (df + 0.5));
                double denominator = tf + K1 * (1.0 - B + B * length / averageLength);
                score += idf * (tf * (K1 + 1.0)) / denominator;
            }
            if (score > 0.0) scores.add(new Scored<>(corpus.get(i), score));
        }
        return scores.stream().sorted(Comparator.comparingDouble((Scored<T> item) -> item.score()).reversed())
                .limit(limit).toList();
    }

    private List<String> tokenize(String text) {
        if (text == null || text.isBlank()) return List.of();
        return Arrays.stream(text.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+"))
                .filter(token -> !token.isBlank()).toList();
    }
}
