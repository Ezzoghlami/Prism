package tn.esprit.projet_pi.Config.mohamedConfig;

import io.netty.channel.ChannelOption;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.web.reactive.function.client.ExchangeStrategies;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.netty.http.client.HttpClient;

import java.time.Duration;

/**
 * HTTP client used only to call the Python RAG microservice (Strategy A).
 */
@Configuration
public class RagWebClientConfig {

    public static final String RAG_WEB_CLIENT = "ragWebClient";

    @Bean
    @Qualifier(RAG_WEB_CLIENT)
    public WebClient ragWebClient(RagProperties ragProperties) {
        HttpClient reactorHttpClient = HttpClient.create()
                .responseTimeout(Duration.ofMillis(ragProperties.getReadTimeoutMs()))
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, ragProperties.getConnectTimeoutMs());

        ExchangeStrategies strategies = ExchangeStrategies.builder()
                .codecs(c -> c.defaultCodecs().maxInMemorySize(16 * 1024 * 1024))
                .build();

        return WebClient.builder()
                .baseUrl(ragProperties.getBaseUrl())
                .exchangeStrategies(strategies)
                .clientConnector(new ReactorClientHttpConnector(reactorHttpClient))
                .build();
    }
}
