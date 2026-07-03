# 阿里云短信认证 + 信息收集 Web 应用

基于 Node.js + Express + 阿里云 SMS 的短信验证码登录和信息收集系统。

## 功能特性

- 📱 短信验证码登录（阿里云 SMS）
- 🔐 验证码有效期和发送频率限制
- 📝 用户信息收集（姓名、职业）
- 💾 数据持久化（SQLite）
- 🎨 响应式 UI 设计
- ⚡ 实时表单验证

## 项目结构

```
aliyun-sms-auth/
├── config.json          # 配置文件（需填写阿里云参数）
├── package.json         # 项目依赖
├── server.js            # Express 后端服务
├── users.db             # SQLite 数据库（自动创建）
├── README.md            # 项目说明
└── public/              # 前端静态文件
    ├── index.html       # 登录和信息收集页面
    ├── style.css        # 样式文件
    └── app.js           # 前端逻辑
```

## 快速开始

### 1. 安装依赖

```bash
cd aliyun-sms-auth
npm install
```

### 2. 配置阿里云短信服务

编辑 `config.json` 文件，填写你的阿里云短信参数：

```json
{
  "aliyun": {
    "accessKeyId": "你的 AccessKey ID",
    "accessKeySecret": "你的 AccessKey Secret",
    "templateCode": "SMS_xxxxxx",
    "signName": "阿里云短信测试"
  }
}
```

**获取阿里云参数步骤：**

1. 登录 [阿里云控制台](https://www.aliyun.com/)
2. 进入 **访问控制 RAM** → 创建 AccessKey
3. 进入 **短信服务** → 国内消息 → 申请短信模板
4. 个人用户可使用 "阿里云短信测试" 签名进行测试

### 3. 启动服务

```bash
# 开发模式（带热重载）
npm run dev

# 生产模式
npm start
```

服务默认运行在 `http://localhost:3000`

### 4. 访问应用

打开浏览器访问：`http://localhost:3000`

## API 接口

### 发送验证码
```http
POST /api/send-sms
Content-Type: application/json

{
  "phone": "13800138000"
}
```

### 验证验证码
```http
POST /api/verify-code
Content-Type: application/json

{
  "phone": "13800138000",
  "code": "123456"
}
```

### 保存用户信息
```http
POST /api/save-info
Content-Type: application/json

{
  "phone": "13800138000",
  "name": "张三",
  "occupation": "工程师"
}
```

### 查询所有用户（测试用）
```http
GET /api/users
```

## 配置说明

`config.json` 各字段含义：

| 字段 | 说明 | 默认值 |
|------|------|--------|
| `aliyun.accessKeyId` | 阿里云 AccessKey ID | - |
| `aliyun.accessKeySecret` | 阿里云 AccessKey Secret | - |
| `aliyun.templateCode` | 短信模板代码 | - |
| `aliyun.signName` | 短信签名 | 阿里云短信测试 |
| `server.port` | 服务端口 | 3000 |
| `sms.codeLength` | 验证码长度 | 6 |
| `sms.expireMinutes` | 验证码有效期（分钟） | 5 |
| `sms.intervalSeconds` | 发送间隔（秒） | 60 |

## 技术栈

- **后端**: Node.js + Express
- **数据库**: SQLite3
- **短信服务**: 阿里云 SMS SDK
- **前端**: 原生 HTML5 + CSS3 + JavaScript

## 注意事项

1. **阿里云短信模板变量**：模板中必须包含 `${code}` 变量
2. **个人用户限制**：阿里云个人账号短信发送有频率限制
3. **生产环境建议**：
   - 使用 Redis 替代内存存储验证码
   - 使用 JWT 替代简单 token
   - 添加请求频率限制（rate limiting）
   - 使用 HTTPS

## 常见问题

### Q: 短信发送失败？
A: 检查以下几点：
- AccessKey ID/Secret 是否正确
- 短信模板是否已审核通过
- 签名是否与申请时一致
- 账户余额是否充足

### Q: 如何查看已收集的用户信息？
A: 访问 `http://localhost:3000/api/users` 或使用 SQLite 工具打开 `users.db`

### Q: 如何修改验证码有效期？
A: 编辑 `config.json` 中的 `sms.expireMinutes` 字段

## 🚀 Vercel 部署

本项目已适配 Vercel Serverless 部署，详见 [VERCEL_DEPLOY.md](./VERCEL_DEPLOY.md)。

### 快速部署到 Vercel

```bash
# 1. 安装 Vercel CLI
npm i -g vercel

# 2. 登录 Vercel
vercel login

# 3. 部署
vercel --prod

# 4. 配置环境变量
vercel env add ALIYUN_ACCESS_KEY_ID
vercel env add ALIYUN_ACCESS_KEY_SECRET
vercel env add ALIYUN_TEMPLATE_CODE
vercel env add ALIYUN_SIGN_NAME
```

## 许可证

MIT