package com.hashnate.marketplace.common.dsa;

import java.util.*;

/**
 * Data Structure / Algorithm: Top-K Frequent Tracker using Min-Heap (PriorityQueue)
 * Use-case: Real-time tracking of top-selling products, top-performing vendors,
 *           and most popular categories without sorting full database tables.
 * Time Complexity:
 *   - track(item, count): O(log K)
 *   - getTopK(): O(K log K)
 * Space Complexity: O(K + U) where U is unique tracked elements.
 */
public class TopKTracker<T> {

    public static class RankedItem<T> {
        private final T item;
        private final long score;

        public RankedItem(T item, long score) {
            this.item = item;
            this.score = score;
        }

        public T getItem() {
            return item;
        }

        public long getScore() {
            return score;
        }
    }

    private final int k;
    private final Map<T, Long> frequencyMap = new HashMap<>();

    public TopKTracker(int k) {
        if (k <= 0) {
            throw new IllegalArgumentException("K must be positive");
        }
        this.k = k;
    }

    public synchronized void record(T item, long count) {
        frequencyMap.put(item, frequencyMap.getOrDefault(item, 0L) + count);
    }

    public synchronized List<RankedItem<T>> getTopK() {
        PriorityQueue<RankedItem<T>> minHeap = new PriorityQueue<>(
                Comparator.comparingLong(RankedItem::getScore)
        );

        for (Map.Entry<T, Long> entry : frequencyMap.entrySet()) {
            RankedItem<T> ranked = new RankedItem<>(entry.getKey(), entry.getValue());
            if (minHeap.size() < k) {
                minHeap.offer(ranked);
            } else if (ranked.getScore() > minHeap.peek().getScore()) {
                minHeap.poll();
                minHeap.offer(ranked);
            }
        }

        LinkedList<RankedItem<T>> result = new LinkedList<>();
        while (!minHeap.isEmpty()) {
            result.addFirst(minHeap.poll());
        }
        return result;
    }

    public synchronized void reset() {
        frequencyMap.clear();
    }
}
