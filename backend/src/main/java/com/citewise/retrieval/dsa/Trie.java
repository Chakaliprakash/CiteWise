package com.citewise.retrieval.dsa;

import java.util.*;

/** Prefix trie for vocabulary autocomplete. */
public class Trie {
    private static class Node {
        private final Map<Character, Node> children = new TreeMap<>();
        private boolean word;
    }
    private final Node root = new Node();

    public void insert(String value) {
        if (value == null || value.isBlank()) return;
        Node node = root;
        for (char ch : value.toLowerCase(Locale.ROOT).toCharArray()) {
            if (!Character.isLetterOrDigit(ch)) return;
            node = node.children.computeIfAbsent(ch, ignored -> new Node());
        }
        node.word = true;
    }

    public List<String> suggest(String prefix, int limit) {
        if (prefix == null || prefix.isBlank() || limit <= 0) return List.of();
        String normalized = prefix.toLowerCase(Locale.ROOT);
        Node node = root;
        for (char ch : normalized.toCharArray()) {
            node = node.children.get(ch);
            if (node == null) return List.of();
        }
        List<String> result = new ArrayList<>();
        collect(node, new StringBuilder(normalized), result, limit);
        return result;
    }

    private void collect(Node node, StringBuilder current, List<String> result, int limit) {
        if (result.size() >= limit) return;
        if (node.word) result.add(current.toString());
        for (Map.Entry<Character, Node> entry : node.children.entrySet()) {
            if (result.size() >= limit) break;
            current.append(entry.getKey());
            collect(entry.getValue(), current, result, limit);
            current.setLength(current.length() - 1);
        }
    }
}
