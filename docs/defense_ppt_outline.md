# 答辩 PPT 大纲

## 1. 标题页

- AnonScore-Fabric
- 基于 Hyperledger Fabric 的匿名评分系统
- 小组名称、成员、日期

## 2. 痛点与背景

- 传统评分系统同时保存身份与评分，隐私风险高。
- 完全匿名又容易重复评分、恶意刷分。
- 需要“可验证资格 + 不暴露评分身份 + 可审计结果”。

## 3. 项目目标

- 用户必须登录并绑定设备。
- 每个评分活动每人只能评分一次。
- 链上不保存 userId、用户名、IP、机器码、原始评论。
- 评分结果可统计、可审计、难篡改。

## 4. 总体架构

- React 前端
- NestJS 后端
- PostgreSQL/Redis
- Fabric Gateway SDK
- Hyperledger Fabric Chaincode
- Edge Agent 扩展节点

## 5. 匿名票据机制

- 后端生成 `ratingTicket`
- 计算 `ticketHash = SHA256(ratingTicket + roundId + salt)`
- 链下记录用户已领取票据
- 链上只记录 `ticketHash`
- 提交评分后链码将票据置为 `used`

## 6. 链码设计

- `createRatingRound`
- `openRatingRound`
- `issueTicket`
- `submitRating`
- `getRatingStats`
- 防重复、防越界、不存身份字段

## 7. 系统演示

- 管理员登录
- 创建设评分活动
- 开启活动
- 用户登录并绑定设备
- 用户领取匿名票据
- 用户提交评分
- 查看统计结果

## 8. Fabric 部署

- `fabric-network/scripts/up.sh`
- `create-channel.sh`
- `deploy-chaincode.sh`
- `import-identity.sh`
- 后端通过 `fabric-network` SDK 调用链码

## 9. 安全与隐私

- 密码哈希
- JWT 鉴权
- 设备绑定
- 评论只保存哈希
- 票据一次性使用
- 贡献节点默认关闭

## 10. 创新点

- 链下实名资格 + 链上匿名评分
- 双运行模式兼顾演示稳定性和真实区块链接入
- 面向课堂、竞赛、企业反馈多场景
- 可扩展贡献节点和审计看板

## 11. 测试与结果

- 后端测试通过
- 前端构建通过
- 链码测试通过
- 链码构建通过
- 演示流程完整

## 12. 总结与展望

- 已实现完整匿名评分闭环
- 后续计划加入零知识证明、链上交易浏览、密文评论和移动端适配

