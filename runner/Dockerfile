FROM python:3.12-slim

# Read the submission and tests inside the resource-limited container.
COPY PythonMain.py /runner/PythonMain.py
USER 10001:10001

ENTRYPOINT ["timeout", "-k", "1s", "120s", "python3", "-I", "-B", "-u", "/runner/PythonMain.py", "/work/Solution.py"]
