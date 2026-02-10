import React, { useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const AuthCallback = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const processedRef = useRef(false);

    useEffect(() => {
        const code = searchParams.get('code');

        if (code && !processedRef.current) {
            processedRef.current = true; // Prevent double execution in StrictMode
            console.log('AuthCallback: Code received, exchanging for token...');

            const exchangeCode = async () => {
                try {
                    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
                    console.log(`AuthCallback: Sending request to ${apiUrl}/auth/facebook`);

                    const response = await axios.post(`${apiUrl}/auth/facebook`, { code });
                    console.log('AuthCallback: Response received', response.data);

                    if (response.data.success) {
                        localStorage.setItem('pages', JSON.stringify(response.data.pages));
                        console.log('AuthCallback: Login successful, navigating to dashboard');
                        navigate('/dashboard');
                    } else {
                        console.error('AuthCallback: Login not successful', response.data);
                        alert('Login failed: Server returned success=false');
                        navigate('/login');
                    }
                } catch (error) {
                    console.error('AuthCallback: Login failed with error:', error);
                    alert(`Login failed: ${error.message}`);
                    navigate('/login');
                }
            };
            exchangeCode();
        } else if (!code) {
            console.log('AuthCallback: No code found in URL');
            navigate('/login');
        }
    }, [searchParams, navigate]);

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <h2>Procesando inicio de sesión...</h2>
        </div>
    );
};

export default AuthCallback;
