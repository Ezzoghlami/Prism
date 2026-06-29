package tn.esprit.projet_pi.Config.MaraneConfig;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class StoreWebSocketConfig implements WebSocketConfigurer {
    private final StoreAdminRealtimeWebSocketHandler realtimeHandler;

    public StoreWebSocketConfig(StoreAdminRealtimeWebSocketHandler realtimeHandler) {
        this.realtimeHandler = realtimeHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(realtimeHandler, "/ws-store-analytics-live")
                .setAllowedOriginPatterns("*");
    }
}
