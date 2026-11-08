package com.stationery.shop.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/** Bat @Async: gui email chay o luong rieng de dang ky/dat hang khong bi cham hay loi khi SMTP cham. */
@Configuration
@EnableAsync
public class AsyncConfig {
}
