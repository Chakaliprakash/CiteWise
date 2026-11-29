# Stage 1: Build React + Vite frontend
FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build Spring Boot backend with bundled frontend static assets
FROM maven:3.9-eclipse-temurin-21 AS backend-build
WORKDIR /app/backend
COPY backend/pom.xml ./
RUN mvn -B dependency:go-offline
COPY backend/src ./src
COPY --from=frontend-build /app/frontend/dist ./src/main/resources/static
RUN mvn -B -DskipTests package

# Stage 3: Minimal production runtime
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN mkdir -p /app/data /app/uploads
COPY --from=backend-build /app/backend/target/citewise-api-0.1.0-SNAPSHOT.jar /app/app.jar

ENV PORT=8080 \
    DB_URL=jdbc:h2:file:/app/data/citewise \
    DB_USERNAME=sa \
    DB_PASSWORD= \
    UPLOAD_DIR=/app/uploads \
    GEMINI_MODEL=gemini-3-flash-preview

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:${PORT}/api/health || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
