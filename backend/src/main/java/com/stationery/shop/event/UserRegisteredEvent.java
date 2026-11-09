package com.stationery.shop.event;

/**
 * Phat ra sau khi dang ky THANH CONG (da luu DB). mail/MailListener lang nghe va gui email chao mung (@Async,
 * sau khi commit). Dung su kien (thay vi goi truc tiep) de dang ky khong bi loi/cham khi gui mail that bai.
 */
public record UserRegisteredEvent(Long userId, String email, String fullName) {
}
