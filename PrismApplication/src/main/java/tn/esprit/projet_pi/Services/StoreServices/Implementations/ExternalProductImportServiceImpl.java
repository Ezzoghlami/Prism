package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.Services.StoreServices.ExternalProductImportService;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class ExternalProductImportServiceImpl implements ExternalProductImportService {

    private final ObjectMapper objectMapper;

    public ExternalProductImportServiceImpl(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public List<ExternalProductSeed> parse(MultipartFile file, String fallbackSource) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Import file is required");
        }

        String fileName = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        String source = (fallbackSource == null || fallbackSource.isBlank()) ? "external-import" : fallbackSource.trim();

        try {
            if (fileName.endsWith(".json")) {
                return parseJson(file.getBytes(), source);
            }
            if (fileName.endsWith(".csv")) {
                return parseCsv(file, source);
            }
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only JSON and CSV files are supported");
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Failed to parse import file: " + e.getMessage());
        }
    }

    private List<ExternalProductSeed> parseJson(byte[] bytes, String fallbackSource) throws Exception {
        JsonNode root = objectMapper.readTree(bytes);
        JsonNode rowsNode = root;
        if (root.isObject() && root.has("products")) {
            rowsNode = root.get("products");
        }
        if (!rowsNode.isArray()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "JSON must be an array or contain a products array");
        }

        List<ExternalProductSeed> rows = new ArrayList<>();
        for (JsonNode node : rowsNode) {
            String name = firstText(node, "externalName", "name", "productName");
            String category = firstText(node, "externalCategory", "category");
            Double price = firstDouble(node, "externalPrice", "price");
            String imageUrl = firstText(node, "externalImageUrl", "imageUrl", "image");
            String source = firstText(node, "source");
            Double rating = firstDouble(node, "externalRating", "rating");
            Integer salesCount = firstInt(node, "externalSalesCount", "salesCount");

            addSeedIfValid(rows, name, category, price, imageUrl, source, rating, salesCount, fallbackSource);
        }
        return rows;
    }

    private List<ExternalProductSeed> parseCsv(MultipartFile file, String fallbackSource) throws Exception {
        List<ExternalProductSeed> rows = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String headerLine = reader.readLine();
            if (headerLine == null || headerLine.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CSV file is empty");
            }

            List<String> headers = parseCsvLine(headerLine).stream()
                    .map(h -> h.trim().toLowerCase(Locale.ROOT))
                    .toList();
            Map<String, Integer> byName = new HashMap<>();
            for (int i = 0; i < headers.size(); i++) {
                byName.put(headers.get(i), i);
            }

            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) {
                    continue;
                }
                List<String> cols = parseCsvLine(line);
                String name = firstByHeaders(cols, byName, "externalname", "name", "productname");
                String category = firstByHeaders(cols, byName, "externalcategory", "category");
                Double price = parseDouble(firstByHeaders(cols, byName, "externalprice", "price"));
                String imageUrl = firstByHeaders(cols, byName, "externalimageurl", "imageurl", "image");
                String source = firstByHeaders(cols, byName, "source");
                Double rating = parseDouble(firstByHeaders(cols, byName, "externalrating", "rating"));
                Integer salesCount = parseInt(firstByHeaders(cols, byName, "externalsalescount", "salescount"));

                addSeedIfValid(rows, name, category, price, imageUrl, source, rating, salesCount, fallbackSource);
            }
        }
        return rows;
    }

    private void addSeedIfValid(List<ExternalProductSeed> rows,
                                String name,
                                String category,
                                Double price,
                                String imageUrl,
                                String source,
                                Double rating,
                                Integer salesCount,
                                String fallbackSource) {
        if (name == null || name.isBlank() || price == null || price < 0) {
            return;
        }
        rows.add(new ExternalProductSeed(
                name.trim(),
                (category == null || category.isBlank()) ? "Uncategorized" : category.trim(),
                price,
                imageUrl,
                (source == null || source.isBlank()) ? fallbackSource : source.trim(),
                rating,
                salesCount == null ? 0 : Math.max(0, salesCount)
        ));
    }

    private List<String> parseCsvLine(String line) {
        List<String> values = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
                continue;
            }
            if (c == ',' && !inQuotes) {
                values.add(current.toString());
                current.setLength(0);
                continue;
            }
            current.append(c);
        }
        values.add(current.toString());
        return values;
    }

    private String firstText(JsonNode node, String... keys) {
        for (String key : keys) {
            JsonNode v = node.get(key);
            if (v != null && !v.isNull()) {
                String text = v.asText();
                if (text != null && !text.isBlank()) {
                    return text;
                }
            }
        }
        return null;
    }

    private Double firstDouble(JsonNode node, String... keys) {
        for (String key : keys) {
            JsonNode v = node.get(key);
            if (v != null && !v.isNull()) {
                if (v.isNumber()) {
                    return v.asDouble();
                }
                Double parsed = parseDouble(v.asText());
                if (parsed != null) {
                    return parsed;
                }
            }
        }
        return null;
    }

    private Integer firstInt(JsonNode node, String... keys) {
        for (String key : keys) {
            JsonNode v = node.get(key);
            if (v != null && !v.isNull()) {
                if (v.isInt() || v.isLong()) {
                    return v.asInt();
                }
                Integer parsed = parseInt(v.asText());
                if (parsed != null) {
                    return parsed;
                }
            }
        }
        return null;
    }

    private String firstByHeaders(List<String> cols, Map<String, Integer> byName, String... keys) {
        for (String key : keys) {
            Integer idx = byName.get(key);
            if (idx != null && idx >= 0 && idx < cols.size()) {
                String v = cols.get(idx);
                if (v != null && !v.isBlank()) {
                    return v.trim();
                }
            }
        }
        return null;
    }

    private Double parseDouble(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Double.parseDouble(value.trim());
        } catch (Exception e) {
            return null;
        }
    }

    private Integer parseInt(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Integer.parseInt(value.trim());
        } catch (Exception e) {
            return null;
        }
    }
}
