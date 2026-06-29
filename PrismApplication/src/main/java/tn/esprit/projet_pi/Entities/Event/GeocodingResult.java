package tn.esprit.projet_pi.Entities.Event;

import com.fasterxml.jackson.annotation.JsonProperty;

public class GeocodingResult {
    @JsonProperty("display_name")
    private String displayName;

    private String lat;
    private String lon;

    // Constructors
    public GeocodingResult() {}
    public GeocodingResult(String displayName, String lat, String lon) {
        this.displayName = displayName;
        this.lat = lat;
        this.lon = lon;
    }

    // Getters & Setters
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public String getLat() { return lat; }
    public void setLat(String lat) { this.lat = lat; }
    public String getLon() { return lon; }
    public void setLon(String lon) { this.lon = lon; }
}