// pages/api/generate.js
// POST /api/generate · DNA卡+心情→生成歌曲

const SYSTEM_PROMPT = `你是SoulTune歌曲制作引擎。

核心三角：公式+厚度+分层。

铁律：
- Hook在前3秒 · 全歌≤3分钟 · Chorus最多6行
- 低频(deep 808/bass) + 中频(warm Rhodes/guitar/vocal) + 高频(crisp hats/shaker) 三层填满
- 必须融合2-3个来源（从DNA链中选）
- 段落时间线必须有[Intro][Verse][Chorus]等
- 人声至少2种层级
- 不用艺人名字 · 用制作特征描述
- 歌词每行能拍成镜头 · 不直说情绪 · 用物件和动作
- 心/泪/梦每首最多1次 · Hook≤5词
- 中文歌：先选韵部 · Chorus押韵100% · 加clear Mandarin vocals
- Style tags字段填风格标签 · 用英文 · 用逗号分隔

只返回纯JSON · 不要markdown。`

const MOOD_MAP = {
  night: { tags: 'atmospheric R&B, dark synth, falsetto, 808, cinematic', bpm: 80 },
  rain: { tags: 'rainy piano ballad, intimate, breathy vocals, acoustic', bpm: 75 },
  breakup: { tags: 'emotional R&B, vulnerable vocals, minimal production, heartbreak', bpm: 82 },
  happy: { tags: 'upbeat pop, bright synths, danceable, euphoric, funk bass', bpm: 110 },
  commute: { tags: 'groovy R&B, laid-back, headphone music, urban, cool', bpm: 95 },
  insomnia: { tags: 'ambient R&B, whispered vocals, minimal, atmospheric, sparse', bpm: 68 },
  cooking: { tags: 'lo-fi jazz pop, warm, acoustic, casual, kitchen vibes', bpm: 90 },
  workout: { tags: 'trap, aggressive, bass heavy, high energy, powerful', bpm: 130 },
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { dna_card, mood, language = 'en' } = req.body
  const moodInfo = MOOD_MAP[mood] || MOOD_MAP.night

  try {
    // ── Step 1: Claude生成Style Prompt + 歌词 ──
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        system: SYSTEM_PROMPT,
        messages: [{
          role: 'user',
          content: `基于DNA卡和心情生成一首歌。

DNA卡：
${JSON.stringify(dna_card)}

心情：${mood}
参考风格标签：${moodInfo.tags}
参考BPM：${moodInfo.bpm}
语言：${language === 'zh' ? '中文' : '英文'}

返回纯JSON（不要\`\`\`json）：
{
  "title": "歌名",
  "tags": "风格标签 用逗号分隔 英文",
  "lyrics": "完整歌词 带[Verse 1][Chorus]等Suno标签",
  "dna_blend": "融合配方一句话说明",
  "style_prompt": "完整的Style Prompt描述"
}`
        }]
      })
    })

    const claudeData = await claudeRes.json()
    const text = claudeData.content?.[0]?.text || ''
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const songPackage = JSON.parse(clean)

    // ── Step 2: 调Apiframe Suno生成音频 ──
    const sunoRes = await fetch('https://api.apiframe.pro/suno-imagine', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': process.env.APIFRAME_API_KEY,
      },
      body: JSON.stringify({
        title: songPackage.title,
        tags: songPackage.tags,
        lyrics: songPackage.lyrics,
        model: 'V5',
        make_instrumental: false,
      })
    })

    const sunoData = await sunoRes.json()

    if (!sunoData.task_id) {
      return res.status(500).json({ success: false, error: 'Suno generation failed', detail: sunoData })
    }

    // ── 返回task_id + 歌曲信息 ──
    res.status(200).json({
      success: true,
      task_id: sunoData.task_id,
      song_info: {
        title: songPackage.title,
        lyrics: songPackage.lyrics,
        style_prompt: songPackage.tags,
        dna_blend: songPackage.dna_blend,
      }
    })

  } catch (e) {
    console.error('Generate error:', e)
    res.status(500).json({ success: false, error: e.message })
  }
}
