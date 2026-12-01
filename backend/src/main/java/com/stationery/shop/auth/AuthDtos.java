package com.stationery.shop.auth;

import com.stationery.shop.dto.UserDto;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Request/response cua nhom Auth. Thong diep loi tieng Viet co dau, FE hien thi truc tiep. */
public final class AuthDtos {

    private AuthDtos() {
    }

    /** Email: co ky tu @ va dau cham sau @ (giong regex FE). */
    public static final String EMAIL_REGEX = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$";
    /** SDT Viet Nam: bat dau bang 0, 10-11 chu so. De trong thi bo qua. */
    public static final String PHONE_REGEX = "^$|^0\\d{9,10}$";

    public record RegisterRequest(
            @NotBlank(message = "Vui lòng nhập họ tên") @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
            String fullName,
            @NotBlank(message = "Email không hợp lệ") @Size(max = 150, message = "Email tối đa 150 ký tự")
            @Pattern(regexp = EMAIL_REGEX, message = "Email không hợp lệ")
            String email,
            @Pattern(regexp = PHONE_REGEX, message = "Số điện thoại không hợp lệ")
            String phone,
            @NotBlank(message = "Mật khẩu tối thiểu 6 ký tự") @Size(min = 6, max = 72, message = "Mật khẩu từ 6 đến 72 ký tự")
            String password) {
    }

    public record ForgotPasswordRequest(
            @NotBlank(message = "Vui lòng nhập email")
            @Pattern(regexp = EMAIL_REGEX, message = "Email không hợp lệ")
            String email) {
    }

    public record ResetPasswordRequest(
            @NotBlank(message = "Liên kết không hợp lệ")
            String token,
            @NotBlank(message = "Mật khẩu tối thiểu 6 ký tự")
            @Size(min = 6, max = 72, message = "Mật khẩu từ 6 đến 72 ký tự")
            String password) {
    }

    public record LoginRequest(
            @NotBlank(message = "Vui lòng nhập email") String email,
            @NotBlank(message = "Vui lòng nhập mật khẩu") String password) {
    }

    public record UpdateProfileRequest(
            @NotBlank(message = "Vui lòng nhập họ tên") @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
            String fullName,
            @NotBlank(message = "Email không hợp lệ") @Size(max = 150, message = "Email tối đa 150 ký tự")
            @Pattern(regexp = EMAIL_REGEX, message = "Email không hợp lệ")
            String email,
            @Pattern(regexp = PHONE_REGEX, message = "Số điện thoại không hợp lệ")
            String phone,
            @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
            String address) {
    }

    /** Dung chung cho register/login/me: { "user": {...} }. */
    public record UserResponse(UserDto user) {
    }
}
