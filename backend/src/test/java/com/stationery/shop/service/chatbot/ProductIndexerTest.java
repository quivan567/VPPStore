package com.stationery.shop.service.chatbot;

import com.stationery.shop.entity.Category;
import com.stationery.shop.entity.Product;
import com.stationery.shop.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.SimpleVectorStore;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ProductIndexerTest {

    private static final float[] VECTOR = {1f, 0f, 0f};

    @TempDir
    Path tempDir;

    private final ProductRepository repository = mock(ProductRepository.class);
    private final Product pen = product(1L, "But bi");
    private final Product notebook = product(2L, "Vo 200 trang");

    @Test
    void hiddenProductLeavesVectorStoreOnReindex() {
        when(repository.findAllActive()).thenReturn(List.of(pen, notebook));
        SimpleVectorStore store = newStore();
        ProductIndexer indexer = newIndexer(store);
        indexer.reindex();
        assertEquals(List.of("product-1", "product-2"), indexedIds(store));

        when(repository.findAllActive()).thenReturn(List.of(pen));
        indexer.reindex();

        assertTrue(indexer.isReady());
        assertEquals(List.of("product-1"), indexedIds(store));
        assertEquals(List.of("product-1"), indexedIds(loadPersistedStore()));
    }

    @Test
    void hiddenProductLeavesVectorStoreAfterLoadingFromFile() {
        when(repository.findAllActive()).thenReturn(List.of(pen, notebook));
        newIndexer(newStore()).reindex();

        // Khoi dong lai: chi muc duoc nap tu file, khong tao moi.
        SimpleVectorStore restarted = newStore();
        ProductIndexer indexer = newIndexer(restarted);
        indexer.reindex();
        assertEquals(List.of("product-1", "product-2"), indexedIds(restarted));

        when(repository.findAllActive()).thenReturn(List.of(notebook));
        indexer.reindex();

        assertEquals(List.of("product-2"), indexedIds(restarted));
    }

    private ProductIndexer newIndexer(SimpleVectorStore store) {
        return new ProductIndexer(repository, store, true, vectorFile().toString(), "test-key");
    }

    private Path vectorFile() {
        return tempDir.resolve("vector-store.json");
    }

    private static SimpleVectorStore newStore() {
        return SimpleVectorStore.builder(new FixedEmbeddingModel()).build();
    }

    private SimpleVectorStore loadPersistedStore() {
        SimpleVectorStore store = newStore();
        store.load(vectorFile().toFile());
        return store;
    }

    private static List<String> indexedIds(SimpleVectorStore store) {
        return store.similaritySearch(SearchRequest.builder().query("san pham").topK(10).build()).stream()
                .map(Document::getId)
                .sorted()
                .toList();
    }

    private static Product product(Long id, String name) {
        Category category = new Category();
        category.setName("Van phong pham");
        Product product = new Product();
        product.setId(id);
        product.setName(name);
        product.setCategory(category);
        product.setPrice(new BigDecimal("5000"));
        product.setQuantity(10);
        return product;
    }

    /** Khong goi Gemini: moi van ban deu co cung mot vector nen tim kiem tra ve toan bo chi muc. */
    private static final class FixedEmbeddingModel implements EmbeddingModel {

        @Override
        public EmbeddingResponse call(EmbeddingRequest request) {
            return new EmbeddingResponse(IntStream.range(0, request.getInstructions().size())
                    .mapToObj(i -> new Embedding(VECTOR, i))
                    .toList());
        }

        @Override
        public float[] embed(Document document) {
            return VECTOR;
        }
    }
}
