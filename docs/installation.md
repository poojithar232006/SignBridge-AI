# Installation & Deployment Guide

See the root `README.md` for complete Windows 10/11 + VS Code PowerShell setup instructions.

## Production Deployment Architecture
Separate hosting across services for reliability and cost clarity:
1. **React Frontend (`dist/`)**: Deploy static build to Vercel, Netlify, or Cloudflare Pages with `VITE_API_BASE_URL` pointing to your HTTPS Django API.
2. **Django REST Backend (`backend/`)**: Host on Render, Railway, or a Linux VPS behind Gunicorn + HTTPS. Note that free-tier services often sleep after inactivity and have limited RAM (512 MB), which is insufficient for TensorFlow inference alongside Django.
3. **Database**: Managed MySQL 8.0 or PostgreSQL (Railway, Aiven, PlanetScale/RDS) configured via `DB_ENGINE`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`.
4. **Model Training**: Train on a local GPU workstation or **Google Colab** (`ml/notebooks/SignBridge_AI_Colab_Training.ipynb`) rather than a web hosting tier.
5. **Model Inference**: Run Django + TensorFlow on a dedicated container/VM with at least 2–4 GB RAM when serving `.keras` models in production.
