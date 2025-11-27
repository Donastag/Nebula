import React, { useState, useRef } from 'react';
import { supabase } from '../services/supabase';

const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [rectClass, setRectClass] = useState('rect1');
  const passwordRef = useRef<HTMLInputElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);

  const handlePasswordFocus = () => {
    setRectClass('rect2');
  };

  const handleUsernameFocus = () => {
    setRectClass('rect1');
  };

  const handleSignIn = async () => {
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: username, // assuming username is email
      password,
    });
    if (error) {
      setError(error.message);
    }
  };

  React.useEffect(() => {
    setTimeout(() => {
      passwordRef.current?.focus();
    }, 500);
    setTimeout(() => {
      usernameRef.current?.focus();
    }, 1500);
  }, []);

  return (
    <div style={styles.container}>
      <div style={styles.header}>Sign In</div>
      <div style={styles.info}>*Click on the input boxes</div>
      <input
        ref={usernameRef}
        type="text"
        name="Username"
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        onFocus={handleUsernameFocus}
        style={styles.text}
      />
      <input
        ref={passwordRef}
        type="password"
        name="Password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onFocus={handlePasswordFocus}
        style={styles.pass}
      />
      <button onClick={handleSignIn} style={styles.button}>
        Sign In
      </button>
      {error && <div style={styles.error}>{error}</div>}
      <svg width="390" height="549" style={styles.svg}>
        <rect
          id="rect"
          className={rectClass}
          x="45px"
          y="300px"
          rx="27"
          ry="27"
          width="300px"
          height="50px"
          style={styles.rect}
        />
      </svg>
    </div>
  );
};

const styles = {
  container: {
    width: '390px',
    height: '549px',
    background: '#000',
    margin: '11px auto',
    boxShadow: '0px 0px 114px 2px rgba(0, 0, 0, 0.75)',
    position: 'relative' as const,
  },
  header: {
    position: 'absolute' as const,
    textAlign: 'center' as const,
    color: '#fff',
    fontSize: '48px',
    left: '128px',
    top: '81px',
    fontFamily: '"Roboto", sans-serif',
  },
  info: {
    position: 'absolute' as const,
    textAlign: 'center' as const,
    color: '#BDFFBD',
    fontSize: '14px',
    left: '125px',
    top: '181px',
    fontFamily: '"Roboto", sans-serif',
  },
  text: {
    position: 'absolute' as const,
    top: '254px',
    border: 'none',
    background: '#000',
    left: '101px',
    color: 'gray',
    width: '196px',
    height: '44px',
    paddingLeft: '3px',
    zIndex: 100,
    fontFamily: '"Roboto", sans-serif',
    paddingTop: '21px',
    transition: 'all 600ms cubic-bezier(0.895, 0.03, 0.685, 0.22)',
    fontSize: '16px',
  },
  pass: {
    position: 'absolute' as const,
    top: '305px',
    border: 'none',
    background: '#000',
    left: '101px',
    color: 'gray',
    width: '196px',
    height: '44px',
    paddingLeft: '3px',
    zIndex: 100,
    fontFamily: '"Roboto", sans-serif',
    paddingTop: '21px',
    transition: 'all 600ms cubic-bezier(0.895, 0.03, 0.685, 0.22)',
    fontSize: '16px',
  },
  button: {
    position: 'absolute' as const,
    zIndex: 100,
    width: '149px',
    height: '43px',
    border: '1px solid #fff',
    background: '#000',
    color: '#fff',
    fontSize: '16px',
    borderRadius: '22px',
    top: '421px',
    left: '120.5px',
    transition: '0.5s',
    cursor: 'pointer',
    fontFamily: '"Roboto", sans-serif',
  },
  error: {
    position: 'absolute' as const,
    color: 'red',
    top: '470px',
    left: '120px',
    fontFamily: '"Roboto", sans-serif',
  },
  svg: {
    position: 'absolute' as const,
  },
  rect: {
    stroke: '#fff',
    strokeWidth: '1px',
    fill: '#000',
    transition: 'stroke-width 1s, stroke-dashoffset 1s, stroke-dasharray 1s',
    transitionTimingFunction: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
  },
};

// Add CSS for rect classes
const globalStyles = `
.rect1 {
  stroke-dasharray: 197 509;
  stroke-dashoffset: -729;
}

.rect2 {
  stroke-dasharray: 197 509;
  stroke-dashoffset: -1058;
}
`;

// Inject global styles
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = globalStyles;
  document.head.appendChild(style);
}

export default Login;
