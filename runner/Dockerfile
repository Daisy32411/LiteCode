FROM eclipse-temurin:21-jdk

# Compile once, then let JavaMain signal readiness and handle one test at a time.
COPY JavaMain.java /runner/JavaMain.java
USER 10001:10001

ENTRYPOINT ["sh", "-c", "timeout -k 1s 15s javac -proc:none -d /tmp /runner/JavaMain.java /work/Solution.java && exec timeout -k 1s 120s java -cp /tmp JavaMain"]
