// pages/api/status.js
// POST /api/status · 查询Suno生成状态

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { task_id } = req.body
  if (!task_id) return res.status(400).json({ error: 'task_id is required' })

  try {
    const response = await fetch('https://api.apiframe.pro/fetch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': process.env.APIFRAME_API_KEY,
      },
      body: JSON.stringify({ task_id })
    })

    const data = await response.json()

    res.status(200).json({
      status: data.status || 'processing',
      percentage: data.percentage || 0,
      songs: data.songs || [],
    })

  } catch (e) {
    console.error('Status check error:', e)
    res.status(500).json({ status: 'error', error: e.message })
  }
}
