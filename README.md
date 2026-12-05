<p align="center"><a href="https://mrzroot.github.io/ragxray/"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/mrz-banner-dark.svg"><img src=".github/assets/mrz-banner-light.svg" alt="ragxray (رگ‌ایکس‌ری): RAG chunk-boundary X-ray" width="100%"></picture></a></p>

# ragxray

> **Zero-LLM chunk-boundary diagnostics, fracture detector, and BM25 vs trigram retrieval debugger for RAG pipelines.**

[فارسی](README.fa.md) · [Retrieval observatory](https://mrzroot.github.io/ragxray/)

## Quick Start

```bash
pip install .
ragxray inspect docs/ --chunk-size 800 --overlap 100 --html report.html
ragxray probe docs/ --query "authentication retry" --json
```

## Browser lab

The observatory shows the text and offsets of each chunk, calls out structural fractures, and compares the top BM25 and trigram matches. Paste up to 6,000 characters or use the Persian and English samples. The analysis runs in your browser tab.

To work on the site locally, run `python -m http.server 8000 --directory docs` and open `http://localhost:8000`. Run `node --test tests/browser-parity.mjs` from the repository root to compare its browser analysis with the Python implementation.

## License

[MIT](LICENSE)
