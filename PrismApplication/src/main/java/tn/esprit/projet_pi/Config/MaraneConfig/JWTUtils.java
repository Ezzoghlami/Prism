package tn.esprit.projet_pi.Config.MaraneConfig;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import tn.esprit.projet_pi.Entities.AdemEntities.Entreprise;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;

import javax.crypto.SecretKey;
import java.util.Date;

@Component
public class JWTUtils {
    @Value("${jwt.secret}")
    private String jwtSecret;

    @Value("${jwt.expiration-ms}")
    private int jwtExpirationMs;
    // ✅ Clé externalisée dans application.properties — jamais hardcodée
    private final SecretKey SECRET_KEY;

    // ✅ Durées configurables
    private final long EXPIRATION_MS;
    private final long PENDING_EXPIRATION;

    public JWTUtils(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration-ms:86400000}") long expirationMs,
            @Value("${jwt.pending-expiration-ms:900000}") long pendingExpiration) {
        // ✅ Clé d'au moins 256 bits obligatoire pour HMAC-SHA256
        if (secret == null || secret.getBytes().length < 32) {
            throw new IllegalArgumentException("JWT secret must be at least 32 characters");
        }
        this.SECRET_KEY = Keys.hmacShaKeyFor(secret.getBytes());
        this.EXPIRATION_MS = expirationMs;
        this.PENDING_EXPIRATION = pendingExpiration;
    }

    // ─── Génération ──────────────────────────────────────────────────────────

    public String generateToken(User user) {
        return Jwts.builder()
                .setSubject(user.getEmail())
                .claim("role", user.getRole() != null ? user.getRole().name() : "ETUDIANT")
                .claim("statut", user.getStatut() != null ? user.getStatut().name() : "PENDING")
                .claim("id", user.getId() != null ? user.getId() : 0L)
                .claim("nom", user.getNom() != null ? user.getNom() : "")
                .claim("prenom", user.getPrenom() != null ? user.getPrenom() : "")
                .claim("pending", false) // ✅ explicitement false pour éviter toute confusion
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + EXPIRATION_MS))
                .signWith(SECRET_KEY)
                .compact();
    }

    public String generatePendingToken(User user) {
        return Jwts.builder()
                .setSubject(user.getEmail())
                .claim("pending", true)
                .claim("nom", user.getNom() != null ? user.getNom() : "")
                .claim("prenom", user.getPrenom() != null ? user.getPrenom() : "")
                .claim("statut", "PENDING")
                // ✅ PAS de claim "role" dans un pending token → impossible à exploiter
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + PENDING_EXPIRATION))
                .signWith(SECRET_KEY)
                .compact();
    }

    // ─── Validation ──────────────────────────────────────────────────────────

    /**
     * Validation complète : signature + expiration + cohérence avec UserDetails
     * À appeler dans JwtAuthFilter AVANT d'authentifier
     */
    public boolean isTokenValid(String token, UserDetails userDetails) {
        try {
            String email = extractEmail(token);
            return email != null
                    && email.equals(userDetails.getUsername())
                    && !isTokenExpired(token)
                    && !isPendingToken(token); // ✅ un pending token ne doit jamais authentifier
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    /**
     * Validation simple sans UserDetails (pour les cas internes)
     */
    public boolean isValid(String token) {
        try {
            return !isTokenExpired(token);
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    public boolean isPendingToken(String token) {
        try {
            Claims claims = getClaims(token).getBody();
            return Boolean.TRUE.equals(claims.get("pending", Boolean.class));
        } catch (JwtException e) {
            return false; // ✅ token invalide → pas pending → on laisse le filtre gérer
        }
    }

    public boolean isTokenExpired(String token) {
        return getClaims(token).getBody().getExpiration().before(new Date());
    }

    // ─── Extraction ──────────────────────────────────────────────────────────

    public String extractEmail(String token) {
        return getClaims(token).getBody().getSubject();
    }

    public String extractRole(String token) {
        return getClaims(token).getBody().get("role", String.class);
    }

    public String extractStatut(String token) {
        return getClaims(token).getBody().get("statut", String.class);
    }

    public Long extractId(String token) {
        Object id = getClaims(token).getBody().get("id");
        if (id instanceof Integer i)
            return i.longValue();
        if (id instanceof Long l)
            return l;
        return null;
    }

    // ─── Interne ─────────────────────────────────────────────────────────────

    private Jws<Claims> getClaims(String token) {
        // ✅ Lance JwtException si token invalide/expiré/tampered — interceptée
        // proprement par le filtre
        return Jwts.parserBuilder()
                .setSigningKey(SECRET_KEY)
                .build()
                .parseClaimsJws(token);
    }

    public String generateTokenEntreprise(Entreprise entreprise) {
        return Jwts.builder()
                .setSubject(entreprise.getEmailE())
                .claim("role", "COMPANY")
                .claim("id", entreprise.getIdEntreprise())
                .claim("nom", entreprise.getNomE() != null ? entreprise.getNomE() : "")
                .claim("type", "ENTREPRISE")
                .claim("statut", entreprise.getStatut() != null ? entreprise.getStatut().name() : "")
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + EXPIRATION_MS))
                .signWith(SECRET_KEY)  // ← use SECRET_KEY, not jwtSecret string
                .compact();
    }
    public <T> T extractClaim(String token, java.util.function.Function<io.jsonwebtoken.Claims, T> claimsResolver) {
        return claimsResolver.apply(getClaims(token).getBody());
    }


}