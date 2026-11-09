package com.stationery.shop.service.chatbot;

import com.stationery.shop.entity.Product;
import com.stationery.shop.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SimpleVectorStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.text.NumberFormat;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;

/**
 * Giai doan "Indexing" cua RAG: Data Ingestion -> Embedding -> Vector Storage.
 * <ol>
 *   <li>Doc san pham tu CSDL.</li>
 *   <li>Chuyen moi san pham thanh {@link Document} (noi dung + metadata).</li>
 *   <li>Goi Embedding Model (Gemini) va luu vao VectorStore.</li>
 * </ol>
 * Ket qua duoc luu ra file; lan khoi dong sau neu du lieu khong doi se nap lai tu file (khong ton luot goi API).
 * <p>
 * HOOK CHO NHOM: khi admin them/sua/an san pham, goi {@link #reindexAsync()}.
 */
@Component
public class ProductIndexer {

    private static final Logger log = LoggerFactory.getLogger(ProductIndexer.class);

    private final ProductRepository productRepository;
    private final SimpleVectorStore vectorStore;
    private final Path vectorFile;
    private final Path signatureFile;
    private final boolean enabled;
    private final boolean aiConfigured;

    /** Id cac Document dang co trong VectorStore. Chi dung trong reindex() (synchronized). */
    private final Set<String> indexedIds = new HashSet<>();

    private volatile boolean ready;
    private volatile int indexedCount;
    private volatile String lastError;

    public ProductIndexer(ProductRepository productRepository,
                          SimpleVectorStore vectorStore,
                          @Value("${app.chatbot.enabled:true}") boolean enabled,
                          @Value("${app.chatbot.vector-file}") String vectorFile,
                          @Value("${spring.ai.google.genai.api-key:}") String apiKey) {
        this.productRepository = productRepository;
        this.vectorStore = vectorStore;
        this.enabled = enabled;
        this.vectorFile = Path.of(vectorFile);
        this.signatureFile = Path.of(vectorFile + ".sig");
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
            List<String> activeIds = docs.stream().map(Document::getId).toList();
            String signature = signature(docs);

            if (Files.exists(vectorFile) && Files.exists(signatureFile)
                    && signature.equals(Files.readString(signatureFile, StandardCharsets.UTF_8).trim())) {
                vectorStore.load(vectorFile.toFile());
                indexedIds.clear();
                indexedIds.addAll(activeIds);
                indexedCount = docs.size();
                ready = true;
                lastError = null;
                log.info("Da nap {} san pham tu file vector {}", docs.size(), vectorFile);
                return;
            }

            log.info("Dang tao embedding cho {} san pham (Gemini)...", docs.size());
            // xoa du lieu cu, ke ca san pham da an/xoa (khong con trong activeIds), roi them moi
            indexedIds.addAll(activeIds);
            vectorStore.delete(List.copyOf(indexedIds));
            vectorStore.add(docs);
            persist(signature);
            indexedIds.retainAll(activeIds);
            indexedCount = docs.size();
            ready = true;
            lastError = null;
            log.info("Hoan tat index {} san pham vao Vector Store", docs.size());
        } catch (Exception e) {
            ready = false;
            lastError = e.getMessage();
            log.error("Index san pham that bai (chatbox se dung che do fallback): {}", e.getMessage());
        }
    }

    private void persist(String signature) throws IOException {
        if (vectorFile.getParent() != null) {
            Files.createDirectories(vectorFile.getParent());
        }
        vectorStore.save(vectorFile.toFile());
        Files.writeString(signatureFile, signature, StandardCharsets.UTF_8);
    }

    private Document toDocument(Product p) {
        String text = "Sản phẩm: %s. Loại: %s. Mô tả: %s. Giá: %s đồng. Còn %d sản phẩm trong kho."
                .formatted(p.getName(), p.getCategory().getName(),
                        p.getDescription() == null ? "" : p.getDescription(),
                        NumberFormat.getIntegerInstance(Locale.GERMANY).format(p.getPrice()), p.getQuantity());
        return Document.builder()
                .id("product-" + p.getId())
                .text(text)
                .metadata(Map.of(
                        "productId", p.getId(),
                        "name", p.getName(),
                        "category", p.getCategory().getName()))
                .build();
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
