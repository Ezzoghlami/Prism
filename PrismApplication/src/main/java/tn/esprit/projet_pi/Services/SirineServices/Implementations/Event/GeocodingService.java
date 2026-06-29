package tn.esprit.projet_pi.Services.SirineServices.Implementations.Event;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import org.json.JSONArray;
import org.json.JSONObject;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.Event.GeocodingResult;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@Service
public class GeocodingService {

    private final OkHttpClient client = new OkHttpClient();

    public List<GeocodingResult> geocode(String address) throws Exception {
        String encodedAddress = URLEncoder.encode(address, StandardCharsets.UTF_8);
        String url = "https://nominatim.openstreetmap.org/search?q="
                + encodedAddress + "&format=json&limit=5";

        Request request = new Request.Builder()
                .url(url)
                .header("User-Agent", "MySpringBootApp/1.0")  // required by Nominatim!
                .build();

        try (Response response = client.newCall(request).execute()) {
            String body = response.body().string();
            JSONArray results = new JSONArray(body);
            List<GeocodingResult> list = new ArrayList<>();

            for (int i = 0; i < results.length(); i++) {
                JSONObject obj = results.getJSONObject(i);
                list.add(new GeocodingResult(
                        obj.getString("display_name"),
                        obj.getString("lat"),
                        obj.getString("lon")
                ));
            }
            return list;
        }
    }

    public GeocodingResult reverseGeocode(double lat, double lon) throws Exception {
        String url = "https://nominatim.openstreetmap.org/reverse?lat=" + lat
                + "&lon=" + lon + "&format=json";

        Request request = new Request.Builder()
                .url(url)
                .header("User-Agent", "MySpringBootApp/1.0")
                .build();

        try (Response response = client.newCall(request).execute()) {
            String body = response.body().string();
            JSONObject obj = new JSONObject(body);
            return new GeocodingResult(
                    obj.getString("display_name"),
                    String.valueOf(lat),
                    String.valueOf(lon)
            );
        }
    }
}