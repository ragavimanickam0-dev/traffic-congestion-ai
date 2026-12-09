function normalizeApiBase(rawUrl) {
  if (!rawUrl) return null;
  let cleaned = rawUrl.trim().replace(/\/+$/, '');
  if (!cleaned) return null;
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = 'https://' + cleaned;
  }
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

function resolveApiBaseUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramApi = params.get('api');
    if (paramApi) {
      const normalized = normalizeApiBase(paramApi);
      if (normalized) {
        localStorage.setItem('traffic_api_url', normalized);
        return normalized;
      }
    }

    const storedApi = localStorage.getItem('traffic_api_url');
    if (storedApi) {
      return normalizeApiBase(storedApi) || '/api';
    }
  } catch (e) {
    // Ignore storage access errors
  }

  if (window.TRAFFICINTEL_API_URL) {
    return normalizeApiBase(window.TRAFFICINTEL_API_URL) || '/api';
  }

  const { protocol, hostname, port, origin } = window.location;
  if (protocol === 'file:') {
    return 'http://127.0.0.1:8000/api';
  }
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    if (port === '8000') {
      return `${origin}/api`;
    }
    return `http://${hostname}:8000/api`;
  }
  return '/api';
}

const API_BASE_URL = resolveApiBaseUrl();

function setApiBaseUrl(url) {
  if (!url || !url.trim()) {
    localStorage.removeItem('traffic_api_url');
  } else {
    const normalized = normalizeApiBase(url);
    if (normalized) {
      localStorage.setItem('traffic_api_url', normalized);
    }
  }
  window.location.reload();
}

function showBackendConnectionBanner(reason) {
  if (document.getElementById('backendConnectionBanner')) return;
  const isStaticGithub = window.location.hostname.endsWith('github.io') || window.location.protocol === 'file:';
  if (!isStaticGithub && API_BASE_URL === '/api') {
    // Still surface if /api returned HTML/404 on a static host
  }

  const banner = document.createElement('div');
  banner.id = 'backendConnectionBanner';
  banner.className = 'alert alert-warning border-warning shadow-sm m-0 rounded-0 py-2 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2';
  banner.style.cssText = 'position: sticky; top: 0; z-index: 2000; font-size: 0.875rem;';
  banner.innerHTML = `
    <div class="d-flex align-items-center gap-2">
      <i class="bi bi-plug text-warning fs-5"></i>
      <div>
        <strong>Backend API Disconnected:</strong>
        <span>${reason || 'Static hosting (such as GitHub Pages) cannot run the Python FastAPI server directly.'}</span>
        <span class="text-muted ms-1">Connect your live FastAPI URL or start the local server on port 8000.</span>
      </div>
    </div>
    <div class="d-flex align-items-center gap-2">
      <input type="url" id="bannerApiUrlInput" class="form-control form-control-sm" style="width: 240px;"
        placeholder="https://your-app.onrender.com" value="${localStorage.getItem('traffic_api_url') || ''}">
      <button type="button" id="bannerApiConnectBtn" class="btn btn-sm btn-primary text-nowrap">
        <i class="bi bi-link-45deg"></i> Connect
      </button>
      <button type="button" id="bannerApiDismissBtn" class="btn-close" aria-label="Close"></button>
    </div>
  `;

  document.body.prepend(banner);

  document.getElementById('bannerApiConnectBtn').addEventListener('click', () => {
    const val = document.getElementById('bannerApiUrlInput').value;
    setApiBaseUrl(val);
  });
  document.getElementById('bannerApiDismissBtn').addEventListener('click', () => {
    banner.remove();
  });
}

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('traffic_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const config = {
    ...options,
    headers
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

    if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/register')) {
      localStorage.removeItem('traffic_token');
      localStorage.removeItem('traffic_user');
      window.location.href = 'login.html?session_expired=1';
      return null;
    }

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json().catch(() => null) : null;

    if (!response.ok) {
      if (response.status === 404 && !isJson) {
        showBackendConnectionBanner('API route not found on this static host.');
      }
      const errorMsg = data && data.detail
        ? (typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail))
        : `Request failed with status ${response.status}`;
      throw new Error(errorMsg);
    }

    if (!isJson && data === null) {
      showBackendConnectionBanner('Received non-JSON response from API endpoint.');
      throw new Error('Backend API is not connected on this origin.');
    }

    return data;
  } catch (error) {
    if (error instanceof TypeError) {
      showBackendConnectionBanner(`Cannot reach backend at ${API_BASE_URL}.`);
    }
    console.error(`API Error [${endpoint}]:`, error);
    throw error;
  }
}

const authAPI = {
  login: (email, password) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  }),
  register: (name, email, password) => apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password })
  }),
  getMe: () => apiRequest('/auth/me'),
  logout: () => apiRequest('/auth/logout', { method: 'POST' })
};

const locationAPI = {
  search: (query) => apiRequest(`/locations/search?q=${encodeURIComponent(query)}`),
  reverseGeocode: (lat, lon) => apiRequest(`/locations/reverse?lat=${lat}&lon=${lon}`),
  getSaved: () => apiRequest('/saved-locations'),
  saveLocation: (data) => apiRequest('/saved-locations', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  deleteSaved: (id) => apiRequest(`/saved-locations/${id}`, {
    method: 'DELETE'
  })
};

const weatherAPI = {
  getWeather: (lat, lon) => apiRequest(`/weather?lat=${lat}&lon=${lon}`)
};

const trafficAPI = {
  getTraffic: (lat, lon, zoom = 14) => apiRequest(`/traffic?lat=${lat}&lon=${lon}&zoom=${zoom}`)
};

const predictionAPI = {
  predict: (params) => apiRequest('/predictions', {
    method: 'POST',
    body: JSON.stringify(params)
  }),
  getHistory: (limit = 10) => apiRequest(`/predictions/history?limit=${limit}`)
};

const routeAPI = {
  compareRoutes: (originLat, originLon, destLat, destLon) => apiRequest('/routes/compare', {
    method: 'POST',
    body: JSON.stringify({
      origin_lat: originLat,
      origin_lon: originLon,
      dest_lat: destLat,
      dest_lon: destLon
    })
  })
};

const reportAPI = {
  getReports: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiRequest(`/reports${q ? '?' + q : ''}`);
  },
  submitReport: (data) => apiRequest('/reports', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  voteReport: (id) => apiRequest(`/reports/${id}/vote`, {
    method: 'POST'
  })
};

const analyticsAPI = {
  getTrafficTrends: (location = 'All') => apiRequest(`/analytics/traffic?location=${encodeURIComponent(location)}`),
  getModelMetrics: () => apiRequest('/analytics/model-metrics')
};
