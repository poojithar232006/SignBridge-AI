# SignBridge AI REST API Documentation

Base URL (local development): `http://127.0.0.1:8000/api`

## Authentication (JWT)
- `POST /auth/register/` — `{ "username", "email", "password", "role": "student"|"admin", "fullName" }` → `201` `{ "user", "access", "refresh" }`
- `POST /auth/login/` — `{ "username", "password" }` → `200` `{ "user", "access", "refresh" }`
- `POST /auth/refresh/` — `{ "refresh" }` → `200` `{ "access" }`
- `POST /auth/logout/` — `{ "refresh" }` (Bearer token required) → `204`
- `GET /auth/profile/` (Bearer token required) → `200` `{ "id", "username", "email", "role", "fullName" }`

## System & Datasets
- `GET /health/` → `200` `{ "status": "ok", "database": "mysql", "databaseConnected": true }`
- `GET /languages/` → `200` `{ "languages": [...] }`
- `GET /model/status/` → `200` `{ "configured": false, "activeArchitecture": "bilstm", "schemaVersion": "v1.0-isl", "message": "ISL Model Not Configured — Please Complete Dataset Training." }`
- `GET /datasets/` → `200` `[ ... ]`

## Recognition
- `POST /recognition/sequence/` (alias: `/recognition/predict/`)
  - Request: `{ "sequence": [[...162 floats...] x 30], "schemaVersion": "v1.0-isl", "architecture": "bilstm" }`
  - Response (when trained): `{ "status": "recognized", "predictedGloss": "HELLO", "englishMeaning": "Hello", "confidence": 0.91, "latencyMs": 18.4 }`
  - Response (when untrained): `{ "status": "model_not_configured", "predictedGloss": null, "message": "ISL Model Not Configured — Please Complete Dataset Training." }`
- `GET /recognition/history/` (Bearer token required) → Paginated user recognition history
- `DELETE /recognition/history/{id}/` (Owner or Admin) → `204`

## Translation & Speech
- `POST /translation/` — `{ "text": "Hello", "target_language": "hi", "source_language": "en" }` → `{ "translatedText": "नमस्ते", "provider": "verified-isl-mapping" }`
- `POST /speech/generate/` — `{ "text": "नमस्ते", "language": "hi" }` → `{ "audioBase64": "...", "mimeType": "audio/mpeg" }`
- `POST /speech/transcribe/` — Multipart audio validation endpoint

## Vocabulary & Admin
- `GET /vocabulary/?search=&category=` → Paginated verified ISL entries
- `GET /vocabulary/{id}/` → Single verified ISL entry
- `GET /vocabulary/categories/` → List of ISL categories
- `GET /admin/model-report/` (Admin role required)
- `GET /admin/dataset-status/` (Admin role required)
- `GET /admin/feedback/` (Admin role required)
