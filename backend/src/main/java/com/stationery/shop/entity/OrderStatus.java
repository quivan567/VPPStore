package com.stationery.shop.entity;

/** Trang thai don hang (khop voi frontend: src/utils/constants.js). */
public enum OrderStatus {
    PENDING,    // Cho xac nhan
    CONFIRMED,  // Da xac nhan
    SHIPPING,   // Dang giao
    COMPLETED,  // Da hoan thanh
    CANCELLED   // Da huy
}
