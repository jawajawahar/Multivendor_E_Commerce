package com.hashnate.marketplace.common.query;

/**
 * Keyset / Cursor-based Pagination helper.
 * Solves standard SQL OFFSET performance penalty:
 * Traditional 'OFFSET 100000 LIMIT 20' scans 100,020 rows.
 * Keyset pagination uses indexed 'WHERE id < cursor ORDER BY id DESC LIMIT 20',
 * achieving constant O(log N) index seeking regardless of table depth.
 */
public class KeysetPageRequest {

    private final Long lastSeenId;
    private final int limit;
    private final boolean ascending;

    public KeysetPageRequest(Long lastSeenId, int limit, boolean ascending) {
        this.lastSeenId = lastSeenId;
        this.limit = limit > 0 && limit <= 100 ? limit : 20;
        this.ascending = ascending;
    }

    public static KeysetPageRequest of(Long lastSeenId, int limit) {
        return new KeysetPageRequest(lastSeenId, limit, false);
    }

    public static KeysetPageRequest firstPage(int limit) {
        return new KeysetPageRequest(null, limit, false);
    }

    public Long getLastSeenId() {
        return lastSeenId;
    }

    public int getLimit() {
        return limit;
    }

    public boolean isAscending() {
        return ascending;
    }
}
