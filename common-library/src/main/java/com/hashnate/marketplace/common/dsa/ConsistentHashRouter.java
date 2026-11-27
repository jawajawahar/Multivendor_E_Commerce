package com.hashnate.marketplace.common.dsa;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;

/**
 * Data Structure / Algorithm: Consistent Hashing Ring with Virtual Nodes
 * Use-case: Distributed load balancing across microservice instances, session affinity,
 *           and vendor cache shard partitioning.
 * Time Complexity:
 *   - Route lookup: O(log(V * N)) where V = virtual nodes per physical node, N = physical nodes
 *   - Node addition/removal: O(V log(V * N)) with minimal re-hash penalty.
 */
public class ConsistentHashRouter<T> {

    private final int numberOfReplicas;
    private final SortedMap<Long, T> circle = new TreeMap<>();

    public ConsistentHashRouter(int numberOfReplicas, Collection<T> nodes) {
        this.numberOfReplicas = numberOfReplicas;
        if (nodes != null) {
            for (T node : nodes) {
                addNode(node);
            }
        }
    }

    public synchronized void addNode(T node) {
        for (int i = 0; i < numberOfReplicas; i++) {
            circle.put(hash(node.toString() + "-VN-" + i), node);
        }
    }

    public synchronized void removeNode(T node) {
        for (int i = 0; i < numberOfReplicas; i++) {
            circle.remove(hash(node.toString() + "-VN-" + i));
        }
    }

    public synchronized T route(String key) {
        if (circle.isEmpty()) {
            return null;
        }
        long hash = hash(key);
        if (!circle.containsKey(hash)) {
            SortedMap<Long, T> tailMap = circle.tailMap(hash);
            hash = tailMap.isEmpty() ? circle.firstKey() : tailMap.firstKey();
        }
        return circle.get(hash);
    }

    public synchronized int getTotalVirtualNodes() {
        return circle.size();
    }

    private long hash(String key) {
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] digest = md.digest(key.getBytes(StandardCharsets.UTF_8));
            return ((long) (digest[3] & 0xFF) << 24)
                    | ((long) (digest[2] & 0xFF) << 16)
                    | ((long) (digest[1] & 0xFF) << 8)
                    | ((long) (digest[0] & 0xFF));
        } catch (NoSuchAlgorithmException e) {
            return key.hashCode() & 0xFFFFFFFFL;
        }
    }
}
