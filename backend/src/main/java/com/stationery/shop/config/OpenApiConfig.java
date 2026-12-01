package com.stationery.shop.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Swagger UI: http://localhost:8080/swagger-ui.html */
@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI vppOpenApi() {
        return new OpenAPI().info(new Info()
                .title("VPP Store API")
                .version("1.0")
                .description("""
                        API cửa hàng văn phòng phẩm.
                        Đăng nhập: POST /api/auth/login (cookie JSESSIONID).
                        /api/admin/** chỉ role ADMIN.
                        Thiếu GEMINI_API_KEY, mail hoặc VNPay thì các chức năng đó tắt, phần còn lại vẫn chạy.
                        """));
    }
}
