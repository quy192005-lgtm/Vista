FROM gradle:9.8.1-jdk21-alpine AS build
WORKDIR /workspace
COPY . .
RUN ./gradlew clean bootJar --no-daemon

FROM eclipse-temurin:21-jre-jammy
RUN groupadd -r vista && useradd -r -g vista -M -s /sbin/nologin vista
WORKDIR /app
COPY --from=build /workspace/build/libs/*.jar app.jar
USER vista
EXPOSE 8080
ENV SPRING_PROFILES_ACTIVE=prod
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
