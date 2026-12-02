package com.stationery.shop.chatbot;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.chatbot.ChatDtos.ChatRequest;
import com.stationery.shop.entity.Category;
import com.stationery.shop.entity.Product;
import com.stationery.shop.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class ChatServiceStockTest {
    @Test
    void fallsBackToAvailableProductsWhenIndexedMatchIsOutOfStock() {
        var builder = mock(ChatClient.Builder.class);
        var chatClient = mock(ChatClient.class);
        var vectorStore = mock(VectorStore.class);
        var indexer = mock(ProductIndexer.class);
        var products = mock(ProductRepository.class);
        var currentUser = mock(CurrentUser.class);
        when(builder.build()).thenReturn(chatClient);
        when(indexer.isAiConfigured()).thenReturn(true);
        when(indexer.isReady()).thenReturn(true);
        when(currentUser.id()).thenReturn(Optional.empty());
        when(vectorStore.similaritySearch(any(SearchRequest.class))).thenReturn(List.of(
                Document.builder().text("Bút bi mẫu cũ đang còn hàng").metadata(Map.of("productId", 1L)).build()));
        when(products.findActiveInStockByIds(List.of(1L))).thenReturn(List.of());

        var category = new Category();
        category.setName("Bút viết");
        var replacement = new Product();
        replacement.setId(2L);
        replacement.setName("Bút bi xanh");
        replacement.setCategory(category);
        replacement.setPrice(BigDecimal.valueOf(5000));
        replacement.setQuantity(1);
        when(products.findAllActiveInStock()).thenReturn(List.of(replacement));

        var service = new ChatService(builder, vectorStore, indexer, products, mock(ChatHistoryService.class),
                currentUser, 5, 6, true, 5);
        var reply = service.chat(new ChatRequest("Gợi ý bút bi", "test"));

        assertEquals("fallback", reply.mode());
        assertEquals(List.of(2L), reply.products().stream().map(ChatDtos.ProductCard::id).toList());
        assertFalse(reply.reply().contains("mẫu cũ"));
        verifyNoInteractions(chatClient);
    }
}
