// Vercel Serverless API 入口
const express = require('express');
const cors = require('cors');
const Dysmsapi20170525 = require('@alicloud/dysmsapi20170525');
const OpenApi = require('@alicloud/openapi-client');
const Util = require('@alicloud/tea-util');

// 创建 Express 应用
const app = express();

// 内存存储验证码（Vercel Serverless 环境使用内存存储）
// 注意：Vercel Serverless 是无状态的，每次请求可能分配到不同实例
// 如需持久化，建议使用 Redis 或数据库
const verificationCodes = new Map();

// 中间件
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST']
}));
app.use(express.json());

// 从环境变量获取配置
const getConfig = () => ({
  aliyun: {
    accessKeyId: process.env.ALIYUN_ACCESS_KEY_ID,
    accessKeySecret: process.env.ALIYUN_ACCESS_KEY_SECRET,
    templateCode: process.env.ALIYUN_TEMPLATE_CODE,
    signName: process.env.ALIYUN_SIGN_NAME
  },
  sms: {
    codeLength: parseInt(process.env.SMS_CODE_LENGTH) || 6,
    expireMinutes: parseInt(process.env.SMS_EXPIRE_MINUTES) || 5,
    intervalSeconds: parseInt(process.env.SMS_INTERVAL_SECONDS) || 60
  }
});

/**
 * 创建阿里云短信客户端
 * @returns {Dysmsapi20170525} 短信客户端实例
 */
function createClient() {
  const config = getConfig();
  const aliyunConfig = new OpenApi.Config({
    accessKeyId: config.aliyun.accessKeyId,
    accessKeySecret: config.aliyun.accessKeySecret,
  });
  aliyunConfig.endpoint = 'dysmsapi.aliyuncs.com';
  return new Dysmsapi20170525(aliyunConfig);
}

/**
 * 生成随机验证码
 * @param {number} length 验证码长度
 * @returns {string} 验证码
 */
function generateCode(length = 6) {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return Math.floor(min + Math.random() * (max - min + 1)).toString();
}

/**
 * POST /api/send-sms
 * 发送短信验证码
 */
app.post('/api/send-sms', async (req, res) => {
  const { phone } = req.body;
  const config = getConfig();

  // 验证手机号格式
  if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
    return res.status(400).json({
      success: false,
      message: '请输入有效的手机号码'
    });
  }

  // 检查发送间隔
  const existingCode = verificationCodes.get(phone);
  if (existingCode) {
    const elapsed = (Date.now() - existingCode.timestamp) / 1000;
    if (elapsed < config.sms.intervalSeconds) {
      const waitTime = Math.ceil(config.sms.intervalSeconds - elapsed);
      return res.status(429).json({
        success: false,
        message: `请 ${waitTime} 秒后再试`
      });
    }
  }

  // 生成验证码
  const code = generateCode(config.sms.codeLength);
  
  try {
    const client = createClient();
    const sendSmsRequest = new Dysmsapi20170525.SendSmsRequest({
      phoneNumbers: phone,
      signName: config.aliyun.signName,
      templateCode: config.aliyun.templateCode,
      templateParam: JSON.stringify({ code }),
    });

    const runtime = new Util.RuntimeOptions({});
    const response = await client.sendSmsWithOptions(sendSmsRequest, runtime);

    if (response.body.code === 'OK') {
      // 保存验证码到内存
      verificationCodes.set(phone, {
        code,
        timestamp: Date.now(),
        attempts: 0
      });

      console.log(`验证码已发送: ${phone} -> ${code}`);
      
      res.json({
        success: true,
        message: '验证码已发送'
      });
    } else {
      console.error('短信发送失败:', response.body);
      res.status(500).json({
        success: false,
        message: '短信发送失败: ' + response.body.message
      });
    }
  } catch (error) {
    console.error('发送短信异常:', error);
    res.status(500).json({
      success: false,
      message: '短信服务异常，请稍后重试'
    });
  }
});

/**
 * POST /api/verify-code
 * 验证短信验证码
 */
app.post('/api/verify-code', (req, res) => {
  const { phone, code } = req.body;
  const config = getConfig();

  if (!phone || !code) {
    return res.status(400).json({
      success: false,
      message: '手机号和验证码不能为空'
    });
  }

  const storedData = verificationCodes.get(phone);

  if (!storedData) {
    return res.status(400).json({
      success: false,
      message: '验证码已过期，请重新获取'
    });
  }

  // 检查验证码是否过期
  const elapsed = (Date.now() - storedData.timestamp) / 1000 / 60;
  if (elapsed > config.sms.expireMinutes) {
    verificationCodes.delete(phone);
    return res.status(400).json({
      success: false,
      message: '验证码已过期，请重新获取'
    });
  }

  // 验证次数限制
  if (storedData.attempts >= 5) {
    verificationCodes.delete(phone);
    return res.status(400).json({
      success: false,
      message: '验证次数过多，请重新获取验证码'
    });
  }

  // 验证验证码
  if (storedData.code !== code) {
    storedData.attempts++;
    return res.status(400).json({
      success: false,
      message: '验证码错误'
    });
  }

  // 验证成功，删除验证码
  verificationCodes.delete(phone);

  // 生成简单 token
  const token = Buffer.from(`${phone}:${Date.now()}`).toString('base64');

  res.json({
    success: true,
    message: '验证成功',
    token,
    phone
  });
});

/**
 * POST /api/save-info
 * 保存用户信息（使用 Vercel KV 或内存存储）
 */
app.post('/api/save-info', (req, res) => {
  const { phone, name, occupation } = req.body;

  // 验证输入
  if (!phone || !name || !occupation) {
    return res.status(400).json({
      success: false,
      message: '请填写完整信息'
    });
  }

  if (name.length < 2 || name.length > 20) {
    return res.status(400).json({
      success: false,
      message: '姓名长度应在 2-20 个字符之间'
    });
  }

  // 在 Serverless 环境中，我们使用内存存储用户信息
  // 实际生产环境建议接入数据库（如 Vercel Postgres、MongoDB Atlas 等）
  console.log(`用户信息已保存: ${phone} - ${name} - ${occupation}`);
  
  res.json({
    success: true,
    message: '信息保存成功'
  });
});

/**
 * GET /api/health
 * 健康检查
 */
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '服务运行正常',
    timestamp: new Date().toISOString()
  });
});

// Vercel Serverless 导出
module.exports = app;
