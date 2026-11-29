FROM ghcr.io/voidzero-dev/vite-plus:1.8.0@sha256:648c4e90a1da9f9376ff869e9c1f823faeabc953a0213a67748bbdbdf90b31ae

ENV CI=true VP_NODE_VERSION=26.13.1
WORKDIR /home/vp
RUN mkdir cssdoc
WORKDIR /home/vp/cssdoc
COPY --chown=vp:vp . .
RUN vp install --frozen-lockfile
CMD ["vp", "run", "bench"]
