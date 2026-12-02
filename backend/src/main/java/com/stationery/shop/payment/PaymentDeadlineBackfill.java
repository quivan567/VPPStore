package com.stationery.shop.payment;

import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.PaymentMethod;
import com.stationery.shop.entity.PaymentStatus;
import com.stationery.shop.repository.OrderRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class PaymentDeadlineBackfill implements ApplicationRunner {
    private final OrderRepository orders;

    public PaymentDeadlineBackfill(OrderRepository orders) {
        this.orders = orders;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String method = PaymentMethod.VNPAY.name();
        PaymentStatus unpaid = PaymentStatus.UNPAID;
        OrderStatus pending = OrderStatus.PENDING;
        for (var order : orders.findByPaymentMethodAndPaymentStatusAndOrderStatusAndPaymentDeadlineIsNull(method, unpaid, pending)) {
            orders.setLegacyPaymentDeadline(order.getId(), VnPayProperties.legacyPaymentDeadline(order), method, unpaid, pending);
        }
    }
}
