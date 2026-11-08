package com.stationery.shop.chatbot;

import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.vectorstore.SimpleVectorStore;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Vector Store dung cho RAG.
 * <p>
 * Demo dung SimpleVectorStore (in-memory, luu ra file JSON) de khong phai cai them Vector DB.
 * Khi trien khai that co the doi sang pgvector / Chroma / MariaDB Vector ma KHONG phai sua ChatService,
 * vi ChatService chi lam viec voi interface {@link org.springframework.ai.vectorstore.VectorStore}.
 */
@Configuration
public class VectorStoreConfig {

    @Bean
    public SimpleVectorStore vectorStore(EmbeddingModel embeddingModel) {
        return SimpleVectorStore.builder(embeddingModel).build();
    }
}
