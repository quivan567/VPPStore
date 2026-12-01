package com.stationery.shop.config;

import org.springframework.http.server.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.support.DefaultHandshakeHandler;

import java.security.Principal;
import java.util.Map;

/**
 * Lay Principal tu request HTTP handshake (Security da xac thuc bang session cookie).
 * Dam bao STOMP user-destination /user/... map dung email dang nhap.
 */
@Component
public class WebSocketSecurityHandshakeHandler extends DefaultHandshakeHandler {

    @Override
    protected Principal determineUser(ServerHttpRequest request, WebSocketHandler wsHandler,
                                      Map<String, Object> attributes) {
        Principal principal = request.getPrincipal();
        return principal != null ? principal : super.determineUser(request, wsHandler, attributes);
    }
}
