package tn.esprit.projet_pi.Config.MaraneConfig;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    private final ApplicationUploadPaths applicationUploadPaths;

    public WebMvcConfig(ApplicationUploadPaths applicationUploadPaths) {
        this.applicationUploadPaths = applicationUploadPaths;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(applicationUploadPaths.getPublicResourceUriPrefix());
    }
}