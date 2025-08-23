# 📋 List Management System

수리점 접수·현황 관리를 위한 경량 웹 애플리케이션. 프론트엔드와 백엔드를 하나의 컨테이너로 빌드/운영하며, 선택적으로 Nginx 리버스 프록시를 사용할 수 있습니다.

## ✅ 현재 상태 요약 (이전 문서 대비 주요 변경점)
- **DB**: PostgreSQL 가정 → 현재는 기본값으로 SQLite 사용 (`./test.db` 또는 컨테이너 내부 `/app/data/repair_shop.db`).
- **엔드포인트 경로**: `/api/health` 제공. CRUD는 `/repair_requests/` 및 `/service_center/` 루트 경로에 존재(이전 문서의 `/api/*`와 다름).
- **프론트엔드 정적 파일**: Docker 빌드 시 `frontend/dist`가 `backend/static`로 복사되어 FastAPI가 루트(`/`)에서 서빙.
- **배포 방식**: 단일 Docker 이미지에 FE/BE 포함. `docker-compose.yml`에 Nginx는 선택적 프로파일(`production`).
- **실시간**: Socket.IO는 `/socket.io` 경로. 프론트 설정은 `frontend/src/config.ts`에서 포트 8000 백엔드로 연결.

## 🚀 빠른 시작

### Windows
```bash
deploy.bat
```

### Linux/macOS
```bash
chmod +x deploy.sh
./deploy.sh
```

### 접속
- **웹 인터페이스**: http://localhost:8000
- **API 문서 (FastAPI 기본 docs 비활성화 시 미표시일 수 있음)**: http://localhost:8000/docs
- **헬스체크**: http://localhost:8000/api/health

## 🧱 아키텍처
- **Frontend**: React + TypeScript + Vite + Ant Design
- **Backend**: FastAPI + SQLAlchemy + Socket.IO
- **Database**: SQLite (기본)
- **Container**: Docker + Docker Compose
- **옵션**: Nginx 리버스 프록시(프로덕션 프로파일)

정적 프론트엔드 빌드는 Docker 멀티스테이지에서 생성되어 최종 이미지의 `./static`으로 복사되고, FastAPI가 루트 경로로 서빙합니다.

## 📁 프로젝트 구조
```
배포 실험/
├── backend/
│   ├── main.py            # FastAPI 앱, Socket.IO, 정적 서빙
│   ├── models.py          # SQLAlchemy 모델 (ServiceCenter, RepairRequest)
│   ├── schemas.py         # Pydantic 스키마
│   ├── database.py        # SQLite 연결 (기본: ./test.db)
│   └── requirements.txt   # 백엔드 의존성
├── frontend/
│   ├── src/config.ts      # API/Socket 연결 설정 (http://<host>:8000)
│   └── ...                # Vite 기반 FE 소스
├── Dockerfile             # FE/BE 멀티스테이지 빌드
├── docker-compose.yml     # 앱 서비스(+ 선택적 Nginx) 오케스트레이션
├── nginx.conf             # Nginx 리버스 프록시 설정 (옵션)
├── deploy.sh / deploy.bat # 원클릭 배포 스크립트
└── README.md
```

## ⚙️ 환경 변수
컨테이너 실행 시 다음이 기본 설정됩니다.
- `PYTHONPATH=/app`
- `DATABASE_URL=sqlite:///data/repair_shop.db` (compose 파일에서 설정)

로컬 `backend/database.py`는 기본적으로 `sqlite:///./test.db`를 사용합니다. Docker로 실행 시 compose의 `DATABASE_URL`이 적용되고 볼륨 `./data:/app/data`에 DB가 저장됩니다.

## 🗄️ 데이터베이스
- 기본: SQLite
- 파일 위치: 로컬 개발은 `backend/test.db` (상대경로 `./test.db`), Docker 실행은 `./data/repair_shop.db`
- 마이그레이션: 앱 시작 시 간단한 스키마 보정 체크 수행(구 스키마 감지 메시지 출력 가능)

## 🔌 API 개요
백엔드 루트는 포트 8000입니다.

- 헬스체크
  - `GET /api/health` → `{ "status": "ok" }`

- 수리 접수(RepairRequest)
  - `POST /repair_requests/`
  - `GET /repair_requests/`
  - `GET /repair_requests/{receipt_number}`
  - `PUT /repair_requests/{receipt_number}`
  - `DELETE /repair_requests/{receipt_number}`

- 서비스 센터(ServiceCenter)
  - `GET /service_center/` (없으면 기본값 생성)
  - `PUT /service_center/{id}`

- 실시간 업데이트
  - Socket.IO 네임스페이스: `/socket.io`
  - 서버가 CRUD 이후 `update` 이벤트 브로드캐스트

## 🧪 수동 실행 (개발)

### 백엔드만 실행
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 프론트엔드 개발 서버
```bash
cd frontend
npm install
npm run dev
```
프론트는 기본적으로 `http://<host>:8000` 백엔드에 연결하도록 설정되어 있습니다(`frontend/src/config.ts`).

## 🐳 Docker로 실행 (권장)

### 빌드 및 실행
```bash
# 최초 또는 업데이트 시
docker-compose build
docker-compose up -d

# 상태 및 로그
docker-compose ps
docker-compose logs -f
```

### 프로덕션(Nginx 포함) 실행
```bash
docker-compose --profile production up -d
```
Nginx는 80/443 포트를 노출하며, 백엔드 `repair-shop-app:8000`으로 프록시합니다. WebSocket(`/socket.io`)과 `/api/`에 대한 프록시/레이트리밋이 설정되어 있습니다.

## 🧰 배포 스크립트
- Windows: `deploy.bat`
- Linux/macOS: `deploy.sh`

두 스크립트 모두 Docker/Docker Compose 존재 여부를 확인하고, `data` 디렉토리를 생성 후 빌드·실행까지 자동화합니다.

## 🗂️ 주요 기능
- 수리 접수 데이터 CRUD
- 실시간 데이터 동기화(Socket.IO)
- 검색/필터링, XLSX 다운로드, 인쇄 지원(프론트 의존성 포함)
- 반응형 UI

## 🔒 보안/운영 참고
- Nginx 사용 시 기본 보안 헤더 및 gzip, rate limit 설정 포함(`nginx.conf`).
- 방화벽, 인증, HTTPS(인증서 마운트)는 운영 환경 정책에 맞춰 별도 구성 필요.

## ❗ 문제 해결
- 포트 충돌 확인
  - Windows: `netstat -ano | findstr :8000`
  - Linux/macOS: `sudo netstat -tulpn | grep :8000`
- 컨테이너 재시작/정리
  - `docker-compose restart`
  - `docker-compose down && docker-compose up -d`
- 로그 확인: `docker-compose logs -f`


## 📝 변경 이력

| 날짜 | 버전 | 변경사항 | 작성자 |
|------|------|----------|--------|
| 2025-08-13 | v0.1 | 초기 환경 구성 및 프로젝트 생성 | uhyun |
| 2025-08-16 | v0.9 | 배포 실험 start, 사용환경 테스트 | uhyun |
| 2025-08-19 | v1.0 | 피드백 수용, 접수증 시스템 업데이트 | uhyun |
| 2025-08-23 | v1.2 | 접수증 시스템, 데이터베이스 관리 시스템 | uhyun |
---
List Management System — 간단하고 효율적인 리스트 관리 도구


