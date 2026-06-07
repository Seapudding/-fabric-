# AnonScore-Fabric — 基于 Hyperledger Fabric 的匿名评分系统

> 一个"用户登录 + 机器码绑定 + 匿名评分 + 多服务器高可用 + 自愿贡献节点"的许可链系统。

## 技术栈

| 组件 | 技术 |
|------|------|
| 前端 | React + Vite + TypeScript + Tailwind CSS |
| 后端 | NestJS + TypeScript + PostgreSQL + Redis |
| 链码 | Hyperledger Fabric Chaincode (TypeScript/Node.js) |
| 桌面客户端 | Tauri + React + TypeScript |
| Edge Agent | Node.js + TypeScript |
| 区块链 | Hyperledger Fabric (许可链) |

## 目录结构

```
anonscore-fabric/
├── frontend/          # Web 前端
├── desktop-client/    # 桌面客户端 (Tauri)
├── backend/           # 后端 API 服务
├── chaincode/         # Fabric 链码
├── fabric-network/    # Fabric 网络配置
├── edge-agent/        # 自愿贡献节点 Agent
├── docs/              # 文档
├── docker-compose.yml # MVP 部署
└── .env.example       # 环境变量模板
```

## 快速启动

### 前置要求

- Node.js >= 18
- Docker & Docker Compose
- PostgreSQL 14+（Docker 模式会自动启动）
- Redis 7+（Docker 模式会自动启动）

### 1. 环境配置

```bash
cp .env.example .env
# 按需编辑 .env
```

### 2. 快速演示模式

适合答辩现场快速预览，后端使用本地 deterministic ledger 模式，页面和业务流程完整可用。

```bash
# .env 中保持 FABRIC_ENABLED=false
docker-compose up -d
```

访问：

- 前端: http://localhost:5173
- 后端 API: http://localhost:3000/api

演示账号：

- 管理员: `admin / admin123`
- 评分用户: `user001 / password`

### 3. 真实 Fabric 模式

适合展示区块链部署能力。先准备 Hyperledger Fabric samples，然后设置 `FABRIC_TEST_NETWORK_DIR` 指向 `fabric-samples/test-network`。

```bash
fabric-network/scripts/up.sh
fabric-network/scripts/create-channel.sh score-channel
fabric-network/scripts/deploy-chaincode.sh score-channel
fabric-network/scripts/import-identity.sh
```

然后将 `.env` 中的配置改为：

```env
FABRIC_ENABLED=true
FABRIC_CONNECTION_PROFILE=./fabric-network/connection-org1.json
FABRIC_WALLET_PATH=./wallet
FABRIC_IDENTITY=appUser
```

## 开发

```bash
# 后端
cd backend && npm install && npm run start:dev

# 前端
cd frontend && npm install && npm run dev

# 链码测试
cd chaincode/anonymous-rating && npm install && npm test

# 全量验证
cd backend && npm test && npm run build
cd frontend && npm run build
cd chaincode/anonymous-rating && npm test && npm run build
```

## 安全原则

- 机器码只保存哈希值，不保存原始硬件信息
- 链上不记录 userId、用户名、IP、原始评论
- ticketHash 一次性使用，防重复评分
- 贡献节点默认关闭，需用户明确同意
- 不使用隐端口、不规避防火墙检测

## 许可证

MIT
