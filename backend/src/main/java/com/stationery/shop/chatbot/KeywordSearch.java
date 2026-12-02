package com.stationery.shop.chatbot;

import com.stationery.shop.entity.Product;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Tim kiem tu khoa (khong dung AI) - dung lam phuong an du phong khi Gemini chua cau hinh / loi mang / het quota,
 * de buoi thuyet trinh khong bi dung giua chung.
 */
final class KeywordSearch {

    private static final Set<String> STOP_WORDS = Set.of(
            "toi", "minh", "ban", "muon", "can", "tim", "mua", "cho", "co", "khong", "la", "gi", "nao", "cua", "hang",
            "nhung", "cac", "goi", "y", "san", "pham", "loai", "duoi", "tren", "gia", "re", "tot", "nhat", "voi", "va",
            "hay", "giup", "xin", "vui", "long", "dung", "de", "o", "tai", "k", "nghin", "ngan", "dong", "vnd", "trieu",
            "tu", "den", "khoang", "mot", "nhieu", "it");

    private static final Set<String> GREETINGS = Set.of("xin chao", "chao", "hello", "hi", "alo", "chao ban");

    private static final Pattern MAX_PRICE = Pattern.compile(
            "(?:duoi|<|toi da|khong qua|re hon|nho hon)\\s*(\\d+(?:[.,]\\d+)?)\\s*(k|nghin|ngan|tr|trieu|d|dong)?");
    private static final Pattern MIN_PRICE = Pattern.compile(
            "(?:tren|>|toi thieu|it nhat|lon hon)\\s*(\\d+(?:[.,]\\d+)?)\\s*(k|nghin|ngan|tr|trieu|d|dong)?");

    private KeywordSearch() {
    }

    record Result(List<Product> products, boolean greeting) {
    }

    static Result search(String message, List<Product> all, int limit, Function<Product, BigDecimal> priceOf) {
        String norm = normalize(message);
        if (GREETINGS.contains(norm.trim())) {
            return new Result(List.of(), true);
        }

        BigDecimal maxPrice = parsePrice(MAX_PRICE, norm);
        BigDecimal minPrice = parsePrice(MIN_PRICE, norm);
        // bo phan gia khoi cau de khong bi tinh la tu khoa
        String stripped = MIN_PRICE.matcher(MAX_PRICE.matcher(norm).replaceAll(" ")).replaceAll(" ");
        List<String> tokens = List.of(stripped.split("[^a-z0-9]+")).stream()
                .filter(t -> t.length() >= 2 && !STOP_WORDS.contains(t))
                .distinct().toList();

        // chi giu tu khoa theo thu tu xuat hien (de nhan dien cum tu 2 tu lien tiep, vd "so tay")
        List<String> ordered = List.of(stripped.split("[^a-z0-9]+")).stream()
                .filter(t -> t.length() >= 2 && !STOP_WORDS.contains(t)).toList();

        List<Scored> scored = all.stream()
                .filter(p -> maxPrice == null || priceOf.apply(p).compareTo(maxPrice) <= 0)
                .filter(p -> minPrice == null || priceOf.apply(p).compareTo(minPrice) >= 0)
                .map(p -> new Scored(p, score(p, tokens, ordered)))
                .filter(s -> tokens.isEmpty() || s.score > 0)
                .sorted(Comparator.comparingInt((Scored s) -> s.score).reversed()
                        .thenComparing(s -> priceOf.apply(s.product)))
                .toList();
        // bo cac san pham diem qua thap so voi san pham tot nhat (giam ket qua "nhieu")
        int top = scored.isEmpty() ? 0 : scored.get(0).score;
        List<Product> result = scored.stream()
                .filter(s -> tokens.isEmpty() || s.score * 2 >= top)
                .limit(limit)
                .map(s -> s.product)
                .toList();
        return new Result(result, false);
    }

    private record Scored(Product product, int score) {
    }

    private static boolean hasWord(String text, String word) {
        return Pattern.compile("(^|[^a-z0-9])" + Pattern.quote(word) + "([^a-z0-9]|$)").matcher(text).find();
    }

    private static int score(Product p, List<String> tokens, List<String> ordered) {
        String name = normalize(p.getName());
        String category = normalize(p.getCategory().getName());
        String desc = normalize(p.getDescription() == null ? "" : p.getDescription());
        int s = 0;
        for (String t : tokens) {
            if (hasWord(name, t)) s += 3;
            if (hasWord(category, t)) s += 2;
            if (hasWord(desc, t)) s += 1;
        }
        // thuong cho cum 2 tu lien tiep xuat hien trong ten/loai (vd "so tay", "giay a4")
        for (int i = 0; i + 1 < ordered.size(); i++) {
            String phrase = ordered.get(i) + " " + ordered.get(i + 1);
            if (name.contains(phrase) || category.contains(phrase)) s += 5;
        }
        return s;
    }

    private static BigDecimal parsePrice(Pattern pattern, String norm) {
        Matcher m = pattern.matcher(norm);
        if (!m.find()) {
            return null;
        }
        BigDecimal value = new BigDecimal(m.group(1).replace(',', '.'));
        String unit = m.group(2);
        if (unit == null) {
            // "duoi 50" -> hieu la 50k
            return value.compareTo(BigDecimal.valueOf(1000)) < 0 ? value.multiply(BigDecimal.valueOf(1000)) : value;
        }
        return switch (unit) {
            case "k", "nghin", "ngan" -> value.multiply(BigDecimal.valueOf(1000));
            case "tr", "trieu" -> value.multiply(BigDecimal.valueOf(1_000_000));
            default -> value;
        };
    }

    static String normalize(String s) {
        String lower = s == null ? "" : s.toLowerCase(Locale.ROOT).replace('đ', 'd');
        return Normalizer.normalize(lower, Normalizer.Form.NFD).replaceAll("\\p{M}", "").trim();
    }
}
