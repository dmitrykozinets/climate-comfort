# ---------- Stage 1: Build fat JAR ----------
FROM sbtscala/scala-sbt:graalvm-community-21.0.2_1.10.7_3.3.4 AS builder

WORKDIR /app

# Cache dependency resolution
COPY build.sbt .
COPY project/build.properties project/plugins.sbt project/
RUN sbt update

# Copy sources and build
COPY src/ src/
RUN sbt assembly

# ---------- Stage 2: Lightweight runtime ----------
FROM eclipse-temurin:21-jre-alpine

WORKDIR /app
COPY --from=builder /app/target/scala-3.3.4/climate-server.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
