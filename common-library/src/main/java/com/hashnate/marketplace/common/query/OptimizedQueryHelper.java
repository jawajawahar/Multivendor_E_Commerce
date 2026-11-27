package com.hashnate.marketplace.common.query;

/**
 * Constants and query execution guidelines for High-Performance Hibernate & JPA Queries.
 */
public final class OptimizedQueryHelper {

    private OptimizedQueryHelper() {}

    /**
     * Disables Hibernate dirty checking snapshot generation.
     * Reduces query execution latency and heap allocations by ~40-50% for catalog reads.
     */
    public static final String HINT_READ_ONLY = "org.hibernate.readOnly";

    /**
     * Sets JDBC fetch size to optimize network round-trips for large batches.
     */
    public static final String HINT_FETCH_SIZE = "org.hibernate.fetchSize";

    /**
     * Entity graph hint for dynamic eager joining to eliminate N+1 select bottlenecks.
     */
    public static final String HINT_LOAD_GRAPH = "jakarta.persistence.loadgraph";
    public static final String HINT_FETCH_GRAPH = "jakarta.persistence.fetchgraph";

    /**
     * Cacheable hint for L2 cache.
     */
    public static final String HINT_CACHEABLE = "org.hibernate.cacheable";
}
