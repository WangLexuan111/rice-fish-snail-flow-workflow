# microeco upstream documentation checkout

The following upstream repositories were cloned locally on 2026-12-18 for offline inspection. They remain under `work/upstream-*` in the working checkout and are not duplicated into this public repository because they contain large upstream image and test assets. The skill references only the verified syntax and links back to these upstream sources.

| Repository | Local clone | Pinned commit |
|---|---|---|
| `ChiLiubio/microeco_tutorial` | `work/upstream-microeco_tutorial` | `2df9bbccb70694230d83fbfbb9447a466beee13d` |
| `ChiLiubio/microeco` | `work/upstream-microeco` | `cc489905c9092eba2b4821bd705eafe52fdec80f` |
| `ChiLiubio/microeco_protocol_v1` | `work/upstream-microeco_protocol_v1` | `a24f82eec6e4812fdfe86281f32da4b506621008` |
| `ChiLiubio/network_protocol` | `work/upstream-network_protocol` | `820b25e` |
| `ChiLiubio/meconetcomp` | `work/upstream-meconetcomp` | `be63557` |

Reproduce the checkouts:

```powershell
git -c http.sslBackend=openssl clone --depth 1 https://github.com/ChiLiubio/microeco_tutorial.git work/upstream-microeco_tutorial
git -c http.sslBackend=openssl clone --depth 1 https://github.com/ChiLiubio/microeco.git work/upstream-microeco
git -c http.sslBackend=openssl clone --depth 1 https://github.com/ChiLiubio/microeco_protocol_v1.git work/upstream-microeco_protocol_v1
git -c http.sslBackend=openssl clone --depth 1 https://github.com/ChiLiubio/network_protocol.git work/upstream-network_protocol
git -c http.sslBackend=openssl clone --depth 1 https://github.com/ChiLiubio/meconetcomp.git work/upstream-meconetcomp
```

Key checked files:

- Tutorial README citations and package version: `work/upstream-microeco_tutorial/README.md`.
- Basic import, normalization, diversity, and network examples: tutorial Rmd chapters `02-basic_class.Rmd`, `04-Diversity-based_class.Rmd`, `05-Model-based_class.Rmd`, and `15-Pipeline.Rmd`.
- Systematic protocol inputs and scripts: `work/upstream-microeco_protocol_v1/README.md`, `Rcode/`, and `Input/`.
- Package version, imports, citation, and implementation: `work/upstream-microeco/DESCRIPTION`, `README.md`, and `R/`.

Upstream code is distributed under its repository licenses. The microeco package declares GPL-3; the local clone retains the upstream `LICENSE` and citation files.
