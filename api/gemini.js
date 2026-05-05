export default async function handler(req, res) {
  // 设置 CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-goog-api-key, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { path, ...queryParams } = req.query;
  const apiKey = req.headers['x-goog-api-key'] || req.query.key;
  
  if (!apiKey) {
    return res.status(400).json({ error: 'API key is required' });
  }

  // 构建目标URL
  const targetPath = path ? path.join('/') : '';
  const targetUrl = `https://generativelanguage.googleapis.com/${targetPath}`;
  
  try {
    // 构建查询参数
    const searchParams = new URLSearchParams();
    searchParams.set('key', apiKey);
    
    // 合并其他查询参数
    Object.entries(queryParams).forEach(([key, value]) => {
      if (key !== 'key' && key !== 'path') {
        if (Array.isArray(value)) {
          value.forEach(v => searchParams.append(key, v));
        } else {
          searchParams.set(key, value);
        }
      }
    });

    const fullUrl = `${targetUrl}?${searchParams.toString()}`;
    
    // 准备请求头
    const headers = { ...req.headers };
    delete headers['host'];
    delete headers['content-length'];
    headers['x-goog-api-key'] = apiKey;
    
    // 构建fetch请求
    const fetchOptions = {
      method: req.method,
      headers: headers,
    };

    if (req.method !== 'GET' && req.body) {
      fetchOptions.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    }

    const response = await fetch(fullUrl, fetchOptions);
    const contentType = response.headers.get('content-type');
    
    res.status(response.status);
    if (contentType) {
      res.setHeader('Content-Type', contentType);
    }
    
    const data = await response.text();
    res.send(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Proxy request failed', message: error.message });
  }
}
