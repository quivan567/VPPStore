package com.stationery.shop.tracking;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Mot su kien hanh vi nguoi dung (xem trang, tim kiem, them gio...) do Frontend gui len. */
@Entity
@Table(name = "tracking_events", indexes = {
        @Index(name = "idx_tracking_name_time", columnList = "event_name, created_at"),
        @Index(name = "idx_tracking_created", columnList = "created_at")
})
@Getter
@Setter
@NoArgsConstructor
public class TrackingEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_name", nullable = false, length = 50)
    private String eventName;

    /** Nhan dung de thong ke nhanh: ten san pham (view_product), tu khoa (search), duong dan da gop /:id (page_view). */
    @Column(length = 255)
    private String label;

    @Column(name = "page_path", nullable = false, length = 255)
    private String path;

    /** Du lieu kem theo, dang JSON (toi da 2000 ky tu). */
    @Column(length = 2000)
    private String props;

    @Column(name = "session_id", nullable = false, length = 64)
    private String sessionId;

    /** Lay tu phien dang nhap tren server, null = khach. Khong tin gia tri client gui. */
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
