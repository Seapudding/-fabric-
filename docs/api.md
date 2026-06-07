# API 参考文档

## 基础 URL

```
开发环境: http://localhost:3000/api
生产环境: https://your-domain.com/api
```

## 认证

所有需要认证的接口需在 Header 中携带 JWT：

```
Authorization: Bearer <accessToken>
```

---

## Auth — 登录认证

### POST /api/auth/login

登录并获取访问令牌。

**请求:**
```json
{
  "username": "user001",
  "password": "password"
}
```

**返回:**
```json
{
  "accessToken": "eyJhbG...",
  "refreshToken": "eyJhbG...",
  "role": "reviewer",
  "needBindDevice": true
}
```

---

## Devices — 设备管理

### POST /api/devices/bind

绑定设备（需认证）。

**请求:**
```json
{
  "machineHash": "sha256...",
  "deviceName": "Windows-Laptop",
  "clientPublicKey": "..."
}
```

**返回:**
```json
{
  "bindingId": "uuid",
  "status": "active"
}
```

### POST /api/devices/verify

校验设备绑定状态（需认证）。

### GET /api/devices/status

获取当前用户设备绑定状态。

### POST /api/devices/request-rebind

申请更换绑定设备。

### POST /api/devices/approve-rebind

管理员审批换绑（需 admin 角色）。

---

## Ratings — 评分管理

### POST /api/ratings/:roundId/ticket

领取匿名评分票据（需认证 + 设备绑定）。

**返回:**
```json
{
  "ratingTicket": "uuid-random-secret",
  "ticketHash": "sha256..."
}
```

### POST /api/ratings/:roundId/submit

提交匿名评分（需认证 + 设备绑定）。

**请求:**
```json
{
  "ratingTicket": "uuid-random-secret",
  "score": 5,
  "comment": "optional text"
}
```

**返回:**
```json
{
  "success": true,
  "txId": "fabric-transaction-id"
}
```

### GET /api/ratings/:roundId/stats

获取评分统计（公开匿名）。

**返回:**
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

### POST /api/ratings/rounds

创建评分活动（需 admin）。

### POST /api/ratings/rounds/:roundId/open

开启评分活动（需 admin）。

### POST /api/ratings/rounds/:roundId/close

关闭评分活动（需 admin）。

### GET /api/ratings/rounds

列出所有评分活动。

### GET /api/ratings/rounds/:roundId

获取评分活动详情。

---

## Nodes — 节点管理

### POST /api/nodes/register

注册为贡献节点（需认证）。

### POST /api/nodes/heartbeat

上报节点心跳。

### GET /api/nodes

列出所有节点（需 admin/auditor）。

### POST /api/nodes/:nodeId/approve

审批节点（需 admin）。

### POST /api/nodes/:nodeId/disable

禁用节点（需 admin）。
