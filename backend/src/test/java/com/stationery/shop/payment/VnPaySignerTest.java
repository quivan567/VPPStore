package com.stationery.shop.payment;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Khong can DB: kiem tra thuat toan ky/kiem chu ky VNPay. */
class VnPaySignerTest {

    private static final String SECRET = "TESTSECRETKEY123";

    @Test
    void canonicalQuerySortsAndEncodes() {
        Map<String, String> p = new HashMap<>();
        p.put("vnp_OrderInfo", "Thanh toan don hang VPP-1");
        p.put("vnp_Amount", "12500000");
        p.put("vnp_Empty", "");
        assertEquals("vnp_Amount=12500000&vnp_OrderInfo=Thanh+toan+don+hang+VPP-1", VnPaySigner.canonicalQuery(p));
    }

    @Test
    void hmacMatchesKnownValue() {
        // HMAC-SHA512("key", "The quick brown fox jumps over the lazy dog") - vector chuan
        assertEquals("b42af09057bac1e2d41708e48a902e09b5ff7f12ab428a4fe86653c73dd248fb"
                        + "82f948a549f7b791a5b41915ee4d1ec3935357e4e2317250d0372afa2ebeeb3a",
                VnPaySigner.hmacSha512("key", "The quick brown fox jumps over the lazy dog"));
    }

    @Test
    void verifyAcceptsOwnSignatureAndRejectsTampering() {
        Map<String, String> p = new HashMap<>();
        p.put("vnp_Amount", "12500000");
        p.put("vnp_TxnRef", "1732860000000000012");
        p.put("vnp_ResponseCode", "00");
        p.put("vnp_OrderInfo", "Thanh toan don hang VPP-20261129-0012");
        p.put("vnp_SecureHash", VnPaySigner.hmacSha512(SECRET, VnPaySigner.canonicalQuery(p)).toUpperCase());
        p.put("vnp_SecureHashType", "HmacSHA512");
        assertTrue(VnPaySigner.verify(SECRET, p));

        p.put("vnp_Amount", "100");
        assertFalse(VnPaySigner.verify(SECRET, p));
    }

    @Test
    void amountIsInHundredthsOfDong() {
        assertEquals("12500000", VnPayService.toVnpAmount(new BigDecimal("125000")));
    }
}
