const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const Dysmsapi20170525 = require('@alicloud/dysmsapi20170525');
const OpenApi = require('@alicloud/openapi-client');
const Util = require('@alicloud/tea-util');
const sqlite3 = require('sqlite3').verbose();

// 加载配置文件
const config = JSON.parse(fs.readFileSync('./config.json', 'utf8'));

const app = express();
const port = config.server.port;

// 内存存储验证码（生产环境建议使用 Redis）
const verificationCodes = new Map();

// 中间件
app.use(cors(config.server.cors));
app.use(express.json());
app.use(express.static('public'));

// 初始化 SQLite 数据库
const db = new sqlite3.Database('./users.db', (err) => {
  if (err) {
    console.error('数据库连接失败:', err.message);
  } else {
    console.log('已连接到 SQLite 数据库');
    // 创建用户表
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        phone TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        occupation TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('创建表失败:', err.message);
      } else {
        console.log('用户表已就绪');
      }
    });
  }
});

/**
 * 创建阿里云短信客户端
 * @returns {Dysmsapi20170525} 短信客户端实例
 */
function createClient() {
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
 * 请求体: { phone: string }
 * 响应: { success: boolean, message: string }
 */
app.post('/api/send-sms', async (req, res) => {
  const { phone } = req.body;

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
 * 请求体: { phone: string, code: string }
 * 响应: { success: boolean, message: string, token?: string }
 */
app.post('/api/verify-code', (req, res) => {
  const { phone, code } = req.body;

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

  // 生成简单 token（生产环境应使用 JWT）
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
 * 保存用户信息
 * 请求体: { phone: string, name: string, occupation: string }
 * 响应: { success: boolean, message: string }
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

  // 插入或更新用户信息
  const sql = `
    INSERT INTO users (phone, name, occupation) 
    VALUES (?, ?, ?)
    ON CONFLICT(phone) DO UPDATE SET
    name = excluded.name,
    occupation = excluded.occupation,
    created_at = CURRENT_TIMESTAMP
  `;

  db.run(sql, [phone, name.trim(), occupation.trim()], function(err) {
    if (err) {
      console.error('保存用户信息失败:', err.message);
      return res.status(500).json({
        success: false,
        message: '保存失败，请稍后重试'
      });
    }

    console.log(`用户信息已保存: ${phone} - ${name}`);
    res.json({
      success: true,
      message: '信息保存成功'
    });
  });
});

/**
 * GET /api/users
 * 获取所有用户（用于测试）
 */
app.get('/api/users', (req, res) => {
  db.all('SELECT * FROM users ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: '查询失败'
      });
    }
    res.json({
      success: true,
      data: rows
    });
  });
});

// 启动服务器
app.listen(port, () => {
  console.log(`服务器运行在 http://localhost:${port}`);
  console.log('请确保已在 config.json 中配置阿里云短信参数');
});

// 优雅关闭
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('数据库连接已关闭');
    process.exit(0);
  });
});