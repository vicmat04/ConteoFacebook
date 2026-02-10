import React from 'react';

const Login = () => {
    const handleLogin = () => {
        const appId = import.meta.env.VITE_FACEBOOK_APP_ID;
        const redirectUri = import.meta.env.VITE_REDIRECT_URI;
        const scope = 'pages_show_list,pages_read_engagement,pages_read_user_content,read_insights';

        window.location.href = `https://www.facebook.com/v18.0/dialog/oauth?client_id=${appId}&redirect_uri=${redirectUri}&scope=${scope}`;
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#f0f2f5' }}>
            <h1>Gestor de Páginas de Facebook</h1>
            <p>Administra tus páginas y revisa las estadísticas de tu contenido.</p>
            <button
                onClick={handleLogin}
                style={{
                    backgroundColor: '#1877f2',
                    color: 'white',
                    padding: '10px 20px',
                    border: 'none',
                    borderRadius: '5px',
                    fontSize: '16px',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                }}
            >
                Iniciar sesión con Facebook
            </button>
        </div>
    );
};

export default Login;
