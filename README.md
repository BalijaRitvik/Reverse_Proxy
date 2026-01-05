# Reverse Proxy (Node.js + TypeScript)

A configurable reverse proxy server built using Node.js, TypeScript, and a master–worker architecture,
inspired by how NGINX works internally.
The proxy routes incoming HTTP requests to multiple upstream services using YAML configuration,
without exposing backend services directly to clients.

------------------------------------------------------------

FEATURES

- Reverse proxy implementation in Node.js
- Configuration-driven routing (YAML)
- Multiple upstream services support
- Master–worker (cluster) architecture
- Header forwarding support
- Routing behavior can be changed without modifying code


------------------------------------------------------------

ARCHITECTURE OVERVIEW

Client ->Reverse Proxy ->Upstream Services (APIs / Microservices)

- Clients communicate only with the reverse proxy
- Backend services are hidden
- Routing is controlled via configuration

------------------------------------------------------------



INSTALLATION (after downloading the repository)

Open Terminal from the folder

1) Install dependencies
npm install
2) Build the project
npm run build

------------------------------------------------------------

RUN THE REVERSE PROXY

node dist/index.js --config config.yaml

------------------------------------------------------------
EXAMPLE CONFIGURATION (config.yaml)

```yaml
server:
  listen: 8080
  workers: 4

  upstreams:
    - id: todos
      url: https://jsonplaceholder.typicode.com
    - id: posts
      url: https://jsonplaceholder.typicode.com

  rules:
    - path: /todos
      upstreams:
        - todos
    - path: /posts
      upstreams:
        - posts
```

------------------------------------------------------------

VERIFY REVERSE PROXY

1) Make sure the reverse proxy server is running

2) Open a web browser (Chrome, Edge, Firefox)

Visit the following URL:

http://localhost:8080/todos  (The path depends on the routes defined in the YAML configuration)

3) Expected result

- A JSON response is displayed in the browser
- The request is served successfully through `localhost`
- Backend services are not accessed directly by the client

If the response is returned successfully, the reverse proxy is working correctly.


------------------------------------------------------------





