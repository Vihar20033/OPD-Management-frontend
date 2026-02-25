export const CHART_GLOBAL_OPTIONS = {
    maintainAspectRatio: false,
    aspectRatio: 0.6,
    plugins: { legend: { display: false } },
    scales: {
        x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
        y: { grid: { color: '#f1f5f9' }, ticks: { color: '#94a3b8' } },
    },
};

export const DAILY_VISITS_CHART_OPTIONS = { ...CHART_GLOBAL_OPTIONS };

export const DEMOGRAPHIC_CHART_OPTIONS = {
    plugins: {
        legend: {
            display: true,
            position: 'bottom',
            labels: { usePointStyle: true, color: '#64748b' },
        },
    },
    cutout: '60%',
};

export const WORKLOAD_CHART_OPTIONS = {
    maintainAspectRatio: false,
    aspectRatio: 0.8,
    plugins: { legend: { labels: { color: '#64748b' } } },
    scales: {
        x: { stacked: false, grid: { display: false }, ticks: { color: '#94a3b8' } },
        y: { stacked: false, grid: { color: '#f1f5f9' }, ticks: { color: '#94a3b8' } },
    },
};
