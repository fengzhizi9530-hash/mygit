/**
 * 前端应用主逻辑
 * 功能：短信验证码登录 + 信息收集
 */

// API 基础地址
const API_BASE = '';

// 全局状态
let currentPhone = '';
let countdownTimer = null;

// DOM 元素
const loginPage = document.getElementById('login-page');
const infoPage = document.getElementById('info-page');
const successPage = document.getElementById('success-page');
const phoneInput = document.getElementById('phone');
const codeInput = document.getElementById('code');
const sendBtn = document.getElementById('send-btn');
const loginBtn = document.getElementById('login-btn');
const loginForm = document.getElementById('login-form');
const infoForm = document.getElementById('info-form');
const loading = document.getElementById('loading');
const toast = document.getElementById('toast');

/**
 * 显示 Toast 提示
 * @param {string} message 提示消息
 * @param {string} type 类型: success | error
 */
function showToast(message, type = 'info') {
  toast.textContent = message;
  toast.className = `toast ${type}`;
  
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 3000);
}

/**
 * 显示/隐藏加载状态
 * @param {boolean} show 是否显示
 */
function toggleLoading(show) {
  loading.classList.toggle('hidden', !show);
}

/**
 * 显示错误信息
 * @param {string} elementId 元素ID
 * @param {string} message 错误消息
 */
function showError(elementId, message) {
  const errorEl = document.getElementById(elementId);
  const inputEl = errorEl.previousElementSibling.querySelector('input') || 
                  errorEl.previousElementSibling;
  
  errorEl.textContent = message;
  if (inputEl) inputEl.classList.add('error');
}

/**
 * 清除错误信息
 * @param {string} elementId 元素ID
 */
function clearError(elementId) {
  const errorEl = document.getElementById(elementId);
  const inputEl = errorEl.previousElementSibling.querySelector('input') || 
                  errorEl.previousElementSibling;
  
  errorEl.textContent = '';
  if (inputEl) inputEl.classList.remove('error');
}

/**
 * 切换页面显示
 * @param {HTMLElement} page 要显示的页面元素
 */
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  page.classList.add('active');
}

/**
 * 验证手机号格式
 * @param {string} phone 手机号
 * @returns {boolean} 是否有效
 */
function isValidPhone(phone) {
  return /^1[3-9]\d{9}$/.test(phone);
}

/**
 * 发送短信验证码
 */
async function sendVerificationCode() {
  const phone = phoneInput.value.trim();
  
  if (!isValidPhone(phone)) {
    showError('phone-error', '请输入有效的11位手机号');
    return;
  }
  
  clearError('phone-error');
  toggleLoading(true);
  
  try {
    const response = await fetch(`${API_BASE}/api/send-sms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
    
    const data = await response.json();
    
    if (data.success) {
      showToast('验证码已发送', 'success');
      startCountdown();
      codeInput.focus();
    } else {
      showToast(data.message || '发送失败', 'error');
    }
  } catch (error) {
    showToast('网络错误，请稍后重试', 'error');
    console.error('发送验证码失败:', error);
  } finally {
    toggleLoading(false);
  }
}

/**
 * 开始倒计时
 */
function startCountdown() {
  let seconds = 60;
  
  sendBtn.disabled = true;
  sendBtn.classList.add('countdown');
  sendBtn.textContent = `${seconds}s`;
  
  countdownTimer = setInterval(() => {
    seconds--;
    
    if (seconds <= 0) {
      clearInterval(countdownTimer);
      sendBtn.disabled = false;
      sendBtn.classList.remove('countdown');
      sendBtn.textContent = '获取验证码';
      updateSendButtonState();
    } else {
      sendBtn.textContent = `${seconds}s`;
    }
  }, 1000);
}

/**
 * 更新发送按钮状态
 */
function updateSendButtonState() {
  const phone = phoneInput.value.trim();
  const isCounting = sendBtn.classList.contains('countdown');
  sendBtn.disabled = !isValidPhone(phone) || isCounting;
}

/**
 * 更新登录按钮状态
 */
function updateLoginButtonState() {
  const phone = phoneInput.value.trim();
  const code = codeInput.value.trim();
  loginBtn.disabled = !isValidPhone(phone) || code.length !== 6;
}

/**
 * 验证登录
 */
async function handleLogin(e) {
  e.preventDefault();
  
  const phone = phoneInput.value.trim();
  const code = codeInput.value.trim();
  
  if (!isValidPhone(phone)) {
    showError('phone-error', '请输入有效的手机号');
    return;
  }
  
  if (code.length !== 6) {
    showError('code-error', '请输入6位验证码');
    return;
  }
  
  clearError('phone-error');
  clearError('code-error');
  toggleLoading(true);
  
  try {
    const response = await fetch(`${API_BASE}/api/verify-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code })
    });
    
    const data = await response.json();
    
    if (data.success) {
      currentPhone = phone;
      showToast('验证成功', 'success');
      showPage(infoPage);
    } else {
      showError('code-error', data.message || '验证失败');
    }
  } catch (error) {
    showToast('网络错误，请稍后重试', 'error');
    console.error('登录失败:', error);
  } finally {
    toggleLoading(false);
  }
}

/**
 * 提交用户信息
 */
async function handleSubmitInfo(e) {
  e.preventDefault();
  
  const name = document.getElementById('name').value.trim();
  const occupation = document.getElementById('occupation').value;
  
  // 验证姓名
  if (name.length < 2) {
    showError('name-error', '姓名至少需要2个字符');
    return;
  }
  
  if (name.length > 20) {
    showError('name-error', '姓名不能超过20个字符');
    return;
  }
  
  clearError('name-error');
  
  // 验证职业
  if (!occupation) {
    showError('occupation-error', '请选择职业');
    return;
  }
  
  clearError('occupation-error');
  
  toggleLoading(true);
  
  try {
    const response = await fetch(`${API_BASE}/api/save-info`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: currentPhone,
        name,
        occupation
      })
    });
    
    const data = await response.json();
    
    if (data.success) {
      showToast('保存成功', 'success');
      showPage(successPage);
    } else {
      showToast(data.message || '保存失败', 'error');
    }
  } catch (error) {
    showToast('网络错误，请稍后重试', 'error');
    console.error('保存信息失败:', error);
  } finally {
    toggleLoading(false);
  }
}

// 事件监听
phoneInput.addEventListener('input', () => {
  // 只允许输入数字
  phoneInput.value = phoneInput.value.replace(/\D/g, '');
  updateSendButtonState();
  updateLoginButtonState();
  clearError('phone-error');
});

codeInput.addEventListener('input', () => {
  // 只允许输入数字
  codeInput.value = codeInput.value.replace(/\D/g, '');
  updateLoginButtonState();
  clearError('code-error');
});

sendBtn.addEventListener('click', sendVerificationCode);
loginForm.addEventListener('submit', handleLogin);
infoForm.addEventListener('submit', handleSubmitInfo);

// 姓名输入验证
document.getElementById('name').addEventListener('input', function() {
  clearError('name-error');
});

// 职业选择验证
document.getElementById('occupation').addEventListener('change', function() {
  clearError('occupation-error');
});

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  phoneInput.focus();
});