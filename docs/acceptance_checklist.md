# 优秀作业验收清单

## 代码与运行

- [ ] `cd frontend && npm run build` 通过
- [ ] `cd backend && npm test && npm run build` 通过
- [ ] `cd chaincode/anonymous-rating && npm test && npm run build` 通过
- [ ] `docker-compose up -d` 后可访问 `http://localhost:5173`
- [ ] 管理员可创建并开启评分活动
- [ ] 用户可绑定设备、领取票据、提交评分
- [ ] 统计页显示评分数量、平均分和分布

## Fabric

- [ ] 已准备 `fabric-samples/test-network`
- [ ] `fabric-network/scripts/up.sh` 成功启动网络
- [ ] `fabric-network/scripts/create-channel.sh score-channel` 成功创建通道
- [ ] `fabric-network/scripts/deploy-chaincode.sh score-channel` 成功部署链码
- [ ] `fabric-network/scripts/import-identity.sh` 成功导入应用身份
- [ ] `.env` 中 `FABRIC_ENABLED=true` 后后端能调用真实链码

## 提交材料

- [ ] 项目源代码完整
- [ ] 项目介绍文档已补充成员信息
- [ ] 答辩 PPT 已根据 `docs/defense_ppt_outline.md` 制作
- [ ] 演示视频已根据 `docs/demo_recording_script.md` 录制
- [ ] 组内分工与贡献打分已填写

## 答辩亮点

- [ ] 强调“链下实名资格 + 链上匿名凭证”
- [ ] 展示链码不保存身份字段
- [ ] 展示票据一次性使用防重复
- [ ] 展示真实 Fabric SDK 接入代码
- [ ] 展示构建和测试结果

