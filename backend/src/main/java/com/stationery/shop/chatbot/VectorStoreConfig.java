package com.stationery.shop.chatbot;

import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.pgvector.PgVectorStore;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Vector Store dung cho RAG — PostgreSQL + pgvector (database thu 2).
 * ChatService chi phu thuoc interface {@link VectorStore}.
 */
@Configuration
public class VectorStoreConfig {

    @Bean
    public VectorStore vectorStore(
            @Qualifier("pgVectorJdbcTemplate") JdbcTemplate pgVectorJdbcTemplate,
            EmbeddingModel embeddingModel,
            @Value("${app.chatbot.embedding-dimensions:1536}") int dimensions,
            @Value("${app.chatbot.pgvector.initialize-schema:true}") boolean initializeSchema) {
        return PgVectorStore.builder(pgVectorJdbcTemplate, embeddingModel)
                .dimensions(dimensions)
                .distanceType(PgVectorStore.PgDistanceType.COSINE_DISTANCE)
                .indexType(PgVectorStore.PgIndexType.HNSW)
                // Document id dang "product-31" (khong phai UUID)
                .idType(PgVectorStore.PgIdType.TEXT)
                .initializeSchema(initializeSchema)
                .build();
    }
}

