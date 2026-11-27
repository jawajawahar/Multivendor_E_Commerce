package com.hashnate.marketplace.common.dsa;

import java.util.*;

/**
 * Data Structure: Prefix Tree (Trie)
 * Use-case: High-performance search-as-you-type and product catalog auto-complete.
 * Time Complexity:
 *   - Insertion: O(L) where L is query length
 *   - Search / Suggestions: O(P + S log K) where P is prefix length, S is matched sub-tree size
 */
public class AutocompleteTrie {

    private static class TrieNode {
        Map<Character, TrieNode> children = new HashMap<>();
        boolean isEndOfWord = false;
        int searchCount = 0;
        String fullTerm = null;
    }

    private final TrieNode root = new TrieNode();

    public synchronized void insert(String term, int weight) {
        if (term == null || term.trim().isEmpty()) {
            return;
        }
        term = term.trim().toLowerCase();
        TrieNode current = root;
        for (char ch : term.toCharArray()) {
            current = current.children.computeIfAbsent(ch, c -> new TrieNode());
        }
        current.isEndOfWord = true;
        current.searchCount += weight;
        current.fullTerm = term;
    }

    public List<String> suggest(String prefix, int limit) {
        if (prefix == null || prefix.trim().isEmpty()) {
            return Collections.emptyList();
        }
        prefix = prefix.trim().toLowerCase();
        TrieNode current = root;

        for (char ch : prefix.toCharArray()) {
            current = current.children.get(ch);
            if (current == null) {
                return Collections.emptyList();
            }
        }

        // Priority Queue (Min-Heap) for top weighted terms
        PriorityQueue<TrieNode> minHeap = new PriorityQueue<>(Comparator.comparingInt(a -> a.searchCount));
        collectAll(current, minHeap, limit);

        LinkedList<String> results = new LinkedList<>();
        while (!minHeap.isEmpty()) {
            results.addFirst(minHeap.poll().fullTerm);
        }
        return results;
    }

    private void collectAll(TrieNode node, PriorityQueue<TrieNode> minHeap, int limit) {
        if (node == null) return;
        if (node.isEndOfWord) {
            minHeap.offer(node);
            if (minHeap.size() > limit) {
                minHeap.poll();
            }
        }
        for (TrieNode child : node.children.values()) {
            collectAll(child, minHeap, limit);
        }
    }
}
