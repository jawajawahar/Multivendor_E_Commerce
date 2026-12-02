package com.hashnate.marketplace.product.config;

import com.hashnate.marketplace.product.repository.CategoryRepository;
import com.hashnate.marketplace.product.service.CategoryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Populates an initial marketplace category taxonomy when the database starts empty,
 * so fresh environments have persisted categories without relying on frontend fallbacks.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class CategoryDataInitializer implements ApplicationRunner {

    private record SeedCategory(String name, String description) {}

    private static final List<SeedCategory> DEFAULT_CATEGORIES = List.of(
            new SeedCategory("Audio & Headphones", "Headphones, earbuds, studio monitors, and speakers"),
            new SeedCategory("Cameras & Optics", "Mirrorless cameras, lenses, security cameras, and optics"),
            new SeedCategory("Computers & Laptops", "Laptops, desktops, monitors, and peripherals"),
            new SeedCategory("Electronic Accessories", "Cables, chargers, power banks, memory cards, and mounts"),
            new SeedCategory("Gaming & Consoles", "Consoles, controllers, gaming gear, and accessories"),
            new SeedCategory("Home & Living", "Smart home devices, lighting, and everyday essentials"),
            new SeedCategory("Smartphones & Tablets", "Mobile phones, tablets, and e-readers"),
            new SeedCategory("Watches & Wearables", "Smartwatches, fitness trackers, and wearable tech")
    );

    private final CategoryRepository categoryRepository;
    private final CategoryService categoryService;

    @Override
    public void run(ApplicationArguments args) {
        if (categoryRepository.count() > 0) {
            return;
        }
        log.info("No categories found in database; initializing default catalog categories...");
        for (SeedCategory item : DEFAULT_CATEGORIES) {
            try {
                categoryService.createCategory(item.name(), item.description(), true);
            } catch (Exception ex) {
                log.warn("Skipped initial category '{}': {}", item.name(), ex.getMessage());
            }
        }
    }
}
