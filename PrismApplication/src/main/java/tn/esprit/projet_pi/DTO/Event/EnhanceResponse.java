package tn.esprit.projet_pi.DTO.Event;

public class EnhanceResponse {
    private String original;
    private String enhanced;
    // constructor, getters & setters
    public EnhanceResponse(String original, String enhanced) {
        this.original = original;
        this.enhanced = enhanced;
    }
    public String getOriginal() { return original; }
    public String getEnhanced() { return enhanced; }
}

