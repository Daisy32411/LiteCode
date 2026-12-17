FROM node:22-bookworm-slim

COPY JavaScriptMain.mjs /runner/JavaScriptMain.mjs
USER 10001:10001

ENTRYPOINT ["timeout", "-k", "1s", "120s", "node", "/runner/JavaScriptMain.mjs", "/work/Solution.js"]
