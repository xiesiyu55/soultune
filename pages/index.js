import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'

// ═══ DNA预设（演示用 · 实际从API返回）═══
const MOODS = [
  { id: 'night', emoji: '🌙', label: '深夜独处', sub: '安静 · 城市 · 思绪', tags: 'nocturnal 3am city R&B' },
  { id: 'rain', emoji: '🌧️', label: '下雨天', sub: '窗边 · 发呆 · 温柔', tags: 'rainy window piano intimate' },
  { id: 'breakup', emoji: '💔', label: '刚分手', sub: '痛 · 但想好起来', tags: 'heartbreak empty room memories' },
  { id: 'happy', emoji: '✨', label: '很开心', sub: '阳光 · 跳舞 · 笑', tags: 'sunshine euphoric dancing bright' },
  { id: 'commute', emoji: '🚇', label: '通勤路上', sub: '耳机 · 人群 · 自己', tags: 'headphones urban walking groove' },
  { id: 'insomnia', emoji: '😶', label: '失眠', sub: '天花板 · 3AM · 空', tags: 'ceiling 3am silence minimal' },
  { id: 'cooking', emoji: '🍳', label: '做饭ing', sub: '轻松 · 哼歌 · 烟火气', tags: 'kitchen morning lo-fi warm' },
  { id: 'workout', emoji: '💪', label: '健身', sub: '燃 · 节拍 · 力量', tags: 'power bass heavy adrenaline trap' },
]

export default function Home() {
  const [step, setStep] = useState(0)
  const [songs, setSongs] = useState('')
  const [dnaCard, setDnaCard] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [selectedMood, setSelectedMood] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [genStatus, setGenStatus] = useState('')
  const [songResult, setSongResult] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [showLyrics, setShowLyrics] = useState(false)
  const [language, setLanguage] = useState('en')
  const audioRef = useRef(null)

  // ─── DNA提取 ───
  const analyzeDNA = async () => {
    if (!songs.trim()) return alert('请输入至少10首歌')
    setAnalyzing(true)
    try {
      const res = await fetch('/api/dna', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ songs: songs.trim() })
      })
      const data = await res.json()
      if (data.success) {
        setDnaCard(data.dna_card)
        setStep(2)
      } else {
        alert('分析失败：' + (data.error || '未知错误'))
      }
    } catch (e) {
      alert('网络错误：' + e.message)
    }
    setAnalyzing(false)
  }

  // ─── 生成歌曲 ───
  const generateSong = async (mood) => {
    setSelectedMood(mood)
    setGenerating(true)
    setGenStatus('正在用你的DNA写歌...')
    
    try {
      // Step 1: 生成Prompt+歌词 + 调Suno
      setGenStatus('正在用你的DNA写歌...')
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dna_card: dnaCard, mood, language })
      })
      const data = await res.json()
      
      if (!data.success) {
        alert('生成失败：' + (data.error || '未知错误'))
        setGenerating(false)
        return
      }

      const taskId = data.task_id
      const songInfo = data.song_info

      // Step 2: 轮询等待Suno完成
      setGenStatus('Suno正在编曲混音...')
      let attempts = 0
      const poll = setInterval(async () => {
        attempts++
        if (attempts > 60) {
          clearInterval(poll)
          setGenerating(false)
          alert('生成超时 · 请重试')
          return
        }

        try {
          const statusRes = await fetch('/api/status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ task_id: taskId })
          })
          const statusData = await statusRes.json()

          if (statusData.status === 'finished' && statusData.songs?.length > 0) {
            clearInterval(poll)
            setSongResult({
              ...songInfo,
              audio_url: statusData.songs[0].audio_url,
              audio_url_2: statusData.songs[1]?.audio_url,
              image_url: statusData.songs[0].image_url,
            })
            setStep(4)
            setGenerating(false)
          } else if (statusData.percentage) {
            setGenStatus(`Suno编曲中... ${statusData.percentage}%`)
          }
        } catch (e) {
          // 网络波动 · 继续轮询
        }
      }, 3000)

    } catch (e) {
      alert('网络错误：' + e.message)
      setGenerating(false)
    }
  }

  // ─── 播放控制 ───
  const togglePlay = () => {
    if (!audioRef.current) return
    if (playing) {
      audioRef.current.pause()
    } else {
      audioRef.current.play()
    }
    setPlaying(!playing)
  }

  return (
    <>
      <Head>
        <title>SoulTune · 灵魂调频</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link href="https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@300;400;500;600&family=DM+Sans:wght@400;500;600&family=Noto+Serif+SC:wght@300;400;600&display=swap" rel="stylesheet" />
      </Head>

      <div className="app">
        {/* ═══ Header ═══ */}
        <div className="header">
          <div className="logo-text">SOULTUNE</div>
          <div className="logo-sub">灵魂调频</div>
          {step > 0 && (
            <div className="steps">
              {[1,2,3,4].map(s => (
                <div key={s} className={`step-dot ${s <= step ? 'active' : ''}`} />
              ))}
            </div>
          )}
        </div>

        {/* ═══ Step 0: Landing ═══ */}
        {step === 0 && (
          <div className="center-content">
            <div className="hero-emoji">🧬</div>
            <h1 className="hero-title">
              发现你的<br /><span className="accent">音乐DNA</span>
            </h1>
            <p className="hero-desc">
              每个人都有独特的音乐基因<br />
              我们帮你找到它 · 然后为你写一首歌<br />
              <span className="accent">这首歌全世界只有你有</span>
            </p>
            <button className="btn-primary" onClick={() => setStep(1)}>
              开始测试
            </button>
            <p className="hint">免费 · 2分钟 · 不需要注册</p>
          </div>
        )}

        {/* ═══ Step 1: Input Songs ═══ */}
        {step === 1 && !analyzing && (
          <div className="content">
            <h2>输入你喜欢的歌</h2>
            <p className="desc">每行写一首 · 格式：歌名 - 歌手 · 至少10首</p>
            
            <textarea
              className="song-input"
              placeholder={`Blinding Lights - The Weeknd\nThinkin Bout You - Frank Ocean\nSlow Dancing in the Dark - Joji\n晴天 - 周杰伦\n...至少写10首你最爱的歌`}
              value={songs}
              onChange={e => setSongs(e.target.value)}
              rows={12}
            />

            <div className="lang-select">
              <span className="desc">歌曲语言：</span>
              <button 
                className={`lang-btn ${language === 'en' ? 'active' : ''}`}
                onClick={() => setLanguage('en')}
              >English</button>
              <button 
                className={`lang-btn ${language === 'zh' ? 'active' : ''}`}
                onClick={() => setLanguage('zh')}
              >中文</button>
            </div>

            <button className="btn-primary" onClick={analyzeDNA}>
              🧬 提取我的DNA
            </button>
          </div>
        )}

        {/* ═══ Analyzing ═══ */}
        {step === 1 && analyzing && (
          <div className="center-content">
            <div className="spinner">🧬</div>
            <h2>正在提取你的音乐DNA...</h2>
            <p className="desc">分析歌曲风格 · 识别情绪偏好 · 提取审美基因</p>
          </div>
        )}

        {/* ═══ Step 2: DNA Card ═══ */}
        {step === 2 && dnaCard && (
          <div className="content">
            <div className="dna-card">
              <div className="dna-header">
                <div className="dna-label">YOUR MUSIC DNA</div>
                <div className="dna-title">你的音乐基因</div>
              </div>

              {dnaCard.dna_chains?.map((chain, i) => (
                <div key={i} className="dna-chain">
                  <div className="chain-header">
                    <span>{chain.icon} {chain.name}</span>
                    <span className="chain-pct" style={{color: chain.color}}>{chain.percentage}%</span>
                  </div>
                  <div className="bar-bg">
                    <div 
                      className="bar-fill" 
                      style={{
                        width: `${chain.percentage}%`, 
                        background: chain.color,
                        transition: `width 1.2s ease ${i * 0.2}s`
                      }} 
                    />
                  </div>
                  <div className="chain-desc">{chain.description}</div>
                </div>
              ))}

              {dnaCard.meta && (
                <div className="dna-meta">
                  <div className="meta-item">
                    <div className="meta-label">BPM舒适区</div>
                    <div className="meta-value">{dnaCard.meta.bpm_range?.join(' - ')}</div>
                  </div>
                  <div className="meta-item">
                    <div className="meta-label">人声偏好</div>
                    <div className="meta-value">{dnaCard.meta.vocal_preference?.join(' → ')}</div>
                  </div>
                </div>
              )}

              {dnaCard.meta?.soul_description && (
                <div className="soul-desc">
                  <div className="soul-label">你的音乐灵魂像</div>
                  <div className="soul-text">「{dnaCard.meta.soul_description}」</div>
                </div>
              )}
            </div>

            <button className="btn-primary" onClick={() => setStep(3)}>
              🎵 用我的DNA写歌
            </button>
          </div>
        )}

        {/* ═══ Step 3: Mood Selection ═══ */}
        {step === 3 && !generating && (
          <div className="content">
            <h2>此刻的你</h2>
            <p className="desc">选一个心情 · 我们为你写一首歌</p>
            <div className="mood-grid">
              {MOODS.map(m => (
                <button 
                  key={m.id} 
                  className="mood-card"
                  onClick={() => generateSong(m.id)}
                >
                  <div className="mood-emoji">{m.emoji}</div>
                  <div className="mood-label">{m.label}</div>
                  <div className="mood-sub">{m.sub}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ═══ Generating ═══ */}
        {step === 3 && generating && (
          <div className="center-content">
            <div className="wave-container">
              {Array.from({length: 20}).map((_, i) => (
                <div key={i} className="wave-bar" style={{animationDelay: `${i * 0.05}s`}} />
              ))}
            </div>
            <h2>{genStatus}</h2>
            <p className="desc">大约需要60-90秒 · 请耐心等待</p>
          </div>
        )}

        {/* ═══ Step 4: Player ═══ */}
        {step === 4 && songResult && (
          <div className="content">
            <div className="now-playing">为你而生的歌</div>
            
            <div className="album-art">
              {songResult.image_url ? (
                <img src={songResult.image_url} alt="cover" className="cover-img" />
              ) : (
                <div className="cover-placeholder">🎵</div>
              )}
            </div>

            <div className="song-info">
              <div className="song-title">{songResult.title}</div>
              <div className="song-artist">SoulTune · 为你而写</div>
              <div className="song-tag">🧬 基于你的DNA · {MOODS.find(m => m.id === selectedMood)?.label}</div>
            </div>

            <audio 
              ref={audioRef} 
              src={songResult.audio_url} 
              onEnded={() => setPlaying(false)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
            />

            <div className="controls">
              <button className="play-btn" onClick={togglePlay}>
                {playing ? '⏸' : '▶'}
              </button>
            </div>

            {/* 第二个版本 */}
            {songResult.audio_url_2 && (
              <div className="alt-version">
                <p className="desc">还有另一个版本：</p>
                <audio controls src={songResult.audio_url_2} style={{width:'100%'}} />
              </div>
            )}

            {/* 歌词 */}
            <button className="btn-ghost" onClick={() => setShowLyrics(!showLyrics)}>
              {showLyrics ? '▲ 收起歌词' : '▼ 查看歌词'}
            </button>

            {showLyrics && songResult.lyrics && (
              <div className="lyrics-box">
                {songResult.lyrics.split('\n').map((line, i) => (
                  <div key={i} className={`lyric-line ${line.startsWith('[') ? 'lyric-tag' : ''}`}>
                    {line || '\u00A0'}
                  </div>
                ))}
              </div>
            )}

            {/* Style Prompt（调试用） */}
            <details className="debug-info">
              <summary>查看制作参数</summary>
              <pre>{songResult.style_prompt}</pre>
              <p><strong>融合配方：</strong>{songResult.dna_blend}</p>
            </details>

            <button className="btn-primary" onClick={() => { setStep(3); setSelectedMood(null); setSongResult(null); setPlaying(false); }}>
              🎵 再来一首
            </button>
            
            <button className="btn-ghost" onClick={() => { setStep(0); setDnaCard(null); setSongs(''); setSongResult(null); }}>
              🧬 重新测试DNA
            </button>
          </div>
        )}

        <style jsx>{`
          .app {
            min-height: 100vh;
            background: #0a0a0f;
            color: #e8e6e3;
            font-family: 'Crimson Pro', 'Noto Serif SC', Georgia, serif;
            max-width: 480px;
            margin: 0 auto;
            padding: 20px 24px 60px;
            position: relative;
          }
          .app::before {
            content: '';
            position: fixed;
            inset: 0;
            background: radial-gradient(ellipse at 20% 50%, rgba(108,92,231,0.12) 0%, transparent 50%),
                        radial-gradient(ellipse at 80% 20%, rgba(225,112,85,0.08) 0%, transparent 50%);
            pointer-events: none;
            z-index: 0;
          }
          .header { text-align: center; padding: 20px 0 16px; position: relative; z-index: 1; }
          .logo-text { font-size: 11px; letter-spacing: 6px; color: #6C5CE7; text-transform: uppercase; font-family: 'DM Sans', sans-serif; font-weight: 500; }
          .logo-sub { font-size: 20px; font-weight: 300; margin-top: 4px; }
          .steps { display: flex; justify-content: center; gap: 6px; margin-top: 12px; }
          .step-dot { width: 8px; height: 3px; border-radius: 2px; background: rgba(255,255,255,0.1); transition: all 0.5s; }
          .step-dot.active { width: 24px; background: #6C5CE7; }

          .center-content { text-align: center; padding-top: 60px; position: relative; z-index: 1; }
          .content { position: relative; z-index: 1; }
          .hero-emoji { font-size: 56px; margin-bottom: 20px; }
          .hero-title { font-size: 28px; font-weight: 300; line-height: 1.4; margin: 0 0 12px; }
          .accent { color: #6C5CE7; font-weight: 600; }
          .hero-desc { font-size: 14px; color: #8a8a9a; line-height: 1.8; margin: 0 0 40px; font-family: 'DM Sans', sans-serif; }
          .hint { font-size: 11px; color: #555; margin-top: 16px; font-family: 'DM Sans', sans-serif; }
          .desc { font-size: 13px; color: #8a8a9a; margin-bottom: 20px; font-family: 'DM Sans', sans-serif; }

          h2 { font-size: 20px; font-weight: 400; margin-bottom: 8px; }

          .btn-primary {
            width: 100%; padding: 16px; background: linear-gradient(135deg, #6C5CE7, #a29bfe);
            color: #fff; border: none; border-radius: 14px; font-size: 15px; cursor: pointer;
            font-family: inherit; font-weight: 500; box-shadow: 0 8px 32px rgba(108,92,231,0.3);
            margin-top: 16px; transition: transform 0.2s;
          }
          .btn-primary:active { transform: scale(0.97); }
          .btn-ghost {
            width: 100%; padding: 14px; background: rgba(255,255,255,0.03);
            border: 1px solid rgba(255,255,255,0.08); border-radius: 12px;
            color: #aaa; font-size: 13px; cursor: pointer; font-family: inherit; margin-top: 10px;
          }

          .song-input {
            width: 100%; padding: 16px; background: rgba(255,255,255,0.04);
            border: 1px solid rgba(255,255,255,0.08); border-radius: 14px;
            color: #e8e6e3; font-size: 14px; font-family: 'DM Sans', sans-serif;
            resize: vertical; line-height: 1.8; outline: none;
          }
          .song-input:focus { border-color: rgba(108,92,231,0.4); }
          .song-input::placeholder { color: #555; }

          .lang-select { display: flex; align-items: center; gap: 8px; margin-top: 12px; }
          .lang-btn {
            padding: 8px 16px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
            border-radius: 8px; color: #888; font-size: 13px; cursor: pointer; font-family: 'DM Sans', sans-serif;
          }
          .lang-btn.active { border-color: #6C5CE7; color: #6C5CE7; background: rgba(108,92,231,0.1); }

          .spinner { font-size: 48px; animation: spin 2s linear infinite; }
          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

          .dna-card {
            background: linear-gradient(145deg, rgba(108,92,231,0.1), rgba(0,0,0,0.3));
            border: 1px solid rgba(108,92,231,0.15); border-radius: 20px;
            padding: 28px 24px; margin-bottom: 16px;
          }
          .dna-header { text-align: center; margin-bottom: 24px; }
          .dna-label { font-size: 10px; letter-spacing: 4px; color: #6C5CE7; text-transform: uppercase; font-family: 'DM Sans', sans-serif; }
          .dna-title { font-size: 20px; font-weight: 300; margin-top: 6px; }
          .dna-chain { margin-bottom: 16px; }
          .chain-header { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 6px; }
          .chain-pct { font-family: 'DM Sans', sans-serif; font-weight: 600; }
          .bar-bg { width: 100%; height: 8px; background: rgba(255,255,255,0.06); border-radius: 4px; overflow: hidden; }
          .bar-fill { height: 100%; border-radius: 4px; width: 0; }
          .chain-desc { font-size: 11px; color: #666; margin-top: 4px; font-family: 'DM Sans', sans-serif; }
          .dna-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 16px; margin-top: 20px; }
          .meta-label { font-size: 11px; color: #666; font-family: 'DM Sans', sans-serif; margin-bottom: 4px; }
          .meta-value { font-size: 13px; }
          .soul-desc { margin-top: 20px; padding: 14px 16px; background: rgba(108,92,231,0.08); border-radius: 12px; border-left: 3px solid #6C5CE7; }
          .soul-label { font-size: 11px; color: #6C5CE7; font-family: 'DM Sans', sans-serif; margin-bottom: 4px; }
          .soul-text { font-size: 14px; font-style: italic; line-height: 1.6; }

          .mood-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
          .mood-card {
            padding: 18px 14px; background: rgba(255,255,255,0.03);
            border: 1px solid rgba(255,255,255,0.05); border-radius: 16px;
            cursor: pointer; text-align: left; transition: all 0.2s; color: #e8e6e3;
          }
          .mood-card:hover { background: rgba(255,255,255,0.06); border-color: rgba(108,92,231,0.3); }
          .mood-card:active { transform: scale(0.97); }
          .mood-emoji { font-size: 28px; margin-bottom: 8px; }
          .mood-label { font-size: 14px; }
          .mood-sub { font-size: 11px; color: #666; margin-top: 3px; font-family: 'DM Sans', sans-serif; }

          .wave-container { display: flex; justify-content: center; align-items: center; gap: 3px; height: 40px; margin-bottom: 20px; }
          .wave-bar {
            width: 3px; border-radius: 2px; background: linear-gradient(to top, #6C5CE7, #a29bfe);
            animation: wave 0.6s ease-in-out infinite alternate;
          }
          @keyframes wave { 0% { height: 6px; } 100% { height: 32px; } }

          .now-playing { text-align: center; font-size: 11px; color: #6C5CE7; letter-spacing: 3px; font-family: 'DM Sans', sans-serif; text-transform: uppercase; margin-bottom: 16px; }
          .album-art { width: 100%; aspect-ratio: 1/1; border-radius: 20px; overflow: hidden; margin-bottom: 24px; background: linear-gradient(135deg, #0a0a2e, #2d1b69, #6C5CE7); display: flex; align-items: center; justify-content: center; box-shadow: 0 20px 60px rgba(108,92,231,0.2); }
          .cover-img { width: 100%; height: 100%; object-fit: cover; }
          .cover-placeholder { font-size: 72px; }
          .song-info { text-align: center; margin-bottom: 20px; }
          .song-title { font-size: 22px; font-weight: 400; margin-bottom: 4px; }
          .song-artist { font-size: 13px; color: #8a8a9a; font-family: 'DM Sans', sans-serif; }
          .song-tag { display: inline-block; margin-top: 8px; padding: 3px 10px; background: rgba(108,92,231,0.15); border-radius: 20px; font-size: 11px; color: #a29bfe; font-family: 'DM Sans', sans-serif; }

          .controls { display: flex; justify-content: center; margin-bottom: 20px; }
          .play-btn {
            width: 64px; height: 64px; border-radius: 50%;
            background: linear-gradient(135deg, #6C5CE7, #a29bfe);
            border: none; color: #fff; font-size: 24px; cursor: pointer;
            display: flex; align-items: center; justify-content: center;
            box-shadow: 0 8px 32px rgba(108,92,231,0.4);
          }
          .play-btn:active { transform: scale(0.95); }

          .alt-version { margin: 16px 0; padding: 16px; background: rgba(255,255,255,0.02); border-radius: 12px; }
          .lyrics-box { padding: 20px; background: rgba(255,255,255,0.02); border-radius: 12px; border: 1px solid rgba(255,255,255,0.04); margin-top: 10px; }
          .lyric-line { font-size: 14px; line-height: 2; text-align: center; color: #ccc; }
          .lyric-tag { color: #6C5CE7; font-size: 12px; font-family: 'DM Sans', sans-serif; margin-top: 8px; }

          .debug-info { margin-top: 16px; font-size: 12px; color: #666; }
          .debug-info summary { cursor: pointer; color: #555; font-family: 'DM Sans', sans-serif; }
          .debug-info pre { white-space: pre-wrap; word-break: break-all; background: rgba(255,255,255,0.03); padding: 12px; border-radius: 8px; margin-top: 8px; font-size: 11px; }

          * { box-sizing: border-box; margin: 0; }
        `}</style>
      </div>
    </>
  )
}
