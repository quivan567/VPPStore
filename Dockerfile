# VPPStore: build React (Vite) + Spring Boot, chay 1 process tren Render.
# Multi-stage de image runtime gon, khong can Node/Maven tren may chay.

# ---- 1) Frontend ----
FROM node:20-alpine AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---- 2) Backend (dong goi JAR, nhung dist vao classpath:/static) ----
FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /build
COPY backend/pom.xml ./
COPY backend/src ./src
COPY --from=frontend /frontend/dist/ ./src/main/resources/static/
RUN mvn -B -DskipTests package \
 && JAR=$(ls target/*.jar | grep -v '\.original$' | head -n 1) \
 && cp "$JAR" /build/app.jar

# ---- 3) Runtime ----
FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
RUN useradd --system --uid 10001 --create-home appuser
COPY --from=backend /build/app.jar /app/app.jar
USER appuser
# Render Free 512MB: gioi han heap, SerialGC nhe hon G1 cho heap nho
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=65.0 -XX:+UseSerialGC -Xss512k -XX:ReservedCodeCacheSize=48m -XX:MaxMetaspaceSize=160m"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
