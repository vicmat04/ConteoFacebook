import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { format, subDays } from 'date-fns';
import './Dashboard.css';

const Dashboard = () => {
    const [pages, setPages] = useState([]);
    const [selectedPage, setSelectedPage] = useState(null);
    const [stats, setStats] = useState(null);
    const [pageInfo, setPageInfo] = useState(null);
    const [loading, setLoading] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');

    // Default dates: last 30 days
    const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

    useEffect(() => {
        // Load pages from localStorage or fetch
        const cachedPages = localStorage.getItem('pages');
        if (cachedPages) {
            setPages(JSON.parse(cachedPages));
        } else {
            // Fetch if not valid
            fetchPages();
        }
    }, []);

    const fetchPages = async () => {
        try {
            const res = await axios.get(`${apiUrl}/pages`);
            setPages(res.data);
            if (res.data.length > 0) localStorage.setItem('pages', JSON.stringify(res.data));
        } catch (error) {
            console.error(error);
        }
    };

    // Filter pages based on search term
    const filteredPages = pages.filter(page =>
        page.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Fetch stats automatically when page or dates change
    useEffect(() => {
        if (selectedPage) {
            handleFetchStats();
        }
    }, [selectedPage, startDate, endDate]);

    const handleFetchStats = async () => {
        if (!selectedPage) return;
        setLoading(true);

        try {
            const res = await axios.get(`${apiUrl}/pages/${selectedPage}/stats`, {
                params: { startDate, endDate }
            });
            // Update to handle new response structure { stats, page }
            if (res.data.stats) {
                setStats(res.data.stats);
                setPageInfo(res.data.page);
            } else {
                // Fallback if server response hasn't updated yet
                setStats(res.data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleExport = () => {
        const downloadUrl = `${apiUrl}/export?startDate=${startDate}&endDate=${endDate}`;
        window.open(downloadUrl, '_blank');
    };

    const handleLogout = () => {
        localStorage.removeItem('pages');
        window.location.href = '/login';
    };

    return (
        <div className="dashboard-container">
            {/* Sidebar */}
            <div className="sidebar">
                <h3>Tus Páginas</h3>
                <input
                    type="text"
                    placeholder="Buscar página..."
                    className="search-input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                <ul className="page-list">
                    {filteredPages.map(page => (
                        <li
                            key={page.id}
                            className={`page-item ${selectedPage === page.id ? 'selected' : ''}`}
                            onClick={() => setSelectedPage(page.id)}
                        >
                            {page.name}
                        </li>
                    ))}
                </ul>
                <button className="logout-btn" onClick={handleLogout}>
                    Cerrar Sesión / Agregar Cuenta
                </button>
            </div>

            {/* Main Content */}
            <div className="main-content">

                {pageInfo && (
                    <div className="page-header">
                        <img
                            src={pageInfo.picture?.data?.url}
                            alt={pageInfo.name}
                            className="page-avatar"
                        />
                        <div className="page-info">
                            <h1>{pageInfo.name}</h1>
                            <div className="page-meta">
                                <span className="category">{pageInfo.category}</span>
                                <span className="likes">👍 {pageInfo.fan_count} Seguidores</span>
                                {pageInfo.link && (
                                    <a href={pageInfo.link} target="_blank" rel="noopener noreferrer" className="page-link">
                                        Ver en Facebook ↗
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {!pageInfo && <h2>Panel de Control</h2>}

                <div className="controls-container">
                    <div className="control-group">
                        <label>Fecha Inicio</label>
                        <input
                            type="date"
                            className="date-input"
                            value={startDate}
                            onChange={e => setStartDate(e.target.value)}
                        />
                    </div>
                    <div className="control-group">
                        <label>Fecha Fin</label>
                        <input
                            type="date"
                            className="date-input"
                            value={endDate}
                            onChange={e => setEndDate(e.target.value)}
                        />
                    </div>
                    <div className="button-group">
                        <button
                            className="fetch-btn"
                            onClick={handleFetchStats}
                            disabled={!selectedPage || loading}
                        >
                            {loading ? 'Cargando...' : 'Obtener Estadísticas'}
                        </button>
                        <button
                            className="export-btn"
                            onClick={handleExport}
                            disabled={loading}
                        >
                            📥 Exportar Reporte General
                        </button>
                    </div>
                </div>

                {stats ? (
                    <div className="stats-grid">
                        <div className="stat-card own">
                            <h3>Contenido Propio</h3>
                            <p className="stat-number">{stats.own}</p>
                        </div>
                        <div className="stat-card shared">
                            <h3>Contenido Compartido</h3>
                            <p className="stat-number">{stats.shared}</p>
                        </div>
                        <div className="stat-card total">
                            <h3>Total</h3>
                            <p className="stat-number">{stats.total}</p>
                        </div>
                    </div>
                ) : (
                    <div className="empty-state">
                        {!loading && <p>Selecciona una página de la barra lateral y un rango de fechas para ver las estadísticas.</p>}
                        {loading && <p>Analizando el contenido de tu página...</p>}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
