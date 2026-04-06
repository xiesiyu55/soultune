// pages/api/dna.js
// POST /api/dna · 歌单→DNA卡

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { songs } = req.body
  if (!songs) return res.status(400).json({ error: 'songs is required' })

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        system: '你是音乐审美分析专家。只返回纯JSON，不要markdown代码块，不要任何其他文字。',
        messages: [{
          role: 'user',
          content: `分析以下歌单，提取听者的音乐DNA。

歌单：
${songs}

要求：
1. 聚成3-5个审美簇，每簇=一条DNA链
2. 每条链用人话命名（如「深夜漫游」「卧室私语」）
3. 计算占比（加起来=100）
4. 提取BPM舒适区/情绪光谱(1-10)/人声偏好/乐器偏好
5. 写一句「你的音乐灵魂像___」

返回纯JSON（不要\`\`\`json标记）：
{
  "dna_chains": [
    {
      "name": "链名",
      "name_en": "English Name",
      "percentage": 35,
      "color": "#6C5CE7",
      "icon": "🌃",
      "description": "简短描述"
    }
  ],
  "meta": {
    "bpm_range": [75, 95],
    "mood_spectrum": 3.5,
    "vocal_preference": ["falsetto", "breathy"],
    "instrument_preference": ["synth", "808", "piano"],
    "soul_description": "一句话诗意描述"
  }
}`
        }]
      })
    })

    const data = await response.json()
    const text = data.content?.[0]?.text || ''
    
    // 清理可能的markdown标记
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const dna_card = JSON.parse(clean)

    res.status(200).json({ success: true, dna_card })
  } catch (e) {
    console.error('DNA extraction error:', e)
    res.status(500).json({ success: false, error: e.message })
  }
}
