package com.stationery.shop.payment;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;
import java.util.StringJoiner;
import java.util.TreeMap;

/**
 * Ky / kiem tra chu ky VNPay (phien ban 2.1.0) theo dung code mau cua VNPay:
 * sap xep tham so theo ten, URL-encode gia tri (US-ASCII, dau cach -> '+'), noi bang '&',
 * roi HMAC-SHA512 voi hashSecret (hex chu thuong).
 */
final class VnPaySigner {

    private VnPaySigner() {
    }

    /** Chuoi "k1=v1&k2=v2..." (da sap xep, bo gia tri rong) - vua la du lieu ky vua la query string. */
    static String canonicalQuery(Map<String, String> params) {
        StringJoiner sj = new StringJoiner("&");
        new TreeMap<>(params).forEach((k, v) -> {
            if (v != null && !v.isEmpty()) {
                sj.add(encode(k) + "=" + encode(v));
            }
        });
        return sj.toString();
    }

    static String hmacSha512(String secret, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Không ký được dữ liệu VNPay", e);
        }
    }

    /** Kiem tra chu ky tren tham so VNPay tra ve (bo vnp_SecureHash, vnp_SecureHashType va tham so khong phai vnp_). */
    static boolean verify(String secret, Map<String, String> params) {
        String received = params.get("vnp_SecureHash");
        if (received == null || received.isBlank()) {
            return false;
        }
        Map<String, String> fields = new TreeMap<>();
        params.forEach((k, v) -> {
            if (k.startsWith("vnp_") && !k.equals("vnp_SecureHash") && !k.equals("vnp_SecureHashType")) {
                fields.put(k, v);
            }
        });
        String expected = hmacSha512(secret, canonicalQuery(fields));
        // So sanh thoi gian hang so, khong phan biet hoa thuong
        return MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII),
                received.toLowerCase().getBytes(StandardCharsets.US_ASCII));
    }

    private static String encode(String s) {
        return URLEncoder.encode(s, StandardCharsets.US_ASCII);
    }
}
