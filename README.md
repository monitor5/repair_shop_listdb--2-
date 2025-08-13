# 수리점 관리 시스템 (Repair Shop Management System)


## 📋 프로젝트 개요
수리점에서 고객 수리 접수 및 현황을 실시간으로 관리할 수 있는 인트라넷 전용 웹 시스템

- **작성일**: 2025년 8월 12일
- **버전**: v1.0
- **대상**: 개발팀 및 시스템 관리자
- **목적**: 실시간 데이터 관리, 차트/테이블 표시, XLSX 다운로드, 인쇄 지원
- **운영 환경**: 사내 인트라넷 (외부 인터넷 접근 불가)

## 🚀 기술 스택
- **Frontend**: React + TypeScript + Ant Design
- **Backend**: FastAPI + SQLAlchemy + Socket.IO
- **Database**: PostgreSQL (운영) / SQLite (개발)
- **Container**: Docker + Docker Compose
- **Charts**: Chart.js
- **File Export**: SheetJS (xlsx)
- **Real-time**: WebSocket (Socket.IO)

## 📁 프로젝트 구조
```
bongr/
├── backend/                    # FastAPI 백엔드
│   ├── app/
│   │   ├── __init__.py
│   │   └── main.py            # 메인 애플리케이션 (Socket.IO 포함)
│   ├── Dockerfile
│   └── requirements.txt       # Python 의존성
├── frontend/                   # React + TypeScript 프론트엔드
│   ├── src/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   ├── index.tsx
│   │   └── index.css
│   ├── public/
│   │   └── index.html         # 인쇄 최적화 스타일 포함
│   ├── Dockerfile
│   ├── package.json           # Node.js 의존성
│   └── tsconfig.json          # TypeScript 설정
├── database/
│   └── schema.sql             # 완전한 DB 스키마 (샘플 데이터 포함)
├── docker/
│   └── nginx/
│       ├── nginx.conf
│       └── conf.d/default.conf # 프록시 설정
├── docs/
│   └── DEPLOYMENT.md          # 배포 가이드
├── docker-compose.yml         # 전체 서비스 오케스트레이션
├── .gitignore                 # Git 제외 파일
└── README.md                  # 프로젝트 문서
```

## 🖥️ 시스템 환경 정보

### 개발/테스트 환경
- **운영체제**: Windows 11
- **아키텍처**: x86_64 (64-bit)
- **호스트명**: DESKTOP-FGURF2P
- **사용자**: uhyun

### 하드웨어 사양
- **CPU**: AMD Eng Sample: 100-000000057-04_31/22_N(EPYC 7452 ES) (64 cores)
- **메모리**: 224GB RAM
- **디스크**: 1007GB (사용량: 37GB, 가용: 919GB)

### 네트워크 환경
- **환경**: 인트라넷 전용 (외부 인터넷 접근 차단)

## 🛠️ 설치된 개발 도구

### 핵심 개발 도구
| 도구명 | 버전 | 설치 경로 | 용도 |
|--------|------|----------|------|
| **Node.js** | v20.19.4 | `/usr/bin/node` | 프론트엔드 개발 및 빌드 |
| **npm** | 10.8.2 | `/usr/bin/npm` | JavaScript 패키지 관리 |
| **Python** | 3.12.3 | `/usr/bin/python3` | FastAPI 백엔드 개발 |
| **pip** | 24.0 | `/usr/bin/pip3` | Python 패키지 관리 |
| **Git** | 2.43.0 | `/usr/bin/git` | 버전 관리 |

### 컨테이너 도구
| 도구명 | 버전 | 설치 경로 | 용도 |
|--------|------|----------|------|
| **Docker** | 28.3.3 | `/usr/bin/docker` | 컨테이너화 |
| **Docker Compose** | v2.39.1 | `/usr/libexec/docker/cli-plugins/docker-compose` | 멀티 컨테이너 관리 |

### 데이터베이스
| 도구명 | 버전 | 설치 경로 | 용도 |
|--------|------|----------|------|
| **PostgreSQL** | 16.9 | `/usr/bin/psql` | 메인 데이터베이스 |

## 🔧 개발 환경 설정

### 1. 시스템 준비

#### 필수 도구 설치 (이미 완료됨)
```bash
# 시스템 업데이트
sudo apt update && sudo apt upgrade -y

# Node.js 설치 (NodeSource 레포지토리)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Python 및 개발 도구 설치
sudo apt install -y python3-pip python3-venv python3-dev build-essential

# 데이터베이스 설치
sudo apt install -y postgresql postgresql-contrib sqlite3

# Docker 설치
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Git 설치 (기본 포함)
sudo apt install -y git
```

#### Docker 설치 확인
```bash
docker --version
docker-compose --version
```

### 2. 의존성 설치

#### 백엔드 설정
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
```

#### 프론트엔드 설정
```bash
cd frontend
npm install
```

### 3. 데이터베이스 설정
```bash
# PostgreSQL 서비스 시작
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

## 🚀 애플리케이션 실행

### Docker Compose 사용 (권장)

#### 개발 환경 실행
```bash
# 전체 서비스 시작
docker-compose up -d

# 로그 확인
docker-compose logs -f
```

#### 운영 환경 실행
```bash
# Nginx 포함 운영 환경
docker-compose --profile production up -d

# 서비스 상태 확인
docker-compose ps
```

### 개별 실행

#### 백엔드 실행
```bash
cd backend
source venv/bin/activate
uvicorn app.main:socket_app --reload --host 0.0.0.0 --port 8000
```

#### 프론트엔드 실행
```bash
cd frontend
npm start
```

## 🌐 서비스 접속

### 애플리케이션 URL
- **프론트엔드**: 
  - 개발: http://localhost:3000
  - 운영: http://localhost
- **백엔드 API**: http://localhost:8000
- **API 문서**: http://localhost:8000/api/docs

### 헬스 체크
```bash
# 백엔드 헬스 체크
curl http://localhost:8000/health

# 데이터베이스 연결 확인
docker-compose exec postgres psql -U repairshop -d repair_shop_db -c "SELECT 1;"
```

## 📊 주요 기능
- ✅ 수리 접수 데이터 CRUD
- ✅ 실시간 데이터 동기화 (WebSocket)
- ✅ 검색 및 필터링
- ✅ 차트 및 통계 대시보드
- ✅ Excel (XLSX) 다운로드
- ✅ 인쇄 기능
- ✅ 반응형 UI
- ✅ 한국어 지원

## 📋 성능 요구사항

### 시스템 성능
- **응답 시간**: 
  - 페이지 로딩: 3초 이내
  - 데이터 조회: 1초 이내
  - 실시간 동기화: 500ms 이내
- **동시 사용자**: 최대 30명
- **데이터 용량**: 연간 20,000건 기준

### 현재 테스트 환경 vs 요구사항
| 항목 | 최소 요구사항 | 현재 테스트 환경 | 상태 |
|------|---------------|------------------|------|
| CPU | 2 cores | 64 cores | ✅ 충분 |
| 메모리 | 4GB | 109GB | ✅ 충분 |
| 디스크 | 100GB | 919GB 가용 | ✅ 충분 |
| OS | Ubuntu 20.04+ | Ubuntu 24.04.3 LTS | ✅ 충분 |

## 🔧 문제 해결

### 일반적인 문제

#### 포트 충돌
```bash
# 사용 중인 포트 확인
sudo netstat -tulpn | grep :8000
sudo netstat -tulpn | grep :3000

# 프로세스 종료
sudo kill -9 <PID>
```

#### 데이터베이스 연결 오류
```bash
# PostgreSQL 상태 확인
sudo systemctl status postgresql

# 컨테이너 로그 확인
docker-compose logs postgres
```

#### 권한 문제
```bash
# Docker 그룹 추가
sudo usermod -aG docker $USER
newgrp docker

# 파일 권한 수정
chmod +x scripts/*.sh
```

### 컨테이너 재시작
```bash
# 특정 서비스 재시작
docker-compose restart backend
docker-compose restart frontend

# 전체 재시작
docker-compose down
docker-compose up -d
```

## 📊 모니터링

### 로그 확인
```bash
# 실시간 로그 모니터링
docker-compose logs -f --tail=100

# 특정 서비스 로그
docker-compose logs backend
docker-compose logs postgres
```

### 리소스 사용량
```bash
# 컨테이너 리소스 사용량
docker stats

# 시스템 리소스
htop
df -h
```

## 🔒 보안 설정

### 네트워크 보안
```bash
# 방화벽 설정 (필요시)
sudo ufw enable
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw deny from any to any port 22
```

### 데이터베이스 보안
```bash
# PostgreSQL 비밀번호 변경
docker-compose exec postgres psql -U repairshop -d repair_shop_db
ALTER USER repairshop WITH PASSWORD 'new_secure_password';
```

## 📈 성능 최적화

### Nginx 튜닝
```nginx
# worker_processes를 CPU 코어 수에 맞게 조정
worker_processes auto;

# 연결 수 증가
worker_connections 2048;
```

### PostgreSQL 튜닝
```sql
-- 메모리 설정 (available RAM의 25%)
shared_buffers = '2GB'
effective_cache_size = '8GB'

-- 동시 연결 수
max_connections = 100
```

## 🔄 백업 및 복구

### 데이터베이스 백업
- **앱 내에서, 전체 데이터베이스를 다운로드 받고, 업로드 할 수 있도록 제작**
- 앱 내에서, 데이터 베이스를 초기화 할 수 있는 버튼도 제공 (*설정창 내*)


## 🎯 개발 일정
- **Week 1**: 프로젝트 설정 + 기본 CRUD ✅
- **Week 2**: 실시간 동기화 + 검색 기능
- **Week 3**: Excel 다운로드 + 인쇄 기능
- **Week 4**: 테스트 + 배포

## 📝 데이터 구조

### 수리 접수 데이터 항목
| 필드명 | 데이터 타입 | 필수 여부 | 설명 |
|--------|-------------|-----------|------|
| 모델명 | TEXT | 필수 | 수리 대상 제품의 모델명 |
| 이름 | TEXT | 필수 | 고객 이름 |
| 제조번호(S/N) | TEXT | 필수 | 제품 시리얼 넘버 |
| 주소 | TEXT | 필수 | 고객 주소 |
| 전화번호 | TEXT | 필수 | 고객 연락처 |
| 접수날짜 | DATE | 자동생성 | 수리 접수 일시 |
| 고장내용 | TEXT | 필수 | 고장 증상 및 상세 내용 |

## 📞 지원 및 연락처

- **개발팀**: 010-5477-6060
- **시스템 관리자**: uhyun@DESKTOP-FGURF2P
- **환경 설정 완료일**: 2025년 8월 12일

## 📝 변경 이력

| 날짜 | 버전 | 변경사항 | 작성자 |
|------|------|----------|--------|
| 2025-08-13 | v0.1 | 초기 환경 구성 및 프로젝트 생성 | uhyun |

---

*수리점 관리 시스템 v1.0 - 인트라넷 전용 웹 애플리케이션*