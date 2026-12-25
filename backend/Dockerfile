# syntax=docker/dockerfile:1

# ---- Build stage: compile and package the Spring Boot jar ----
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /workspace

# Resolve dependencies first so this layer is cached until pom.xml changes.
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -q dependency:go-offline

COPY src src
# Tests run in CI (`./mvnw verify` needs Docker for Testcontainers), not inside the image build.
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -q package -DskipTests \
    && cp target/*.jar app.jar

# ---- Runtime stage: JRE only, non-root ----
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S bitee && adduser -S bitee -G bitee
COPY --from=build --chown=bitee:bitee /workspace/app.jar app.jar
USER bitee

EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=3s --start-period=60s --retries=5 \
    CMD wget -qO- http://localhost:8080/actuator/health | grep -q '"status":"UP"' || exit 1

# JVM flags on the command line, not in JAVA_TOOL_OPTIONS: that variable makes the JVM print a
# plain-text line before the JSON logs (ADR 013).
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-XX:+ExitOnOutOfMemoryError", "-jar", "/app/app.jar"]
