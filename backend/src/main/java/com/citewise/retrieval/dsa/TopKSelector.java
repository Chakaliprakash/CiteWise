package com.citewise.retrieval.dsa;

import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;

/** Keeps only the K highest-scoring candidates using a min-heap. */
public class TopKSelector {
    public <T> List<Bm25Ranker.Scored<T>> select(List<Bm25Ranker.Scored<T>> candidates, int k) {
        if (candidates == null || candidates.isEmpty() || k <= 0) return List.of();
        Comparator<Bm25Ranker.Scored<T>> byScore = Comparator.comparingDouble(item -> item.score());
        PriorityQueue<Bm25Ranker.Scored<T>> heap = new PriorityQueue<>(byScore);
        for (Bm25Ranker.Scored<T> candidate : candidates) {
            if (heap.size() < k) heap.offer(candidate);
            else if (candidate.score() > heap.peek().score()) {
                heap.poll();
                heap.offer(candidate);
            }
        }
        return heap.stream().sorted(byScore.reversed()).toList();
    }
}
