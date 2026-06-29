package tn.esprit.projet_pi.Config.AdemConfig;

import lombok.AllArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import tn.esprit.projet_pi.Services.AdemServices.Implementations.CandidatureFileStorageService;


@Configuration
@AllArgsConstructor
public class WebMvcUploadConfig implements WebMvcConfigurer {

    private final CandidatureFileStorageService candidatureFileStorageService;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/files/candidatures/**")
                .addResourceLocations(candidatureFileStorageService.getResourceLocationUri());
    }
}
