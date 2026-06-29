package tn.esprit.projet_pi.Services.LearningServices.Implementations;

import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Rule-based PDF flashcard extractor using Apache PDFBox.
 * The answer is always grounded in the same passage used to build the question.
 */
@Service
@Slf4j
public class PdfFlashcardExtractorService {

    private static final Pattern DEFINITION_PATTERN = Pattern.compile(
            "\\b([A-Z][\\p{L}\\p{N}][\\p{L}\\p{N}\\s,()/-]{1,70}?)\\s+"
                    + "(is|are|refers to|means|represents|denotes|describes|consists of|is defined as)\\s+"
                    + "([^.!?]{18,260})[.!?]",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern KEYWORD_INTRO_PATTERN = Pattern.compile(
            "\\b(Definition|Note|Important|Key Concept|Remark|Formula|Theorem|Lemma|Corollary|Example)\\s*:?\\s*([^.!?]{25,260})[.!?]?",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern LIST_ITEM_PATTERN = Pattern.compile(
            "^[\\s]*(?:[\\d]+[.)\\s]|[-*\\u2022]\\s)([^\\n]{25,260})$",
            Pattern.MULTILINE
    );

    private static final Pattern TERM_SEPARATOR_PATTERN = Pattern.compile(
            "^(.{3,70}?)(?:\\s*[:\\u2013-]\\s+)(.{18,240})$"
    );

    private static final int MIN_CARDS = 5;
    private static final int MAX_CARDS = 50;

    public List<String[]> extractFlashcards(byte[] pdfBytes) {
        String text;
        try (PDDocument doc = Loader.loadPDF(pdfBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            text = stripper.getText(doc);
        } catch (Exception e) {
            log.error("Failed to extract PDF text: {}", e.getMessage());
            return List.of();
        }

        text = normalizePdfText(text);

        List<String[]> cards = new ArrayList<>();
        cards.addAll(extractDefinitions(text));
        cards.addAll(extractKeywordIntros(text));
        cards.addAll(extractListItems(text));

        if (cards.size() < MIN_CARDS) {
            cards.addAll(extractSentenceFacts(text));
        }

        return deduplicateAndLimit(cards);
    }

    private List<String[]> extractDefinitions(String text) {
        List<String[]> cards = new ArrayList<>();
        Matcher matcher = DEFINITION_PATTERN.matcher(text);

        while (matcher.find() && cards.size() < 20) {
            String subject = cleanFragment(matcher.group(1));
            String verb = cleanFragment(matcher.group(2)).toLowerCase(Locale.ROOT);
            String body = cleanFragment(matcher.group(3));

            if (!isGoodSubject(subject) || !isGoodAnswer(body)) continue;

            String question = buildDefinitionQuestion(subject, verb);
            String answer = subject + " " + verb + " " + body;
            cards.add(new String[]{question, answer});
        }

        return cards;
    }

    private List<String[]> extractKeywordIntros(String text) {
        List<String[]> cards = new ArrayList<>();
        Matcher matcher = KEYWORD_INTRO_PATTERN.matcher(text);

        while (matcher.find() && cards.size() < 15) {
            String label = cleanFragment(matcher.group(1));
            String body = cleanFragment(matcher.group(2));

            if (!isGoodAnswer(body)) continue;

            String question = label.equalsIgnoreCase("formula")
                    ? "What formula is highlighted here?"
                    : "What is the key idea in this " + label.toLowerCase(Locale.ROOT) + "?";
            cards.add(new String[]{question, body});
        }

        return cards;
    }

    private List<String[]> extractListItems(String text) {
        List<String[]> cards = new ArrayList<>();
        Matcher matcher = LIST_ITEM_PATTERN.matcher(text);

        while (matcher.find() && cards.size() < 15) {
            String item = cleanFragment(matcher.group(1));
            if (!isGoodAnswer(item)) continue;

            Matcher split = TERM_SEPARATOR_PATTERN.matcher(item);
            if (split.matches()) {
                String term = cleanFragment(split.group(1));
                String description = cleanFragment(split.group(2));
                if (isGoodSubject(term) && isGoodAnswer(description)) {
                    cards.add(new String[]{"What is " + term + "?", description});
                }
            } else {
                cards.add(new String[]{
                        "What does this key point state: \"" + shorten(item, 64) + "\"?",
                        item
                });
            }
        }

        return cards;
    }

    private List<String[]> extractSentenceFacts(String text) {
        List<String[]> cards = new ArrayList<>();
        String[] sentences = text.split("(?<=[.!?])\\s+");

        for (String sentence : sentences) {
            if (cards.size() >= 15) break;

            String value = cleanFragment(sentence);
            if (!isGoodAnswer(value) || value.length() > 260) continue;
            if (!Character.isUpperCase(value.charAt(0))) continue;
            if (looksLikeNoise(value)) continue;

            cards.add(new String[]{
                    "What should you remember about: \"" + shorten(value, 72) + "\"?",
                    value
            });
        }

        return cards;
    }

    private List<String[]> deduplicateAndLimit(List<String[]> cards) {
        List<String[]> result = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();

        for (String[] card : cards) {
            String question = cleanFragment(card[0]);
            String answer = cleanFragment(card[1]);
            String key = normalizeKey(question);

            if (!seen.contains(key)
                    && question.length() > 8
                    && isGoodAnswer(answer)
                    && !question.equalsIgnoreCase(answer)) {
                seen.add(key);
                result.add(new String[]{
                        ensureTerminalPunctuation(capitalize(question)),
                        ensureTerminalPunctuation(capitalize(answer))
                });
                if (result.size() >= MAX_CARDS) break;
            }
        }

        return result;
    }

    private String normalizePdfText(String text) {
        if (text == null) return "";
        return text
                .replace("\r", "\n")
                .replaceAll("-\\s*\\n\\s*", "")
                .replaceAll("[ \\t]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }

    private String cleanFragment(String value) {
        if (value == null) return "";
        return value
                .replaceAll("\\s+", " ")
                .replaceAll("^[\\s:;,.\\-\\u2013]+|[\\s:;,.\\-\\u2013]+$", "")
                .trim();
    }

    private boolean isGoodSubject(String subject) {
        if (subject.length() < 3 || subject.length() > 80) return false;
        if (subject.split("\\s+").length > 9) return false;
        return !looksLikeNoise(subject);
    }

    private boolean isGoodAnswer(String answer) {
        if (answer.length() < 18 || answer.length() > 420) return false;
        return !looksLikeNoise(answer);
    }

    private boolean looksLikeNoise(String value) {
        String lower = value.toLowerCase(Locale.ROOT);
        if (lower.matches(".*\\b(page|slide|copyright|references|table of contents)\\b.*")) return true;
        long letters = value.chars().filter(Character::isLetter).count();
        return letters < Math.max(8, value.length() / 3);
    }

    private String buildDefinitionQuestion(String subject, String verb) {
        if ("are".equals(verb)) return "What are " + subject + "?";
        if (verb.contains("consists")) return "What does " + subject + " consist of?";
        return "What is " + subject + "?";
    }

    private String normalizeKey(String value) {
        String normalized = value.toLowerCase(Locale.ROOT)
                .replaceAll("[^\\p{L}\\p{N}\\s]", "")
                .replaceAll("\\s+", " ")
                .trim();
        return normalized.substring(0, Math.min(normalized.length(), 70));
    }

    private String ensureTerminalPunctuation(String value) {
        String cleaned = cleanFragment(value);
        if (cleaned.endsWith("?") || cleaned.endsWith(".") || cleaned.endsWith("!") || cleaned.endsWith(":")) {
            return cleaned;
        }
        return cleaned + ".";
    }

    private String capitalize(String value) {
        if (value == null || value.isEmpty()) return value;
        return Character.toUpperCase(value.charAt(0)) + value.substring(1);
    }

    private String shorten(String value, int maxLength) {
        if (value.length() <= maxLength) return value;
        return value.substring(0, maxLength).trim();
    }
}
