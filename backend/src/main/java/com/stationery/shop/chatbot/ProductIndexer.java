package com.stationery.shop.chatbot;

import com.stationery.shop.entity.Product;
import com.stationery.shop.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.text.NumberFormat;
import java.util.HexFormat;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

/**
 * Giai doan "Indexing" cua RAG: Data Ingestion -> Embedding -> Vector Storage (PostgreSQL/pgvector).
 * <ol>
 *   <li>Doc san pham dang ban tu MariaDB.</li>
 *   <li>Chuyen moi san pham thanh {@link Document}.</li>
 *   <li>Goi Embedding Model (Gemini) va luu vao PgVectorStore.</li>
 * </ol>
 * Chu ky SHA-256 luu o file .sig: neu SP khong doi thi khong goi embedding lai.
 * <p>
 * HOOK CHO NHOM: khi admin them/sua/an/xoa san pham, goi {@link #reindexAsync()}.
 */
@Component
public class ProductIndexer {

    private static final Logger log = LoggerFactory.getLogger(ProductIndexer.class);
    private static final String VECTOR_TABLE = "vector_store";

    private final ProductRepository productRepository;
    private final VectorStore vectorStore;
    private final JdbcTemplate pgJdbc;
    private final Path signatureFile;
    private final boolean enabled;
    private final boolean aiConfigured;

    private volatile boolean ready;
    private volatile int indexedCount;
    private volatile String lastError;

    public ProductIndexer(ProductRepository productRepository,
                          VectorStore vectorStore,
                          @Qualifier("pgVectorJdbcTemplate") JdbcTemplate pgJdbc,
                          @Value("${app.chatbot.enabled:true}") boolean enabled,
                          @Value("${app.chatbot.vector-signature-file:./data/pgvector.sig}") String signatureFile,
                          @Value("${spring.ai.google.genai.api-key:}") String apiKey) {
        this.productRepository = productRepository;
        this.vectorStore = vectorStore;
        this.pgJdbc = pgJdbc;
        this.enabled = enabled;
        this.signatureFile = Path.of(signatureFile);
        this.aiConfigured = apiKey != null && !apiKey.isBlank() && !"missing-key".equals(apiKey);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        if (!enabled) {
            log.info("Chatbot RAG bi tat (app.chatbot.enabled=false)");
            return;
        }
        if (!aiConfigured) {
            log.warn("Chua cau hinh GEMINI_API_KEY -> chatbox chay che do tim kiem tu khoa (fallback). "
                    + "Dat bien moi truong GEMINI_API_KEY hoac file backend/.env de bat AI.");
            return;
        }
        reindexAsync();
    }

    public CompletableFuture<Void> reindexAsync() {
        if (!aiConfigured) {
            return CompletableFuture.completedFuture(null);
        }
        return CompletableFuture.runAsync(this::reindex);
    }

    public synchronized void reindex() {
        try {
            List<Product> products = productRepository.findAllActive();
            List<Document> docs = products.stream().map(this::toDocument).toList();
            Set<String> keepIds = docs.stream().map(Document::getId).collect(Collectors.toCollection(LinkedHashSet::new));
            String signature = signature(docs);

            long storedCount = countStored();
            if (Files.exists(signatureFile)
                    && signature.equals(Files.readString(signatureFile, StandardCharsets.UTF_8).trim())
                    && storedCount == docs.size()) {
                indexedCount = docs.size();
                ready = true;
                lastError = null;
                log.info("PgVector da dong bo {} san pham (chu ky khong doi) — bo qua embedding", docs.size());
                return;
            }

            log.info("Dang tao embedding cho {} san pham (Gemini) -> PostgreSQL/pgvector...", docs.size());
            clearVectorTable();
            if (!docs.isEmpty()) {
                vectorStore.add(docs);
            }
            // Phong thu: neu con id thua (hiem), xoa theo id document
            if (!keepIds.isEmpty() && countStored() > keepIds.size()) {
                log.warn("So dong vector ({}) > so SP dang ban ({}) — can kiem tra bang {}",
                        countStored(), keepIds.size(), VECTOR_TABLE);
            }
            writeSignature(signature);
            indexedCount = docs.size();
            ready = true;
            lastError = null;
            log.info("Hoan tat index {} san pham vao PgVector ({})", docs.size(), VECTOR_TABLE);
        } catch (Exception e) {
            ready = false;
            lastError = e.getMessage();
            log.error("Index san pham that bai (chatbox se dung che do fallback): {}", e.getMessage());
        }
    }

    private long countStored() {
        try {
            Long n = pgJdbc.queryForObject("SELECT COUNT(*) FROM " + VECTOR_TABLE, Long.class);
            return n == null ? 0 : n;
        } catch (Exception e) {
            // Bang chua tao / DB chua san sang
            return -1;
        }
    }

    private void clearVectorTable() {
        pgJdbc.update("DELETE FROM " + VECTOR_TABLE);
    }

    private void writeSignature(String signature) throws Exception {
        Path parent = signatureFile.getParent();
        if (parent != null) {
            Files.createDirectories(parent);
        }
        Files.writeString(signatureFile, signature, StandardCharsets.UTF_8);
    }

    private Document toDocument(Product p) {
        return Document.builder()
                .id("product-" + p.getId())
                .text(productText(p))
                .metadata(Map.of(
                        "productId", p.getId(),
                        "name", p.getName(),
                        "category", p.getCategory().getName()))
                .build();
    }

    static String productText(Product p) {
        return productText(p, p.getPrice());
    }

    static String productText(Product p, BigDecimal price) {
        return "Sản phẩm: %s. Loại: %s. Mô tả: %s. Giá: %s đồng. Còn %d sản phẩm trong kho."
                .formatted(p.getName(), p.getCategory().getName(),
                        p.getDescription() == null ? "" : p.getDescription(),
                        NumberFormat.getIntegerInstance(Locale.GERMANY).format(price), p.getQuantity());
    }

    private static String signature(List<Document> docs) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        for (Document d : docs) {
            digest.update(d.getId().getBytes(StandardCharsets.UTF_8));
            digest.update(String.valueOf(d.getText()).getBytes(StandardCharsets.UTF_8));
        }
        return HexFormat.of().formatHex(digest.digest());
    }

    public boolean isAiConfigured() {
        return aiConfigured;
    }

    public boolean isReady() {
        return ready;
    }

    public int getIndexedCount() {
        return indexedCount;
    }

    public String getLastError() {
        return lastError;
    }
}
