package com.hashnate.marketplace.order;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.ComponentScan;

@SpringBootApplication
@EnableDiscoveryClient
@EnableFeignClients
@ComponentScan(basePackages = {
        "com.hashnate.marketplace.common",
        "com.hashnate.marketplace.order"
})
public class OrderFulfilmentApplication {
    public static void main(String[] args) {
        SpringApplication.run(OrderFulfilmentApplication.class, args);
    }
}
