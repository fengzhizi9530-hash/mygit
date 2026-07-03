#!/bin/bash
# Vercel 部署脚本

echo "🚀 开始部署阿里云短信认证应用到 Vercel..."

# 检查 vercel CLI 是否安装
if ! command -v vercel &> /dev/null; then
    echo "❌ 未找到 Vercel CLI，正在安装..."
    npm install -g vercel
fi

# 检查是否已登录
echo "🔑 检查 Vercel 登录状态..."
vercel whoami &> /dev/null
if [ $? -ne 0 ]; then
    echo "请先登录 Vercel:"
    vercel login
fi

# 部署到生产环境
echo "📦 部署到生产环境..."
vercel --prod

echo "✅ 部署完成！"
echo ""
echo "📋 部署后请检查以下环境变量是否已配置："
echo "   - ALIYUN_ACCESS_KEY_ID"
echo "   - ALIYUN_ACCESS_KEY_SECRET"
echo "   - ALIYUN_TEMPLATE_CODE"
echo "   - ALIYUN_SIGN_NAME"
echo ""
echo "💡 配置环境变量命令："
echo "   vercel env add ALIYUN_ACCESS_KEY_ID"
echo "   vercel env add ALIYUN_ACCESS_KEY_SECRET"
echo "   vercel env add ALIYUN_TEMPLATE_CODE"
echo "   vercel env add ALIYUN_SIGN_NAME"
