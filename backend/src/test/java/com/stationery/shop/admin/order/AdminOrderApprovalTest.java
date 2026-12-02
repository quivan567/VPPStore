package com.stationery.shop.admin.order;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.OrderStatusLog;
import com.stationery.shop.entity.PaymentMethod;
import com.stationery.shop.entity.PaymentStatus;
import com.stationery.shop.entity.User;
import com.stationery.shop.notification.NotificationService;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.OrderStatusLogRepository;
import com.stationery.shop.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminOrderApprovalTest {

    @Mock OrderRepository orders;
    @Mock OrderStatusLogRepository logs;
    @Mock ProductRepository products;
    @Mock CurrentUser currentUser;
    @Mock NotificationService notifications;
    @Mock CouponService coupons;

    private AdminOrderService service;

    @BeforeEach
    void setUp() {
        service = new AdminOrderService(orders, logs, products, currentUser, notifications, coupons);
    }

    @ParameterizedTest
    @CsvSource({"VNPAY, PAID", "COD, UNPAID"})
    void approvalMovesOrderToPreparationAndNotifiesCustomer(PaymentMethod method, PaymentStatus payment) {
        Order order = pendingOrder(method, payment);
        User admin = new User();
        when(currentUser.requireEntity()).thenReturn(admin);

        var result = service.updateStatus(order.getId(),
                new AdminOrderDtos.StatusUpdateRequest(OrderStatus.CONFIRMED, "Đã kiểm tra tồn kho", null));

        assertEquals(OrderStatus.CONFIRMED, result.orderStatus());
        assertEquals(payment, result.paymentStatus());
        var log = ArgumentCaptor.forClass(OrderStatusLog.class);
        verify(logs).save(log.capture());
        assertSame(admin, log.getValue().getChangedBy());
        assertEquals(OrderStatus.PENDING, log.getValue().getFromStatus());
        assertEquals(OrderStatus.CONFIRMED, log.getValue().getToStatus());
        verify(notifications).notifyOrderStatus(order, OrderStatus.CONFIRMED, null);
    }

    @Test
    void unpaidOnlineOrderCannotBeApproved() {
        Order order = pendingOrder(PaymentMethod.VNPAY, PaymentStatus.UNPAID);

        ApiException error = assertThrows(ApiException.class, () -> service.updateStatus(order.getId(),
                new AdminOrderDtos.StatusUpdateRequest(OrderStatus.CONFIRMED, null, null)));

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatus());
        assertEquals(OrderStatus.PENDING, order.getOrderStatus());
        verifyNoInteractions(logs, notifications);
    }

    @Test
    void paidOnlineOrderCannotSkipApproval() {
        Order order = pendingOrder(PaymentMethod.VNPAY, PaymentStatus.PAID);

        ApiException error = assertThrows(ApiException.class, () -> service.updateStatus(order.getId(),
                new AdminOrderDtos.StatusUpdateRequest(OrderStatus.SHIPPING, null, null)));

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatus());
        assertEquals(OrderStatus.PENDING, order.getOrderStatus());
        verifyNoInteractions(logs, notifications);
    }

    private Order pendingOrder(PaymentMethod method, PaymentStatus payment) {
        Order order = new Order();
        order.setId(7L);
        order.setUser(new User());
        order.setPaymentMethod(method.name());
        order.setPaymentStatus(payment);
        when(orders.findForUpdateById(7L)).thenReturn(Optional.of(order));
        when(orders.findDetailById(7L)).thenReturn(Optional.of(order));
        return order;
    }
}
