package com.hashnate.marketplace.seetu.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Ensures PostgreSQL enum CHECK constraints created by earlier Hibernate runs
 * are updated/dropped so PENDING_VERIFICATION, REJECTED, and BANK_TRANSFER can persist cleanly.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SeetuSchemaMigrator implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbcTemplate.execute("ALTER TABLE seetu_installments DROP CONSTRAINT IF EXISTS seetu_installments_status_check");
            jdbcTemplate.execute("ALTER TABLE seetu_installments DROP CONSTRAINT IF EXISTS seetu_installments_payment_method_check");
            jdbcTemplate.execute("ALTER TABLE seetu_installments ALTER COLUMN status TYPE varchar(32)");
            jdbcTemplate.execute("ALTER TABLE seetu_installments ALTER COLUMN payment_method TYPE varchar(32)");
        } catch (Exception ex) {
            log.warn("Schema migration notice for seetu_installments: {}", ex.getMessage());
        }
    }
}
