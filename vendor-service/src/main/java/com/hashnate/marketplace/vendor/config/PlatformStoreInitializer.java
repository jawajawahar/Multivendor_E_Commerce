package com.hashnate.marketplace.vendor.config;

import com.hashnate.marketplace.vendor.service.VendorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * Ensures the marketplace has an active first-party Platform Official Store
 * so administrators can sell platform-owned inventory alongside third-party sellers.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PlatformStoreInitializer implements ApplicationRunner {

    private final VendorService vendorService;

    @Override
    public void run(ApplicationArguments args) {
        try {
            var store = vendorService.ensurePlatformStore(
                    1L,
                    "Hashnate Official",
                    "official@hashnate.com",
                    "Official direct store operated by Hashnate Marketplace."
            );
            log.info("Platform Official Store ready: '{}' (id={}, status={})",
                    store.getStoreName(), store.getId(), store.getStatus());
        } catch (Exception ex) {
            log.warn("Could not initialize Platform Official Store: {}", ex.getMessage());
        }
    }
}
