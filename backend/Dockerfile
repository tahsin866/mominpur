# syntax=docker/dockerfile:1

# Build stage
FROM maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /app

# আগে শুধু pom.xml — dependency গুলো আলাদা layer-এ ক্যাশ হয়,
# তাই শুধু কোড বদলালে আর আবার সব ডাউনলোড হয় না।
COPY pom.xml .
RUN --mount=type=cache,target=/root/.m2 mvn -B -q dependency:go-offline

COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B clean package -DskipTests

# Run stage
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
