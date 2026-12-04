# 无名者：雾钟档案（真相图谱推理版）

纯前端静态网页推理游戏，无需后端服务或 API 密钥，可直接部署到 GitHub Pages 游玩，并支持浏览器本地自动存档。

## 部署到 GitHub Pages（推荐：GitHub Actions 自动部署）

1. 将本项目推送到你的 GitHub 仓库（`main` 或 `master` 分支）。
2. 打开仓库页面，进入 **Settings → Pages**。
3. 在 **Build and deployment → Source** 中选择 **GitHub Actions**。
4. 推送代码后，工作流 `.github/workflows/deploy.yml` 会自动执行构建并发布站点；完成后即可通过 `https://<你的用户名>.github.io/<仓库名>/` 直接游玩。

## 本地运行与静态构建

```bash
npm install
npm run dev      # 本地开发预览（http://localhost:3000）
npm run build    # 生成可直接托管的静态文件至 dist/
npm run preview  # 本地预览 dist/ 构建产物
```

`dist/` 目录已自动配置相对资源路径（`base: './'`）并包含 `.nojekyll` 与 `404.html`，可直接上传至任何静态站点托管平台。
