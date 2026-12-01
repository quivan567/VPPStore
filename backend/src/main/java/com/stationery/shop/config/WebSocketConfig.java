package com.stationery.shop.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.server.support.HttpSessionHandshakeInterceptor;

import java.util.List;

/**
 * STOMP over SockJS tai /ws. Auth bang HttpSession (cookie JSESSIONID) qua handshake +
 * {@link WebSocketAuthChannelInterceptor}. Hang doi rieng cua user: /user/queue/notifications
 * (tuong duong room customer:{userId}, khong tin userId tu client).
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final List<String> allowedOrigins;
    private final WebSocketAuthChannelInterceptor authInterceptor;
    private final WebSocketSecurityHandshakeHandler handshakeHandler;

    public WebSocketConfig(@Value("${app.cors.allowed-origins}") List<String> allowedOrigins,
                           WebSocketAuthChannelInterceptor authInterceptor,
                           WebSocketSecurityHandshakeHandler handshakeHandler) {
        this.allowedOrigins = allowedOrigins;
        this.authInterceptor = authInterceptor;
        this.handshakeHandler = handshakeHandler;
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/queue", "/topic");
        registry.setApplicationDestinationPrefixes("/app");
        registry.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                // Copy HttpSession vao WebSocket session de interceptor doc SecurityContext
                .addInterceptors(new HttpSessionHandshakeInterceptor())
                .setHandshakeHandler(handshakeHandler)
                .setAllowedOrigins(allowedOrigins.toArray(String[]::new))
                .withSockJS();
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(authInterceptor);
    }
}
