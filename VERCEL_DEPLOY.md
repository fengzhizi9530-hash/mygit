# 阿里云短信认证 - Vercel 部署指南

## 项目概述

本项目是一个基于阿里云短信服务的验证码认证 Web 应用，已适配 Vercel Serverless 部署。

## 功能特性

- 📱 手机短信验证码登录
- 📝 用户信息收集
- 🚀 Serverless 架构，自动扩缩容
- 🔒 环境变量管理敏感信息

## 部署前准备

### 1. 阿里云短信服务配置

确保已在阿里云控制台完成以下配置：

1. 开通短信服务
2. 申请短信签名
3. 申请短信模板（验证码模板）
4. 获取 AccessKey ID 和 AccessKey Secret

### 2. Vercel 账号

1. 注册 [Vercel](https://vercel.com) 账号
2. 安装 Vercel CLI（可选）：
   ```bash
   npm i -g vercel
   ```

## 部署步骤

### 方式一：通过 Vercel CLI 部署（推荐）

1. **登录 Vercel**
   ```bash
   vercel login
   ```

2. **进入项目目录**
   ```bash
   cd aliyun-sms-auth
   ```

3. **部署项目**
   ```bash
   vercel
   ```

4. **配置环境变量**
   ```bash
   vercel env add ALIYUN_ACCESS_KEY_ID
   vercel env add ALIYUN_ACCESS_KEY_SECRET
   vercel env add ALIYUN_TEMPLATE_CODE
   vercel env add ALIYUN_SIGN_NAME
   ```

   根据提示输入对应的值。

5. **重新部署以应用环境变量**
   ```bash
   vercel --prod
   ```

### 方式二：通过 Vercel 网页界面部署

1. **Fork/上传代码到 GitHub**
   - 将本项目代码推送到你的 GitHub 仓库

2. **在 Vercel 导入项目**
   - 登录 [Vercel Dashboard](https://vercel.com/dashboard)
   - 点击 "Add New Project"
   - 选择你的 GitHub 仓库

3. **配置环境变量**
   - 在项目设置中找到 "Environment Variables"
   - 添加以下变量：
     - `ALIYUN_ACCESS_KEY_ID`
     - `ALIYUN_ACCESS_KEY_SECRET`
     - `ALIYUN_TEMPLATE_CODE`
     - `ALIYUN_SIGN_NAME`

4. **部署**
   - 点击 "Deploy" 按钮

## 环境变量说明

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `ALIYUN_ACCESS_KEY_ID` | 阿里云 AccessKey ID | `LTAI5t8Z3y8Y7Z7Z7Z7Z7Z7Z` |
| `ALIYUN_ACCESS_KEY_SECRET` | 阿里云 AccessKey Secret | `your-secret-key` |
| `ALIYUN_TEMPLATE_CODE` | 短信模板 Code | `SMS_12345678` |
| `ALIYUN_SIGN_NAME` | 短信签名 | `阿里云短信测试` |
| `SMS_CODE_LENGTH` | 验证码长度（可选） | `6` |
| `SMS_EXPIRE_MINUTES` | 验证码过期时间（分钟，可选） | `5` |
| `SMS_INTERVAL_SECONDS` | 发送间隔（秒，可选） | `60` |
| `CORS_ORIGIN` | CORS 允许的域名（可选） | `*` 或 `https://yourdomain.com` |

## 项目结构

```
aliyun-sms-auth/
├── api/
│   └── index.js          # Vercel Serverless API 入口
├── public/
│   ├── index.html        # 前端页面
│   ├── style.css         # 样式文件
│   └── app.js            # 前端逻辑
├── vercel.json           # Vercel 配置文件
├── package.json          # 项目依赖
└── README.md             # 项目说明
```

## API 接口

### 发送验证码
```
POST /api/send-sms
Content-Type: application/json

{
  "phone": "13800138000"
}
```

### 验证验证码
```
POST /api/verify-code
Content-Type: application/json

{
  "phone": "13800138000",
  "code": "123456"
}
```

### 保存用户信息
```
POST /api/save-info
Content-Type: application/json

{
  "phone": "13800138000",
  "name": "张三",
  "occupation": "工程师"
}
```

### 健康检查
```
GET /api/health
```

## 注意事项

### 关于数据持久化

Vercel Serverless 函数是无状态的，每次请求可能分配到不同实例。当前实现使用内存存储验证码和用户信息，这意味着：

1. **验证码功能**：正常工作，但如果在高并发或实例切换时可能会有短暂问题
2. **用户数据存储**：当前仅记录日志，不持久化存储

### 生产环境建议

如需持久化存储，建议：

1. **使用 Vercel KV**（Redis）存储验证码
2. **使用 Vercel Postgres** 或其他数据库存储用户信息
3. 或使用第三方服务如 MongoDB Atlas、Supabase 等

### 安全建议

1. **定期轮换 AccessKey**
2. **配置 IP 白名单**（阿里云短信服务支持）
3. **启用请求频率限制**（可在 Vercel 配置）
4. **使用 HTTPS**（Vercel 自动提供）

## 本地开发

```bash
# 安装依赖
npm install

# 设置环境变量（Windows PowerShell）
$env:ALIYUN_ACCESS_KEY_ID="your-access-key-id"
$env:ALIYUN_ACCESS_KEY_SECRET="your-access-key-secret"
$env:ALIYUN_TEMPLATE_CODE="SMS_xxxxxx"
$env:ALIYUN_SIGN_NAME="阿里云短信测试"

# 启动开发服务器
npm run dev
```

## 故障排查

### 短信发送失败

1. 检查阿里云 AccessKey 是否正确
2. 确认短信签名和模板已审核通过
3. 查看 Vercel 函数日志排查错误

### 验证码验证失败

1. 确认验证码未过期（默认5分钟）
2. 检查手机号是否正确
3. 注意 Serverless 实例可能不共享内存（建议使用 Redis）

### CORS 错误

如需配置特定域名访问，设置 `CORS_ORIGIN` 环境变量：
```
CORS_ORIGIN=https://yourdomain.com
```

## 许可证

MIT
