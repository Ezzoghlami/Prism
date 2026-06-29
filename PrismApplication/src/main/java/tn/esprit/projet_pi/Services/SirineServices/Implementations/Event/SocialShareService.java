package tn.esprit.projet_pi.Services.SirineServices.Implementations.Event;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.Event.Event;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

@Service
public class SocialShareService {

    @Value("${app.base-url}")
    private String baseUrl; // e.g. https://yourdomain.com

    public Map<String, String> generateShareLinks(Event event) {
        String eventUrl = baseUrl + "/events/view/" + event.getIdEvent();
        String encodedUrl = encode(eventUrl);
        String encodedText = encode("🎉 " + event.getTitle() + " - " + event.getDescription());
        String encodedTitle = encode(event.getTitle());

        Map<String, String> links = new HashMap<>();

        // Facebook - Note: quote is sometimes ignored but worth including
        links.put("facebook",
                "https://www.facebook.com/sharer/sharer.php?u=" + encodedUrl + "&quote=" + encodedText
        );

        links.put("messenger",
                "https://www.facebook.com/dialog/send?link=" + encodedUrl + "&app_id=1217983441585145&redirect_uri=" + encodedUrl
        );

        // LinkedIn - Legacy parameters sometimes still work for pre-filling
        links.put("linkedin",
                "https://www.linkedin.com/shareArticle?mini=true&url=" + encodedUrl + "&title=" + encodedTitle + "&summary=" + encodedText
        );

        // WhatsApp - Fully supports text pre-filling
        links.put("whatsapp",
                "https://api.whatsapp.com/send?text=" + encodedText + "%20" + encodedUrl
        );


        links.put("copy", eventUrl);

        return links;
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}