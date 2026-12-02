package com.stationery.shop.config;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Bao mat: dang nhap bang HttpSession (cookie JSESSIONID), mat khau BCrypt, phan quyen theo vai tro.
 * <ul>
 *   <li>/api/admin/** : chi ADMIN</li>
 *   <li>/api/users/me, /api/orders/**, /api/notifications/**, /ws/**, /api/auth/me, /api/payments/vnpay/create : phai dang nhap</li>
 *   <li>/api/payments/vnpay/return|ipn : cong khai (du lieu duoc kiem chu ky HMAC)</li>
 *   <li>con lai (/api/auth/login|register|logout, san pham, gio hang, chatbot, tracking...): cong khai;
 *       gio hang tu dong gan voi tai khoan neu da dang nhap</li>
 * </ul>
 * Loi tra ve JSON { "message": "..." }: 401 chua dang nhap, 403 khong du quyen.
 * CSRF tat vi API dung cookie SameSite=Lax + CORS chi cho phep origin cua frontend (app.cors.allowed-origins).
 */
@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, SecurityContextRepository contextRepository) {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable) // dung endpoint /api/auth/logout tu viet
                .requestCache(AbstractHttpConfigurer::disable) // API khong can nho URL cu -> khong tao session cho request 401
                .securityContext(c -> c.securityContextRepository(contextRepository))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/error").permitAll()
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/users/me", "/api/users/me/avatar", "/api/orders/**", "/api/notifications/**",
                                "/api/coupons/**", "/api/auth/me", "/api/cart/**",
                                "/api/payments/vnpay/create").authenticated()
                        // SockJS handshake: can session dang nhap (cookie JSESSIONID)
                        .requestMatchers("/ws/**").authenticated()
                        .anyRequest().permitAll())
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) ->
                                writeError(res, HttpServletResponse.SC_UNAUTHORIZED, "Vui lòng đăng nhập để tiếp tục"))
                        .accessDeniedHandler((req, res, ex) ->
                                writeError(res, HttpServletResponse.SC_FORBIDDEN, "Bạn không có quyền thực hiện thao tác này")));
        return http.build();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(); // doc duoc hash $2a/$2b/$2y trong database/seed.sql
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(@Value("${app.cors.allowed-origins}") List<String> origins) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true); // de cookie Session hoat dong khi FE goi truc tiep (khong qua proxy Vite)
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        source.registerCorsConfiguration("/ws/**", config);
        return source;
    }

    private static void writeError(HttpServletResponse res, int status, String message)
            throws java.io.IOException {
        res.setStatus(status);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding(StandardCharsets.UTF_8.name());
        res.getWriter().write("{\"message\":\"" + message + "\"}");
    }
}
