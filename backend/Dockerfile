FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY . .
RUN sh gradlew --no-daemon bootJar
FROM eclipse-temurin:21-jre
COPY --from=build /src/build/libs/vec.jar /app.jar
USER 10001
ENTRYPOINT ["java","-jar","/app.jar"]
