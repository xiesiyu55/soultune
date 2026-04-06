# SoulTune · 灵魂调频

用你的歌单提取音乐DNA · 为你生成世界上独一无二的歌

## 部署步骤

### 1. 推到GitHub
```bash
git init
git add .
git commit -m "SoulTune v1"
git branch -M main
git remote add origin https://github.com/你的用户名/soultune.git
git push -u origin main
```

### 2. 部署到Vercel
1. 打开 vercel.com → Import Project → 选你的soultune仓库
2. 在Environment Variables里添加：
   - ANTHROPIC_API_KEY = 你的Claude API Key
   - APIFRAME_API_KEY = 你的Apiframe API Key
3. 点Deploy
4. 等1-2分钟 · 自动上线

### 3. 获取API Key
- Claude API: https://console.anthropic.com → API Keys
- Apiframe: https://apiframe.ai → Dashboard → API Key
