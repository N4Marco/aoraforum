FROM maven:3.9-eclipse-temurin-17-alpine AS build

WORKDIR /workspace
COPY pom.xml ./
COPY src ./src
RUN mvn --batch-mode --no-transfer-progress -Dmaven.test.skip=true package

FROM eclipse-temurin:17-jre-alpine

RUN addgroup -S aoraforum && adduser -S aoraforum -G aoraforum

WORKDIR /app
COPY --from=build /workspace/target/aoraforum-backend-0.0.1-SNAPSHOT.jar ./app.jar

USER aoraforum:aoraforum
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]

