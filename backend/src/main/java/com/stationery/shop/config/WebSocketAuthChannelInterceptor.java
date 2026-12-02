package com.stationery.shop.config;

import com.stationery.shop.auth.AppUserDetails;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Chi cho phep STOMP CONNECT khi co phien dang nhap hop le (AppUserDetails trong HttpSession).
 * Gan Principal = email de convertAndSendToUser routing dung user.
 */
@Component
public class WebSocketAuthChannelInterceptor implements ChannelInterceptor {

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            Authentication auth = resolveAuthentication(accessor);
            if (auth == null || !(auth.getPrincipal() instanceof AppUserDetails)) {
                throw new AccessDeniedException("Vui lòng đăng nhập để nhận thông báo realtime");
            }
            accessor.setUser(auth);
        }

        if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            Authentication auth = accessor.getUser() instanceof Authentication a ? a : null;
            if (auth == null || !(auth.getPrincipal() instanceof AppUserDetails)) {
                throw new AccessDeniedException("Không có quyền đăng ký nhận thông báo");
            }
            String dest = accessor.getDestination();
            // Chi cho phep hang doi user cua chinh minh (Spring da prefix /user)
            if (dest != null && dest.startsWith("/topic/")) {
                throw new AccessDeniedException("Không được đăng ký topic công khai");
            }
        }

        return message;
    }

    private static Authentication resolveAuthentication(StompHeaderAccessor accessor) {
        Authentication fromContext = SecurityContextHolder.getContext().getAuthentication();
        if (fromContext != null && fromContext.isAuthenticated()
                && fromContext.getPrincipal() instanceof AppUserDetails) {
            return fromContext;
        }

        Map<String, Object> attrs = accessor.getSessionAttributes();
        if (attrs == null) {
            return null;
        }
        Object raw = attrs.get(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        if (raw instanceof SecurityContext ctx) {
            Authentication auth = ctx.getAuthentication();
            if (auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof AppUserDetails) {
                return auth;
            }
        }
        // Mot so container chi luu principal san
        Object principal = attrs.get("SPRING.SECURITY.PRINCIPAL");
        if (principal instanceof AppUserDetails details) {
            return new UsernamePasswordAuthenticationToken(details, null, details.getAuthorities());
        }
        return null;
    }
}
