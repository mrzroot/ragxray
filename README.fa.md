<p align="center"><a href="https://mrzroot.github.io/ragxray/"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/mrz-banner-dark.svg"><img src=".github/assets/mrz-banner-light.svg" alt="ragxray (رگ‌ایکس‌ری): RAG chunk-boundary X-ray" width="100%"></picture></a></p>

# ragxray (رگ‌اکس‌ری)

> **دیباگر بدون نیاز به LLM برای تشخیص شکستن مرز Chunkها و نقاط کور بازیابی در پایپ‌لاین‌های RAG**

[English](README.md) · [رصدخانهٔ بازیابی](https://mrzroot.github.io/ragxray/)

```bash
ragxray inspect docs/ --chunk-size 800 --overlap 100 --html report.html
ragxray probe docs/ --query "تنظیمات کش" --json
```

## آزمایشگاه مرورگر

مرز و متن هر قطعه را ببینید، اشکال‌های ساختاری را پیدا کنید و نتایج برتر BM25 و سه‌تایی‌های نویسه را کنار هم بسنجید. نمونه‌های فارسی و انگلیسی آماده‌اند. می‌توانید تا ۶٬۰۰۰ نویسه از سند خود را هم وارد کنید. تحلیل در همان زبانهٔ مرورگر انجام می‌شود.

برای اجرای محلی سایت، دستور `python -m http.server 8000 --directory docs` را اجرا کنید و نشانی `http://localhost:8000` را باز کنید. آزمون `node --test tests/browser-parity.mjs` تطابق تحلیل مرورگر و پایتون را بررسی می‌کند.

## مجوز

[MIT](LICENSE)
