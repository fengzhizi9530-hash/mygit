# Vercel 部署脚本 (PowerShell)

Write-Host "🚀 开始部署阿里云短信认证应用到 Vercel..." -ForegroundColor Green

# 检查 vercel CLI 是否安装
$vercelPath = Get-Command vercel -ErrorAction SilentlyContinue
if (-not $vercelPath) {
    Write-Host "❌ 未找到 Vercel CLI，正在安装..." -ForegroundColor Red
    npm install -g vercel
}

# 检查是否已登录
Write-Host "🔑 检查 Vercel 登录状态..." -ForegroundColor Cyan
try {
    $null = vercel whoami 2>$null
} catch {
    Write-Host "请先登录 Vercel:" -ForegroundColor Yellow
    vercel login
}

# 部署到生产环境
Write-Host "📦 部署到生产环境..." -ForegroundColor Cyan
vercel --prod

Write-Host "✅ 部署完成！" -ForegroundColor Green
Write-Host ""
Write-Host "📋 部署后请检查以下环境变量是否已配置：" -ForegroundColor Yellow
Write-Host "   - ALIYUN_ACCESS_KEY_ID"
Write-Host "   - ALIYUN_ACCESS_KEY_SECRET"
Write-Host "   - ALIYUN_TEMPLATE_CODE"
Write-Host "   - ALIYUN_SIGN_NAME"
Write-Host ""
Write-Host "💡 配置环境变量命令：" -ForegroundColor Cyan
Write-Host "   vercel env add ALIYUN_ACCESS_KEY_ID"
Write-Host "   vercel env add ALIYUN_ACCESS_KEY_SECRET"
Write-Host "   vercel env add ALIYUN_TEMPLATE_CODE"
Write-Host "   vercel env add ALIYUN_SIGN_NAME"
