FROM eclipse-temurin:21-jdk

# Compile once, signal readiness, then accept one JSON-result-producing test at a time.
COPY JavaMain.java /runner/JavaMain.java
USER 10001:10001

ENTRYPOINT ["sh", "-c", "timeout -k 1s 15s javac -proc:none -d /tmp /runner/JavaMain.java /work/Solution.java && printf '%s\\n' '__LITECODE_READY__' && exec timeout -k 1s 120s java -cp /tmp JavaMain"]
