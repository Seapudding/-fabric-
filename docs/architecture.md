# AnonScore-Fabric 架构文档

## 系统概述

基于 Hyperledger Fabric 的匿名评分系统，实现用户登录、机器码绑定、匿名评分、多服务器高可用、自愿贡献节点等功能。

系统支持两种运行模式：

- 快速演示模式：`FABRIC_ENABLED=false`，后端使用本地 deterministic ledger，保证课堂答辩现场可稳定预览。
- 真实 Fabric 模式：`FABRIC_ENABLED=true`，后端通过 `fabric-network` SDK 读取 connection profile、wallet identity，并调用链码交易。

## 架构图

```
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

## 技术栈

| 组件 | 技术 |
|------|------|
| 前端 | React + Vite + TypeScript + Tailwind CSS |
| 后端 | NestJS + TypeScript + PostgreSQL + Redis |
| 链码 | Hyperledger Fabric Chaincode (TypeScript/Node.js) |
| 桌面客户端 | Tauri + React + TypeScript |
| Edge Agent | Node.js + TypeScript |

## 匿名评分流程

### 阶段 A：领取匿名评分票据

1. 用户登录并通过机器码校验
2. 向后端请求评分票据: `POST /api/ratings/:roundId/ticket`
3. 后端生成 `ratingTicket = randomUUID()`
4. 计算 `ticketHash = SHA256(ratingTicket + roundId + TICKET_HASH_SALT)`
5. 后端记录 `userId + roundId + hasIssuedTicket = true`
6. 链上记录 `ticketHash + roundId + status = issued`

### 阶段 B：提交匿名评分

1. 用户提交 `{ ratingTicket, score, comment }`
2. 后端重新计算 `ticketHash`
3. 评论只保存 `commentHash = SHA256(comment)`
4. 调用链码 `submitRating(roundId, ticketHash, score, commentHash)`
5. 链码校验并记录评分（不含 userId、IP、原始评论）

## Fabric 接入

后端 `FabricService` 在真实 Fabric 模式下执行以下步骤：

1. 读取 `FABRIC_CONNECTION_PROFILE` 指向的 connection profile
2. 读取 `FABRIC_WALLET_PATH` 中的 `FABRIC_IDENTITY`
3. 连接 `FABRIC_CHANNEL_NAME`
4. 获取 `FABRIC_CHAINCODE_NAME`
5. 写操作调用 `submitTransaction`
6. 查询操作调用 `evaluateTransaction`

链码部署脚本位于 `fabric-network/scripts/`，基于 `fabric-samples/test-network` 完成启动网络、创建通道、部署 TypeScript 链码和导入应用身份。

## 组织设计

| 组织 | 职责 |
|------|------|
| OrgAdmin | 管理评分活动、节点、权限 |
| OrgReviewer | 用户评分与票据验证 |
| OrgAuditor | 审计与只读查询 |

## Channel 设计

| Channel | 用途 |
|---------|------|
| score-channel | 评分活动、匿名票据、评分记录 |
| audit-channel | 管理操作审计 |

## 数据模型

### 链上数据 (Fabric Ledger)

- RatingRound: 评分活动
- AnonymousTicket: 匿名票据（仅 ticketHash + status）
- RatingRecord: 评分记录（不含 userId、IP）

### 链下数据 (PostgreSQL)

- users: 用户表
- device_bindings: 设备绑定（仅哈希）
- issued_tickets: 票据签发记录
- edge_nodes: Edge Node 信息
- audit_logs: 操作审计日志
