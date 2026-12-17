import React, { useState } from 'react';
import { Scissors, Lock, Eye, EyeOff, Smartphone, ArrowRight, AlertCircle } from 'lucide-react';
import { api, setAuthToken } from '../api';

export default function LoginPage({ authMeta, onLoggedIn }) {
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const storeName = authMeta?.storeName || '慕尚造型沙龙';

  async function handleSubmit(e) {
    e.preventDefault();
    if (!password.trim()) {
      setError('请输入管理员密码');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.login(password);
      setAuthToken(res.token);
      onLoggedIn(res);
    } catch (err) {
      setError(err.message || '登录失败，请重试');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="login-header">
          <div className="brand-emblem" style={{ width: 52, height: 52, borderRadius: 15, margin: '0 auto 14px' }}>
            <Scissors size={24} strokeWidth={2.2} />
          </div>
          <h1 className="login-title">{storeName}</h1>
          <p className="login-subtitle">会员办卡与前台收银管理系统</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div>
            <label className="form-label" htmlFor="admin-password">
              管理员登录密码
            </label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={16}
                color="var(--ink-muted)"
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="admin-password"
                type={showPwd ? 'text' : 'password'}
                className="input"
                style={{ paddingLeft: 38, paddingRight: 42, height: 46 }}
                placeholder="请输入管理员密码"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                autoFocus
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--ink-muted)',
                  cursor: 'pointer',
                  padding: 6,
                  display: 'flex',
                }}
                aria-label={showPwd ? '隐藏密码' : '显示密码'}
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error" role="alert">
              <AlertCircle size={15} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="btn btn-gold btn-lg" style={{ width: '100%', height: 46 }} disabled={loading}>
            <span>{loading ? '正在验证...' : '登录进入系统'}</span>
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        {authMeta?.isDefaultPassword && (
          <div className="login-default-tip">
            首次安装初始默认密码为 <strong className="num">123456</strong>，登录后请前往
            <strong>「卡种与设置 → 管理员与手机访问」</strong>修改密码。
          </div>
        )}

        <div className="login-footer">
          <Smartphone size={14} color="var(--gold)" />
          <span>支持电脑与手机连接同一 Wi-Fi 后直接打开使用</span>
        </div>
      </div>
    </div>
  );
}
