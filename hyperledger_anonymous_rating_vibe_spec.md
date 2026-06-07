# 基于 Hyperledger Fabric 的匿名评分系统 — Vibe Coding 规格说明

> 目标：制作一个“用户登录 + 机器码绑定 + 匿名评分 + 多服务器高可用 + 自愿贡献节点”的许可链系统。  
> 技术底座：Hyperledger Fabric、Fabric CA/MSP、链码 Chaincode、REST API、Web 前端、Docker Compose/Kubernetes。

---

## 0. 重要边界与安全原则

本项目必须遵守以下原则：

1. **不实现绕过防火墙、隐藏流量、规避安全审计的功能。**  
   原需求中的“同时使用时不能被防火墙拦截”应理解为：使用合规、标准、可被管理员允许的网络通信方式，提高服务可达性与稳定性。

2. **普通用户主机默认只作为客户端，不自动成为服务器节点。**  
   只有用户明确选择“贡献节点 / Edge Node 模式”，阅读说明并授权后，该主机才可以加入去中心化服务网络。

3. **不得静默运行后台服务。**  
   节点程序必须有托盘图标、状态页面、退出按钮、卸载方式、日志查看方式。

4. **机器码只保存哈希值，不保存原始硬件信息。**  
   机器码用于限制一人多设备滥用，但不能成为侵犯隐私的工具。

5. **匿名评分与实名登录分离。**  
   用户可以被认证为“有资格评分”，但评分内容不能直接暴露其真实身份。

---

## 1. 项目名称

**AnonScore-Fabric：基于 Hyperledger Fabric 的匿名评分系统**

---

## 2. 核心功能

### 2.1 用户登录

用户通过账号密码、邮箱验证码、校园统一身份认证或管理员导入账号登录系统。

登录成功后，系统给用户签发访问令牌：

- `accessToken`：短期访问令牌
- `refreshToken`：长期刷新令牌
- `userId`：仅后端使用，不直接上链
- `role`：用户角色

角色包括：

| 角色 | 权限 |
|---|---|
| `admin` | 创建评分活动、查看统计、管理节点 |
| `reviewer` | 参与匿名评分 |
| `auditor` | 查看链上审计记录 |
| `edge-node` | 自愿贡献服务节点 |

---

### 2.2 登录后绑定机器码

用户首次登录后，客户端生成机器指纹。

机器指纹不直接上传原始信息，而是生成哈希：

```text
machineFingerprint = SHA256(
  normalizedHardwareInfo + userSpecificSalt + appSalt
)
```

可参与哈希的信息建议包括：

- 操作系统类型
- CPU 架构
- 主板序列号，若系统允许读取
- 磁盘序列号，若系统允许读取
- 网卡 MAC 的哈希值
- 应用安装随机 UUID

注意：

- 不要保存原始 MAC、磁盘序列号、主板序列号。
- 不要使用单一硬件字段作为机器码。
- 用户更换设备时应支持管理员审核解绑。

绑定规则：

| 规则 | 说明 |
|---|---|
| 每个用户默认绑定 1 台设备 | 可配置为 1-3 台 |
| 设备变更需要管理员审批 | 防止账号共享 |
| 机器码只保存哈希 | 保护隐私 |
| 登录时校验机器码 | 不匹配则拒绝评分，仅允许申请换绑 |

---

### 2.3 匿名评分

系统需要满足两个目标：

1. **防止重复评分**：同一用户、同一设备、同一评分活动只能评分一次。
2. **保护评分匿名性**：链上评分记录不直接包含 `userId`、姓名、账号、机器码。

推荐采用“两阶段匿名评分票据”方案。

#### 阶段 A：领取匿名评分票据

用户登录并通过机器码校验后，向后端请求评分票据。

后端生成：

```text
ratingTicket = randomUUID()
ticketHash = SHA256(ratingTicket + ratingRoundId)
```

后端只在数据库中记录：

```text
userId + ratingRoundId + hasIssuedTicket = true
```

链上只记录：

```text
ticketHash + ratingRoundId + status = issued
```

#### 阶段 B：提交匿名评分

用户提交评分时只提交：

```json
{
  "ratingRoundId": "round-001",
  "ticketHash": "...",
  "score": 5,
  "commentHash": "...",
  "commitment": "..."
}
```

链码检查：

- `ticketHash` 是否存在
- `ticketHash` 是否已经使用
- `score` 是否在合法范围内
- `ratingRoundId` 是否开放

链上记录评分结果：

```text
ratingRoundId + ticketHash + score + commentHash + timestamp
```

链上不记录：

- userId
- 用户名
- 手机号
- 邮箱
- 原始机器码
- IP 地址

#### 更高匿名性版本

如果需要更强匿名性，可以升级为：

- 盲签名评分票据
- 零知识证明
- 环签名
- Mix server 延迟提交
- 分批统计而非实时展示

MVP 阶段先实现“匿名票据 + 一次性使用 + 链上审计”。

---

## 3. 多服务器服务架构

系统由多个服务器节点提供服务，避免单点故障。

### 3.1 架构图

```text
[Web / Desktop Client]
        |
        | HTTPS / WSS over 443
        v
[API Gateway / Load Balancer]
        |
        +--------------------+
        |                    |
        v                    v
[Auth Service]        [Rating Service]
        |                    |
        v                    v
[Device Service]      [Fabric Gateway SDK]
                             |
                             v
             [Hyperledger Fabric Network]
              |           |             |
              v           v             v
          [Peer Org1] [Peer Org2] [Peer Org3]
              |           |             |
              +---- [Ordering Service] -+
```

---

### 3.2 合规网络可达性设计

为了降低被网络策略误拦截的概率，采用标准企业网络方式：

1. **客户端到服务端统一使用 HTTPS 443。**
2. **实时状态使用 WebSocket Secure，即 WSS 443。**
3. **服务器间通信使用 mTLS。**
4. **所有域名、证书、端口应在组织网络中备案。**
5. **不使用隐蔽端口、端口伪装、加密隧道规避检测。**
6. **提供管理员部署清单，方便学校、企业或实验室网络放行。**

部署建议：

| 类型 | 端口 | 用途 |
|---|---:|---|
| HTTPS API | 443 | 用户访问 |
| WSS | 443 | 实时状态 |
| Fabric Peer | 7051/8051/9051 | 服务器内网或 VPN 内使用 |
| Fabric Orderer | 7050 | 服务器内网或 VPN 内使用 |
| Prometheus | 9090 | 内网监控 |
| Grafana | 3000 | 内网监控面板 |

公网只暴露：

```text
443/tcp
```

Fabric Peer、Orderer、CA 不直接暴露给普通互联网。

---

## 4. 自愿贡献节点 / 去中心化服务网络设计

原需求中“每一个绑定机器码的主机将被用于搭建去中心化服务器网络”需要改成安全合规版本：

> 每个绑定机器码的主机都可以申请成为自愿贡献节点，但默认不会参与服务网络。只有用户主动开启 Edge Node 模式并获得管理员批准后，才加入去中心化服务网络。

---

### 4.1 节点类型

| 节点类型 | 说明 | 是否默认开启 |
|---|---|---|
| Client Node | 普通用户客户端，只评分 | 是 |
| Edge Relay Node | 转发静态资源、缓存公开数据 | 否 |
| API Worker Node | 承担部分后端 API 任务 | 否 |
| Fabric Peer Node | 参与 Fabric 背书和账本维护 | 否，仅管理员部署 |
| Observer Node | 只读同步链上数据 | 否 |

---

### 4.2 Edge Node 加入流程

1. 用户在客户端点击：`申请成为贡献节点`
2. 系统展示资源与隐私说明
3. 用户勾选同意协议
4. 客户端生成节点公私钥
5. 后端校验用户身份与机器码
6. Fabric CA 或内部 CA 为节点签发证书
7. 管理员审核节点
8. 节点加入服务发现列表
9. 调度系统按健康状态分配任务

---

### 4.3 Edge Node 资源限制

每个贡献节点必须配置资源上限：

```yaml
edgeNode:
  enabled: false
  maxCpuPercent: 20
  maxMemoryMB: 512
  maxBandwidthMbps: 5
  allowInbound: false
  relayStaticAssets: true
  relayUserPrivateData: false
  runFabricPeer: false
```

默认：

```yaml
edgeNode.enabled = false
```

---

### 4.4 服务发现

服务发现可以采用：

- Consul
- etcd
- Kubernetes Service Discovery
- 自研 Registry Service

节点上报：

```json
{
  "nodeId": "edge-abc123",
  "machineHash": "...",
  "publicKey": "...",
  "role": "edge-relay",
  "region": "cn-east",
  "health": "healthy",
  "lastHeartbeat": "2026-06-07T10:00:00Z"
}
```

---

## 5. Hyperledger Fabric 网络设计

### 5.1 组织设计

建议至少 3 个组织：

| 组织 | 职责 |
|---|---|
| OrgAdmin | 管理评分活动、节点、权限 |
| OrgReviewer | 用户评分与票据验证 |
| OrgAuditor | 审计与只读查询 |

### 5.2 节点设计

```text
OrgAdmin:
  peer0.admin.example.com

OrgReviewer:
  peer0.reviewer.example.com
  peer1.reviewer.example.com

OrgAuditor:
  peer0.auditor.example.com

OrdererOrg:
  orderer1.example.com
  orderer2.example.com
  orderer3.example.com
```

### 5.3 Channel 设计

| Channel | 用途 |
|---|---|
| `score-channel` | 评分活动、匿名票据、评分记录 |
| `audit-channel` | 管理操作审计 |

### 5.4 Private Data Collection

用于保存部分不适合公开给所有组织的数据。

建议集合：

| PDC 名称 | 内容 | 可见组织 |
|---|---|---|
| `ticketPrivateCollection` | 匿名票据元数据 | OrgAdmin, OrgReviewer |
| `devicePrivateCollection` | 设备绑定证明哈希 | OrgAdmin |
| `auditPrivateCollection` | 审核说明 | OrgAdmin, OrgAuditor |

注意：MVP 可以先不使用 PDC，先将敏感信息完全放在链下数据库中，链上只保存哈希和状态。

---

## 6. 链上数据模型

### 6.1 RatingRound

```ts
interface RatingRound {
  roundId: string;
  title: string;
  description: string;
  scoreMin: number;
  scoreMax: number;
  startTime: string;
  endTime: string;
  status: "draft" | "open" | "closed";
  createdBy: string;
  createdAt: string;
}
```

### 6.2 AnonymousTicket

```ts
interface AnonymousTicket {
  ticketHash: string;
  roundId: string;
  status: "issued" | "used" | "revoked";
  issuedAt: string;
  usedAt?: string;
}
```

### 6.3 RatingRecord

```ts
interface RatingRecord {
  recordId: string;
  roundId: string;
  ticketHash: string;
  score: number;
  commentHash?: string;
  commitment?: string;
  createdAt: string;
}
```

### 6.4 DeviceBindingProof

```ts
interface DeviceBindingProof {
  bindingId: string;
  userHash: string;
  machineHash: string;
  status: "active" | "pending_rebind" | "revoked";
  createdAt: string;
  updatedAt: string;
}
```

---

## 7. 链码接口设计

链码名称：

```text
anonymous-rating-chaincode
```

建议语言：

```text
TypeScript / Node.js
```

### 7.1 管理评分活动

```ts
createRatingRound(round: RatingRound): Promise<void>
openRatingRound(roundId: string): Promise<void>
closeRatingRound(roundId: string): Promise<void>
getRatingRound(roundId: string): Promise<RatingRound>
listRatingRounds(): Promise<RatingRound[]>
```

### 7.2 匿名票据

```ts
issueTicket(roundId: string, ticketHash: string): Promise<void>
revokeTicket(roundId: string, ticketHash: string): Promise<void>
getTicket(roundId: string, ticketHash: string): Promise<AnonymousTicket>
```

### 7.3 提交评分

```ts
submitRating(
  roundId: string,
  ticketHash: string,
  score: number,
  commentHash?: string,
  commitment?: string
): Promise<void>
```

校验逻辑：

```text
1. roundId 必须存在
2. 评分活动必须处于 open 状态
3. 当前时间必须在 startTime 与 endTime 之间
4. ticketHash 必须存在
5. ticketHash 状态必须为 issued
6. score 必须在 scoreMin 和 scoreMax 之间
7. 提交成功后 ticketHash 状态改为 used
8. 写入 RatingRecord
```

### 7.4 查询统计

```ts
getRatingStats(roundId: string): Promise<{
  count: number;
  average: number;
  distribution: Record<string, number>;
}>
```

---

## 8. 后端服务设计

建议后端使用：

```text
Node.js + NestJS + PostgreSQL + Redis + Fabric Gateway SDK
```

也可使用：

```text
Go + Gin/Fiber + PostgreSQL + Redis + Fabric SDK Go
```

---

### 8.1 服务模块

```text
backend/
  src/
    auth/
    users/
    devices/
    tickets/
    ratings/
    fabric/
    nodes/
    audit/
    common/
```

---

### 8.2 REST API

#### 用户登录

```http
POST /api/auth/login
```

请求：

```json
{
  "username": "user001",
  "password": "password"
}
```

返回：

```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "needBindDevice": true
}
```

---

#### 绑定设备

```http
POST /api/devices/bind
```

请求：

```json
{
  "machineHash": "sha256...",
  "deviceName": "Windows-Laptop",
  "clientPublicKey": "..."
}
```

返回：

```json
{
  "bindingId": "bind-001",
  "status": "active"
}
```

---

#### 校验设备

```http
POST /api/devices/verify
```

请求：

```json
{
  "machineHash": "sha256...",
  "nonce": "random-nonce",
  "signature": "client-signature"
}
```

返回：

```json
{
  "verified": true
}
```

---

#### 领取匿名票据

```http
POST /api/ratings/:roundId/ticket
```

返回：

```json
{
  "ratingTicket": "uuid-random-secret",
  "ticketHash": "sha256..."
}
```

后端动作：

```text
1. 校验用户登录状态
2. 校验机器码绑定状态
3. 检查该用户是否已经领取过本轮票据
4. 生成 ticket
5. 调用 Fabric 链码 issueTicket
6. 数据库记录 hasIssuedTicket = true
7. 返回 ticket 给客户端
```

---

#### 提交匿名评分

```http
POST /api/ratings/:roundId/submit
```

请求：

```json
{
  "ratingTicket": "uuid-random-secret",
  "score": 5,
  "comment": "optional text"
}
```

后端动作：

```text
1. 计算 ticketHash
2. comment 不直接上链，只计算 commentHash
3. 调用链码 submitRating
4. 返回交易 ID
```

返回：

```json
{
  "success": true,
  "txId": "fabric-transaction-id"
}
```

---

#### 查询评分统计

```http
GET /api/ratings/:roundId/stats
```

返回：

```json
{
  "roundId": "round-001",
  "count": 100,
  "average": 4.62,
  "distribution": {
    "1": 2,
    "2": 3,
    "3": 10,
    "4": 25,
    "5": 60
  }
}
```

---

## 9. 前端页面设计

建议使用：

```text
React + Vite + TypeScript + Tailwind CSS
```

页面：

```text
frontend/
  src/
    pages/
      LoginPage.tsx
      BindDevicePage.tsx
      RatingRoundListPage.tsx
      RatingSubmitPage.tsx
      RatingStatsPage.tsx
      AdminDashboardPage.tsx
      NodeContributionPage.tsx
    components/
    api/
    utils/
```

### 页面功能

| 页面 | 功能 |
|---|---|
| 登录页 | 账号密码登录 |
| 设备绑定页 | 展示当前机器指纹哈希，确认绑定 |
| 评分列表页 | 查看可参与评分活动 |
| 匿名评分页 | 领取票据、提交评分 |
| 统计页 | 查看匿名统计结果 |
| 管理后台 | 创建评分活动、查看节点状态 |
| 节点贡献页 | 用户自愿开启 Edge Node 模式 |

---

## 10. 桌面客户端设计

为了读取机器信息和运行可选 Edge Node，建议使用：

```text
Tauri + Rust
```

或：

```text
Electron + Node.js
```

推荐 Tauri，因为更轻量。

客户端能力：

1. 生成机器指纹哈希
2. 本地保存设备密钥
3. 登录与评分
4. 显示节点状态
5. 用户自愿开启或关闭 Edge Node
6. 提供退出和卸载入口

---

## 11. Edge Node Agent 设计

目录：

```text
edge-agent/
  src/
    main.ts
    config.ts
    heartbeat.ts
    relay.ts
    health.ts
    security.ts
```

### 11.1 配置文件

```yaml
nodeId: "edge-abc123"
enabled: false
mode: "client"
serverRegistry: "https://api.example.com/api/nodes/registry"
heartbeatIntervalSeconds: 30
maxCpuPercent: 20
maxMemoryMB: 512
maxBandwidthMbps: 5
allowRelayStaticAssets: true
allowRelayPrivateData: false
allowRunFabricPeer: false
```

### 11.2 心跳接口

```http
POST /api/nodes/heartbeat
```

请求：

```json
{
  "nodeId": "edge-abc123",
  "machineHash": "sha256...",
  "mode": "edge-relay",
  "cpu": 12,
  "memory": 300,
  "bandwidth": 1.2,
  "health": "healthy",
  "version": "0.1.0"
}
```

---

## 12. 数据库设计

使用 PostgreSQL。

### 12.1 users

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  username VARCHAR(64) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(32) NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);
```

### 12.2 device_bindings

```sql
CREATE TABLE device_bindings (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  machine_hash TEXT NOT NULL,
  device_name TEXT,
  client_public_key TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  UNIQUE(user_id, machine_hash)
);
```

### 12.3 issued_tickets

```sql
CREATE TABLE issued_tickets (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  round_id TEXT NOT NULL,
  ticket_hash TEXT NOT NULL,
  issued_at TIMESTAMP DEFAULT now(),
  UNIQUE(user_id, round_id),
  UNIQUE(ticket_hash)
);
```

注意：

- 该表会让后端知道用户是否领过票。
- 不保存原始评分内容。
- 如果需要更强匿名，应使用盲签名，避免后端知道 ticketHash 与 userId 的对应关系。

### 12.4 edge_nodes

```sql
CREATE TABLE edge_nodes (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  machine_hash TEXT NOT NULL,
  node_public_key TEXT NOT NULL,
  mode VARCHAR(32) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  last_heartbeat_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT now()
);
```

---

## 13. Fabric Chaincode 伪代码

```ts
import { Context, Contract } from 'fabric-contract-api';

export class AnonymousRatingContract extends Contract {
  async createRatingRound(ctx: Context, roundJson: string) {
    const round = JSON.parse(roundJson);
    const exists = await ctx.stub.getState(`round:${round.roundId}`);
    if (exists && exists.length > 0) {
      throw new Error('Rating round already exists');
    }
    round.status = 'draft';
    round.createdAt = new Date().toISOString();
    await ctx.stub.putState(`round:${round.roundId}`, Buffer.from(JSON.stringify(round)));
  }

  async openRatingRound(ctx: Context, roundId: string) {
    const roundBytes = await ctx.stub.getState(`round:${roundId}`);
    if (!roundBytes || roundBytes.length === 0) throw new Error('Round not found');
    const round = JSON.parse(roundBytes.toString());
    round.status = 'open';
    await ctx.stub.putState(`round:${roundId}`, Buffer.from(JSON.stringify(round)));
  }

  async issueTicket(ctx: Context, roundId: string, ticketHash: string) {
    const ticketKey = `ticket:${roundId}:${ticketHash}`;
    const exists = await ctx.stub.getState(ticketKey);
    if (exists && exists.length > 0) throw new Error('Ticket already exists');

    const ticket = {
      ticketHash,
      roundId,
      status: 'issued',
      issuedAt: new Date().toISOString()
    };

    await ctx.stub.putState(ticketKey, Buffer.from(JSON.stringify(ticket)));
  }

  async submitRating(ctx: Context, roundId: string, ticketHash: string, scoreStr: string, commentHash: string = '') {
    const roundBytes = await ctx.stub.getState(`round:${roundId}`);
    if (!roundBytes || roundBytes.length === 0) throw new Error('Round not found');

    const round = JSON.parse(roundBytes.toString());
    if (round.status !== 'open') throw new Error('Round is not open');

    const score = Number(scoreStr);
    if (score < round.scoreMin || score > round.scoreMax) {
      throw new Error('Invalid score');
    }

    const ticketKey = `ticket:${roundId}:${ticketHash}`;
    const ticketBytes = await ctx.stub.getState(ticketKey);
    if (!ticketBytes || ticketBytes.length === 0) throw new Error('Ticket not found');

    const ticket = JSON.parse(ticketBytes.toString());
    if (ticket.status !== 'issued') throw new Error('Ticket already used or revoked');

    const txId = ctx.stub.getTxID();
    const record = {
      recordId: txId,
      roundId,
      ticketHash,
      score,
      commentHash,
      createdAt: new Date().toISOString()
    };

    ticket.status = 'used';
    ticket.usedAt = new Date().toISOString();

    await ctx.stub.putState(ticketKey, Buffer.from(JSON.stringify(ticket)));
    await ctx.stub.putState(`rating:${roundId}:${txId}`, Buffer.from(JSON.stringify(record)));
  }
}
```

---

## 14. 推荐项目目录

```text
anonscore-fabric/
  README.md
  docker-compose.yml
  .env.example

  frontend/
    package.json
    src/

  desktop-client/
    src-tauri/
    src/

  backend/
    package.json
    src/
      auth/
      devices/
      ratings/
      fabric/
      nodes/
      audit/

  chaincode/
    anonymous-rating/
      package.json
      src/
        contract.ts
        index.ts
      test/

  fabric-network/
    organizations/
    configtx/
    scripts/
      up.sh
      down.sh
      create-channel.sh
      deploy-chaincode.sh

  edge-agent/
    package.json
    src/

  docs/
    architecture.md
    api.md
    security.md
```

---

## 15. docker-compose MVP 组件

MVP 阶段先启动：

```text
PostgreSQL
Redis
Backend API
Frontend
Fabric test network
Chaincode
```

后续再加入：

```text
Edge Agent
Prometheus
Grafana
Kubernetes
```

---

## 16. .env.example

```env
APP_ENV=development
APP_PORT=3000
APP_BASE_URL=https://localhost

DATABASE_URL=postgresql://postgres:postgres@localhost:5432/anonscore
REDIS_URL=redis://localhost:6379

JWT_SECRET=replace-with-strong-secret
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d

MACHINE_APP_SALT=replace-with-random-salt
TICKET_HASH_SALT=replace-with-random-salt

FABRIC_CHANNEL_NAME=score-channel
FABRIC_CHAINCODE_NAME=anonymous-rating-chaincode
FABRIC_MSP_ID=OrgReviewerMSP
FABRIC_GATEWAY_ENDPOINT=grpcs://localhost:7051
FABRIC_TLS_CERT_PATH=./fabric-network/organizations/peerOrganizations/org1.example.com/tlsca/tlsca.org1.example.com-cert.pem
FABRIC_CERT_PATH=./wallet/cert.pem
FABRIC_KEY_PATH=./wallet/key.pem

EDGE_NODE_DEFAULT_ENABLED=false
```

---

## 17. Vibe Coding 执行提示词

可以把下面内容直接复制给 Cursor、Claude Code、Codex 或其他 AI 编程工具。

### 17.1 第一步：生成项目骨架

```text
请根据以下要求生成一个 Monorepo 项目：

项目名：anonscore-fabric
技术栈：
- frontend: React + Vite + TypeScript + Tailwind CSS
- backend: NestJS + TypeScript + PostgreSQL + Redis
- chaincode: Hyperledger Fabric Chaincode with TypeScript
- desktop-client: Tauri + React + TypeScript
- edge-agent: Node.js + TypeScript

要求：
1. 创建完整目录结构。
2. 每个子项目都有 package.json。
3. backend 实现 auth、devices、ratings、fabric、nodes 模块。
4. frontend 实现 Login、BindDevice、RatingList、RatingSubmit、Stats、AdminDashboard、NodeContribution 页面。
5. chaincode 实现 createRatingRound、openRatingRound、issueTicket、submitRating、getRatingStats。
6. edge-agent 默认 disabled，不得自动启动贡献节点功能。
7. 所有服务都读取 .env 配置。
8. 生成 README，说明如何本地启动。
```

---

### 17.2 第二步：实现后端登录和机器码绑定

```text
请在 backend 中实现用户登录与机器码绑定：

1. 使用 NestJS。
2. 使用 PostgreSQL。
3. users 表字段：id、username、password_hash、role、created_at。
4. device_bindings 表字段：id、user_id、machine_hash、device_name、client_public_key、status、created_at、updated_at。
5. 实现接口：
   - POST /api/auth/login
   - POST /api/devices/bind
   - POST /api/devices/verify
6. 登录后返回 JWT。
7. 绑定设备时只保存 machineHash，不保存原始硬件信息。
8. 如果用户已有 active 设备，则禁止重复绑定，返回需要申请换绑。
9. 所有接口添加 DTO、校验、错误处理。
10. 写单元测试。
```

---

### 17.3 第三步：实现匿名评分票据

```text
请在 backend 和 chaincode 中实现匿名评分票据机制：

1. 用户通过 POST /api/ratings/:roundId/ticket 领取票据。
2. 后端校验 JWT 和设备绑定状态。
3. 每个 userId + roundId 只能领取一次。
4. 后端生成 ratingTicket = crypto.randomUUID()。
5. 计算 ticketHash = SHA256(ratingTicket + roundId + TICKET_HASH_SALT)。
6. 后端调用 Fabric 链码 issueTicket(roundId, ticketHash)。
7. 后端数据库 issued_tickets 只记录 userId、roundId、ticketHash、issued_at。
8. 用户提交评分时，后端重新计算 ticketHash。
9. 后端调用链码 submitRating(roundId, ticketHash, score, commentHash)。
10. 链码必须防止 ticketHash 重复使用。
```

---

### 17.4 第四步：实现 Fabric 链码

```text
请实现 Hyperledger Fabric TypeScript 链码 anonymous-rating-chaincode：

需要的函数：
- createRatingRound(roundJson)
- openRatingRound(roundId)
- closeRatingRound(roundId)
- issueTicket(roundId, ticketHash)
- submitRating(roundId, ticketHash, score, commentHash)
- getRatingStats(roundId)

要求：
1. 评分活动不存在时不能提交。
2. 评分活动不是 open 状态时不能提交。
3. score 必须在 scoreMin 与 scoreMax 之间。
4. ticketHash 必须存在且状态为 issued。
5. 提交成功后 ticketHash 状态改为 used。
6. 链上不保存 userId、username、machineHash、IP。
7. 编写链码单元测试。
```

---

### 17.5 第五步：实现前端页面

```text
请实现 React 前端页面：

页面包括：
1. LoginPage：登录。
2. BindDevicePage：显示机器码哈希并绑定。
3. RatingRoundListPage：展示可参与评分活动。
4. RatingSubmitPage：领取匿名票据并提交评分。
5. RatingStatsPage：展示评分统计图。
6. AdminDashboardPage：创建评分活动、开启/关闭活动。
7. NodeContributionPage：展示贡献节点说明，默认关闭，用户可申请开启。

要求：
- 使用 TypeScript。
- 使用 Tailwind CSS。
- 使用 Axios 封装 API。
- JWT 存储要注意安全，优先使用 httpOnly cookie，MVP 可用 localStorage 但要标注风险。
- 所有错误要有用户提示。
```

---

### 17.6 第六步：实现 Edge Node 安全框架

```text
请实现 edge-agent 的安全框架，但不要实现任何绕过防火墙或隐藏流量的功能。

要求：
1. 默认 enabled=false。
2. 用户必须在前端 NodeContributionPage 明确同意后才能开启。
3. agent 启动后只连接官方 API Gateway 的 HTTPS 443。
4. agent 定时向 /api/nodes/heartbeat 上报状态。
5. agent 不转发用户隐私数据。
6. agent 不自动开放本地端口。
7. agent 提供 stop 命令。
8. agent 有资源限制配置：CPU、内存、带宽。
9. 后端 nodes 模块实现节点注册、审核、心跳、禁用。
10. 编写安全说明文档 docs/security.md。
```

---

## 18. MVP 验收标准

### 18.1 用户功能

- [ ] 用户可以登录
- [ ] 首次登录后可以绑定设备
- [ ] 未绑定设备不能评分
- [ ] 设备不匹配不能评分
- [ ] 用户可以领取匿名评分票据
- [ ] 用户可以匿名提交评分
- [ ] 同一用户同一活动不能重复领取票据
- [ ] 同一 ticketHash 不能重复评分

### 18.2 管理功能

- [ ] 管理员可以创建评分活动
- [ ] 管理员可以开启评分活动
- [ ] 管理员可以关闭评分活动
- [ ] 管理员可以查看统计结果
- [ ] 管理员不能直接看到某个用户给了几分

### 18.3 区块链功能

- [ ] 链码可以部署
- [ ] 链码可以创建评分活动
- [ ] 链码可以发行 ticketHash
- [ ] 链码可以校验 ticketHash
- [ ] 链码可以记录评分
- [ ] 链码可以防止重复评分

### 18.4 节点功能

- [ ] 普通客户端不会默认成为服务器节点
- [ ] 用户可申请成为贡献节点
- [ ] 管理员可审核贡献节点
- [ ] 节点可上报心跳
- [ ] 管理员可禁用节点

---

## 19. 安全检查清单

- [ ] 不保存原始机器码
- [ ] 不保存明文密码
- [ ] 不在链上保存 userId
- [ ] 不在链上保存 IP
- [ ] 不在链上保存原始评论内容
- [ ] ticketHash 一次性使用
- [ ] 管理员操作写入审计日志
- [ ] Fabric 节点使用 TLS
- [ ] 后端服务使用 HTTPS
- [ ] 贡献节点默认关闭
- [ ] 贡献节点可退出、可卸载
- [ ] 不实现防火墙绕过、流量隐藏、端口伪装

---

## 20. 后续增强方向

1. 使用盲签名提升匿名票据隐私性。
2. 使用零知识证明证明“我有资格评分但不暴露身份”。
3. 使用 Private Data Collection 存储部分组织可见数据。
4. 使用 Kubernetes 部署多组织 Fabric 网络。
5. 使用 Prometheus + Grafana 监控节点。
6. 引入分批统计，防止通过提交时间反推评分者身份。
7. 引入评论加密存储，仅允许指定审计方解密。
8. 支持多维评分，例如公平性、质量、创新性、完成度。

---

## 21. 推荐开发顺序

```text
1. 先做单机 Web MVP
2. 再接入 PostgreSQL 和登录
3. 再做机器码绑定
4. 再做匿名票据
5. 再接入 Fabric test network
6. 再写链码
7. 再做多服务器部署
8. 最后做 Edge Node 自愿贡献网络
```

不要一开始就做完整去中心化网络，否则调试成本很高。

---

## 22. 参考资料

- Hyperledger Fabric 官方文档：企业级许可链、模块化架构、隐私与可扩展性。
- Fabric MSP：用于定义组织内可信身份与证书规则。
- Fabric Endorsement Policy：用于规定哪些组织的 Peer 需要背书交易。
- Fabric Private Data Collection：用于限制敏感数据只在部分组织间共享。
- Fabric Chaincode Lifecycle：用于多组织共同批准和部署链码。

---

## 23. 给开发工具的总提示词

```text
你是资深区块链全栈工程师。请根据本 Markdown 文档实现一个基于 Hyperledger Fabric 的匿名评分系统。核心要求：用户登录后绑定机器码，机器码只保存哈希；用户通过匿名票据评分；链上不保存 userId、用户名、原始机器码、IP；使用 Fabric 链码防止重复评分；系统支持多服务器部署；贡献节点必须默认关闭且需要用户明确同意，不允许实现任何绕过防火墙、隐藏流量、端口伪装或静默后台运行功能。请按 MVP 优先原则生成可运行代码、README、测试和 Docker 启动方式。
```
