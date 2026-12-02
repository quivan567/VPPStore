package com.stationery.shop.payment;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Bat doc cau hinh app.vnpay.* va @Scheduled (job tu huy don VNPay qua han). */
@Configuration
@EnableScheduling
@EnableConfigurationProperties(VnPayProperties.class)
public class PaymentConfiguration {
}
