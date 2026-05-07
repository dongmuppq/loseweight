# 减肥打卡计划

直接用浏览器打开 `index.html` 即可使用，不需要安装依赖。也可以把 `fat-loss-checkin` 目录作为 Vercel 项目根目录部署。

主要功能：

- 28天可视化日历
- 每周3天爬坡、2天臀腿核心、2天休息
- 三餐使用中国超市、便利店、食堂常见低成本食材
- 每日任务打卡，完成日会在日历上标识
- 每日体重、腰围、估算热量、饥饿感、备注记录
- 上传每日饮食/热量照片，压缩后保存在本机浏览器
- 可接入 Supabase 账号同步，照片上传到 Storage

Supabase 接入：

1. 在 Supabase 新建项目。
2. 打开 SQL Editor，执行 `supabase-schema.sql`。
3. 在 Project Settings > API 里复制 Project URL 和 anon public key。
4. 本地使用时，打开 `index.html`，点击“账号”，填入 URL 和 anon key，点击保存配置。
5. 部署给别人使用时，编辑 `config.js`，填入同一个 Supabase URL 和 publishable key / anon public key。配置填好后，普通用户不会看到 Supabase 配置栏，只会看到账号登录。
6. 用邮箱密码注册或登录。登录后打卡、记录和照片会自动同步。
7. 同一设备会保持登录状态，主动点击“退出”前不需要重复登录。

Vercel 部署：

1. 把项目推到 GitHub。
2. 在 Vercel 新建项目，Root Directory 选择 `fat-loss-checkin`。
3. Framework Preset 选择 `Other`，Build Command 留空，Output Directory 留空。
4. 部署完成后，把 Vercel 域名填到 Supabase 的 Authentication > URL Configuration：
   - Site URL：`https://你的域名.vercel.app`
   - Redirect URLs：`https://你的域名.vercel.app/**`
5. 如果开启邮箱确认，用户注册后需要点邮件里的确认链接再登录。

提醒：

- 这是通用计划，不替代医疗建议。
- 如果出现头晕、胸痛、异常气短、关节痛，停止训练。
- 有慢病、孕期、饮食障碍史或长期服药时，先咨询医生。
