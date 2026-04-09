import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { Gem, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Login() {
  const [form, setForm]       = useState({ username: '', password: '' });
  const [show, setShow]       = useState(false);
  const [loading, setLoading] = useState(false);
  const { login }             = useAuth();
  const navigate              = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', form);
      login(res.data.user, res.data.token);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight:       '100vh',
      display:         'flex',
      alignItems:      'center',
      justifyContent:  'center',
      background:      'var(--black)',
      backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(201,168,76,0.08) 0%, transparent 60%)',
    }}>
      <div className="fade-in" style={{
        width:        '100%',
        maxWidth:     420,
        padding:      '40px 36px',
        background:   'var(--surface)',
        border:       '1px solid var(--border)',
        borderRadius: 20,
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            width:           56,
            height:          56,
            background:      'rgba(201,168,76,0.1)',
            border:          '1px solid var(--gold-dim)',
            borderRadius:    16,
            display:         'flex',
            alignItems:      'center',
            justifyContent:  'center',
            margin:          '0 auto 16px',
          }}>
            <Gem size={26} color="var(--gold)" />
          </div>
          <h1 style={{ fontFamily: 'Cinzel, serif', fontSize: 22, color: 'var(--gold)' }}>
            JewelOne1
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>
            Jewellery Management System
          </p>
        </div>

        <form onSubmit={handleSubmit} autoComplete="on">
          {/* Username */}
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              type="text"
              placeholder="Enter username"
              autoComplete="username"
              value={form.username}
              onChange={e => setForm({ ...form, username: e.target.value })}
              required
            />
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                name="password"
                type={show ? 'text' : 'password'}
                placeholder="Enter password"
                autoComplete="current-password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                style={{ paddingRight: 42 }}
                required
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                style={{
                  position:  'absolute',
                  right:     12,
                  top:       '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border:    'none',
                  color:     'var(--text-muted)',
                  padding:   0,
                }}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-gold"
            style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: 8 }}
            disabled={loading}>
            {loading ? <><span className="spinner" />Signing in...</> : 'Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 24 }}>
          H&H Techcloud · 0768456788
        </p>
      </div>
    </div>
  );
}